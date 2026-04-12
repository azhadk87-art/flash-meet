// src/components/Chat.jsx
import { useEffect, useRef, useState, useCallback } from "react";
import * as S from "../services/socket";

const REACTIONS = ["❤️", "😂", "👋", "🔥"];

export default function Chat({ onEnd, onNext, showToast }) {
  const remoteRef = useRef(null);
  const msgsRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimer = useRef(null);

  const [messages, setMessages] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [localReady, setLocalReady] = useState(false);
  const [remoteStream, setRemoteStream] = useState(null);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [secs, setSecs] = useState(0);
  const [floats, setFloats] = useState([]);

  // Timer
  useEffect(() => {
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const mm = Math.floor(secs / 60);
  const ss = secs % 60;
  const timerLabel = `${mm.toString().padStart(2, "0")}:${ss.toString().padStart(2, "0")}`;

  // Local video — callback ref so it gets stream as soon as element mounts
  const localVideoRef = useCallback((node) => {
    if (!node) return;
    S.getLocalStream().then((stream) => {
      if (stream) {
        node.srcObject = stream;
        node.play().catch(() => {});
        setLocalReady(true);
      }
    });
  }, []);

  // Remote video — when remoteStream state changes, attach to video element
  useEffect(() => {
    if (!remoteRef.current) return;
    if (remoteStream) {
      console.log("[Chat] Attaching remote stream to video element");
      remoteRef.current.srcObject = remoteStream;
      remoteRef.current
        .play()
        .catch((e) => console.warn("[Chat] play() failed:", e.message));
    } else {
      remoteRef.current.srcObject = null;
    }
  }, [remoteStream]);

  // Socket listeners
  useEffect(() => {
    S.on("remote_stream", ({ stream }) => {
      console.log("[Chat] Got remote_stream event, stream:", stream?.id);
      setRemoteStream(stream || null);
    });

    S.on("message", ({ text }) => addMsg(text, "them"));

    S.on("reaction", ({ emoji }) => {
      console.log("[Chat] Reaction received from partner:", emoji);
      spawnFloat(emoji);
    });

    S.on("gift_received", ({ giftName }) => {
      addSys(`🎁 Stranger sent you ${giftName}!`);
      showToast(`🎁 ${giftName} received!`, "success");
    });

    S.on("partner_typing", ({ isTyping }) => setPartnerTyping(isTyping));

    S.on("peer_state", ({ state }) => {
      if (state === "connected") showToast("🎥 Video connected!", "success");
      if (state === "failed")
        showToast("⚠️ Video failed — try skipping", "error");
    });

    addSys("✅ Connected to a stranger! Say hello 👋");

    return () => {
      [
        "remote_stream",
        "message",
        "reaction",
        "gift_received",
        "partner_typing",
        "peer_state",
      ].forEach((e) => S.off(e));
      clearTimeout(typingTimer.current);
    };
  }, []);

  // Auto-scroll
  useEffect(() => {
    if (msgsRef.current)
      msgsRef.current.scrollTop = msgsRef.current.scrollHeight;
  }, [messages]);

  function addMsg(text, who) {
    setMessages((p) => [
      ...p,
      { type: "msg", text, who, id: Date.now() + Math.random() },
    ]);
  }
  function addSys(text) {
    setMessages((p) => [
      ...p,
      { type: "sys", text, id: Date.now() + Math.random() },
    ]);
  }

  function send() {
    const text = inputRef.current?.value.trim();
    if (!text) return;
    addMsg(text, "you");
    inputRef.current.value = "";
    S.sendMessage(text);
    S.sendTypingStop();
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
      return;
    }
    S.sendTypingStart();
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => S.sendTypingStop(), 2000);
  }

  function sendReaction(emoji) {
    spawnFloat(emoji);
    S.sendReaction(emoji);
  }

  function spawnFloat(emoji) {
    const id = Date.now() + Math.random();
    setFloats((f) => [...f, { id, emoji, left: Math.random() * 60 + 20 }]);
    setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 2000);
  }

  function toggleMute() {
    const next = !isMuted;
    setIsMuted(next);
    S.setMuted(next);
    showToast(next ? "🔇 Muted" : "🎤 Unmuted", "info");
  }
  function toggleCam() {
    const next = !isCamOff;
    setIsCamOff(next);
    S.setCamEnabled(!next);
    showToast(next ? "📷 Camera off" : "📷 Camera on", "info");
  }
  function report() {
    S.reportPartner();
    showToast("🚩 Reported. Finding next match...", "info");
    setTimeout(onNext, 800);
  }

  return (
    <div className="chat-wrap">
      {floats.map((f) => (
        <div
          key={f.id}
          className="float-reaction"
          style={{ left: `${f.left}%`, bottom: 250 }}
        >
          {f.emoji}
        </div>
      ))}

      <div className="chat-header">
        <div className="chat-header-left">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div className="status-dot" />
            <div className="partner-info">
              <h3>Stranger</h3>
              <p>{partnerTyping ? "✏️ typing..." : "📍 Connected"}</p>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="session-timer">{timerLabel}</span>
          <div className="chat-header-right">
            <div className="icon-btn" onClick={toggleMute}>
              {isMuted ? "🔇" : "🎤"}
            </div>
            <div className="icon-btn" onClick={toggleCam}>
              {isCamOff ? "🚫" : "📷"}
            </div>
            <div className="icon-btn danger" onClick={report}>
              🚩
            </div>
            <div className="icon-btn danger end" onClick={onEnd}>
              ✕
            </div>
          </div>
        </div>
      </div>

      <div className="video-container">
        {/* Stranger */}
        <div className="video-pane">
          {/* Always render video — never hide it with display:none */}
          <video
            ref={remoteRef}
            autoPlay
            playsInline
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              position: "absolute",
              top: 0,
              left: 0,
            }}
          />
          {/* Show placeholder ON TOP until stream arrives */}
          {!remoteStream && (
            <div
              className="video-placeholder"
              style={{ position: "relative", zIndex: 2 }}
            >
              <div className="avatar">👤</div>
              <p>Waiting for video...</p>
            </div>
          )}
          <div className="video-label">Stranger</div>
          <div className="reactions-bar">
            {REACTIONS.map((e) => (
              <button
                key={e}
                className="reaction-btn"
                onClick={() => sendReaction(e)}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        {/* You */}
        <div className="video-pane">
          {!localReady && (
            <div className="video-placeholder">
              <div className="avatar">😊</div>
              <p>Your camera</p>
            </div>
          )}
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            style={{
              display: localReady ? "block" : "none",
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: "scaleX(-1)",
            }}
          />
          <div className="video-label">You</div>
        </div>
      </div>

      <div className="chat-panel">
        <div className="messages-area" ref={msgsRef}>
          {messages.map((msg) =>
            msg.type === "sys" ? (
              <div key={msg.id} className="sys-msg">
                {msg.text}
              </div>
            ) : (
              <div
                key={msg.id}
                className={`msg ${msg.who === "you" ? "own" : ""}`}
              >
                <div
                  className={`msg-avatar ${msg.who === "you" ? "you" : "them"}`}
                >
                  {msg.who === "you" ? "😊" : "👤"}
                </div>
                <div>
                  <div className="msg-name">
                    {msg.who === "you" ? "You" : "Stranger"}
                  </div>
                  <div className="msg-bubble">{msg.text}</div>
                </div>
              </div>
            ),
          )}
        </div>

        <div className="chat-input-area">
          <textarea
            ref={inputRef}
            className="chat-input"
            placeholder="Type a message..."
            onKeyDown={handleKey}
          />
          <div className="input-actions">
            <button className="btn-send" onClick={send}>
              Send
            </button>
            <button className="btn-next" onClick={onNext}>
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
