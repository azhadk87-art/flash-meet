// src/services/socket.js
import { io } from "socket.io-client";

export const SERVER_URL = "https://flash-meet-back-production.up.railway.app";

let socket = null;
let pc = null;
let localStream = null;
let _sessionId = null;
let _cachedRemoteStream = null;
let iceServers = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

const listeners = {};

export function on(event, fn) {
  listeners[event] = fn;
  if (event === "remote_stream" && _cachedRemoteStream) {
    fn({ stream: _cachedRemoteStream });
  }
}
export function off(event) {
  delete listeners[event];
}
function emit(event, data) {
  if (listeners[event]) listeners[event](data);
}
function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function connect() {
  if (socket?.connected) return;

  try {
    const res = await fetch(`${SERVER_URL}/api/ice-config`);
    const data = await res.json();
    iceServers = data.iceServers;
    console.log("[Socket] ICE servers loaded:", iceServers.length);
  } catch {
    console.warn(
      "[Socket] ICE config fetch failed, using Google STUN fallback",
    );
  }

  socket = io(SERVER_URL, {
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 10,
  });

  socket.on("connect", () => {
    emit("connect", { id: socket.id });
    socket.emit("get_stats");
  });
  socket.on("disconnect", (r) => emit("disconnect", { reason: r }));
  socket.on("connect_error", (e) =>
    emit("connect_error", { message: e.message }),
  );
  socket.on("queued", (d) => emit("queued", d));

  socket.on("matched", async ({ sessionId, isInitiator: init }) => {
    console.log("[Socket] Matched! session:", sessionId, "initiator:", init);

    // Store session ID immediately
    _sessionId = sessionId;
    _cachedRemoteStream = null;

    // Get camera first
    await ensureLocalStream();

    // Tell React to switch to Chat screen
    emit("matched", { sessionId, isInitiator: init });

    // Wait for React to render <Chat> and register listeners
    await delay(500);

    // Now setup peer AFTER listeners are ready
    await setupPeer();

    if (init) {
      console.log("[WebRTC] Creating offer...");
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("offer", { sessionId, sdp: offer });
      console.log("[WebRTC] Offer sent");
    }
  });

  // FIX: don't call cleanupPeer on disconnect — just notify React
  socket.on("partner_disconnected", (d) => {
    console.log("[Socket] Partner disconnected");
    destroyPeer(); // close pc but don't clear _sessionId or emit null stream yet
    emit("partner_disconnected", d);
  });

  socket.on("offer", async ({ sdp }) => {
    console.log("[WebRTC] Received offer");
    await ensureLocalStream();
    if (!pc) await setupPeer();
    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit("answer", { sessionId: _sessionId, sdp: answer });
    console.log("[WebRTC] Answer sent");
  });

  socket.on("answer", async ({ sdp }) => {
    console.log("[WebRTC] Received answer");
    if (pc) await pc.setRemoteDescription(new RTCSessionDescription(sdp));
  });

  socket.on("ice_candidate", async ({ candidate }) => {
    try {
      if (pc && candidate)
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (e) {
      console.warn("[ICE] Failed:", e.message);
    }
  });

  socket.on("message", (d) => emit("message", d));
  socket.on("reaction", (d) => {
    console.log("[Socket] Reaction received:", d);
    emit("reaction", d);
  });
  socket.on("gift_received", (d) => emit("gift_received", d));
  socket.on("gift_sent", (d) => emit("gift_sent", d));
  socket.on("partner_typing", (d) => emit("partner_typing", d));
  socket.on("live_stats", (d) => emit("live_stats", d));
  socket.on("stats", (d) => emit("live_stats", d));
  socket.on("report_received", (d) => emit("report_received", d));
  socket.on("kicked", (d) => emit("kicked", d));
}

// ── Camera ─────────────────────────────────────────────────────
export async function ensureLocalStream() {
  if (localStream) return localStream;
  try {
    console.log("[Camera] Requesting camera + mic...");
    localStream = await navigator.mediaDevices.getUserMedia({
      video: { width: 1280, height: 720, facingMode: "user" },
      audio: true,
    });
    console.log("[Camera] Got stream ✅", localStream.getTracks());
    return localStream;
  } catch (e) {
    console.warn("[Camera] Failed:", e.message);
    return null;
  }
}

export async function getLocalStream() {
  return localStream || ensureLocalStream();
}

export function stopLocalStream() {
  if (localStream) {
    localStream.getTracks().forEach((t) => t.stop());
    localStream = null;
  }
}
export function setMuted(muted) {
  localStream?.getAudioTracks().forEach((t) => (t.enabled = !muted));
}
export function setCamEnabled(en) {
  localStream?.getVideoTracks().forEach((t) => (t.enabled = en));
}

// ── Queue ──────────────────────────────────────────────────────
export function joinQueue(mode = "video") {
  const doEmit = () => {
    console.log(
      "[Socket] Emitting join_queue, mode:",
      mode,
      "socketId:",
      socket?.id,
    );
    socket.emit("join_queue", { mode });
  };

  if (!socket) {
    connect().then(() => {
      if (socket.connected) doEmit();
      else socket.once("connect", doEmit);
    });
  } else if (!socket.connected) {
    socket.once("connect", doEmit);
  } else {
    doEmit();
  }
}
export function leaveQueue() {
  socket?.emit("leave_queue");
}
export function skip() {
  destroyPeer();
  _sessionId = null;
  socket?.emit("skip");
}

// ── Messaging ──────────────────────────────────────────────────
export function sendMessage(text) {
  if (_sessionId) socket?.emit("message", { text, sessionId: _sessionId });
}
export function sendReaction(emoji) {
  console.log("[Socket] Sending reaction:", emoji, "session:", _sessionId);
  if (_sessionId) socket?.emit("reaction", { emoji, sessionId: _sessionId });
  else console.warn("[Socket] No sessionId — reaction not sent");
}
export function sendGift(giftId) {
  if (_sessionId) socket?.emit("gift", { giftId, sessionId: _sessionId });
}
export function sendTypingStart() {
  if (_sessionId) socket?.emit("typing_start", { sessionId: _sessionId });
}
export function sendTypingStop() {
  if (_sessionId) socket?.emit("typing_stop", { sessionId: _sessionId });
}
export function reportPartner() {
  if (_sessionId)
    socket?.emit("report", {
      sessionId: _sessionId,
      reason: "inappropriate_behavior",
    });
}
export function getSessionId() {
  return _sessionId;
}

// ── WebRTC ─────────────────────────────────────────────────────
async function setupPeer() {
  destroyPeer();
  console.log("[WebRTC] Setting up RTCPeerConnection...");
  pc = new RTCPeerConnection({ iceServers });

  if (localStream) {
    localStream.getTracks().forEach((track) => {
      console.log("[WebRTC] Adding local track:", track.kind);
      pc.addTrack(track, localStream);
    });
  } else {
    console.warn("[WebRTC] ⚠️ No localStream!");
  }

  pc.onicecandidate = (e) => {
    if (e.candidate && _sessionId)
      socket?.emit("ice_candidate", {
        sessionId: _sessionId,
        candidate: e.candidate,
      });
  };

  pc.ontrack = (e) => {
    console.log(
      "[WebRTC] ontrack fired! kind:",
      e.track.kind,
      "streams:",
      e.streams.length,
    );
    // Use e.streams[0] if available, otherwise build a new MediaStream from the track
    let stream = e.streams[0];
    if (!stream) {
      stream = new MediaStream();
      stream.addTrack(e.track);
    }
    console.log(
      "[WebRTC] Remote stream ready ✅ tracks:",
      stream.getTracks().length,
    );
    _cachedRemoteStream = stream;
    emit("remote_stream", { stream });
  };

  pc.onconnectionstatechange = () => {
    console.log("[WebRTC] Connection state:", pc.connectionState);
    emit("peer_state", { state: pc.connectionState });
  };
  pc.oniceconnectionstatechange = () =>
    console.log("[ICE] State:", pc.iceConnectionState);
}

// Only close the RTCPeerConnection — don't touch _sessionId or listeners
function destroyPeer() {
  if (pc) {
    pc.close();
    pc = null;
  }
  _cachedRemoteStream = null;
}

// Full reset — call this when user intentionally leaves
export function fullCleanup() {
  destroyPeer();
  _sessionId = null;
  emit("remote_stream", { stream: null });
}
