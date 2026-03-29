// src/App.jsx
import { useState, useEffect, useCallback } from "react";
import Landing from "./components/Landing";
import Lobby from "./components/Lobby";
import Matching from "./components/Matching";
import Chat from "./components/Chat";
import CoinModal from "./components/CoinModal";
import useToast from "./hooks/useToast";
import * as S from "./services/socket";

export default function App() {
  const [screen, setScreen] = useState("landing");
  const [coins, setCoins] = useState(150);
  const [onlineCount, setOnline] = useState(2847);
  const [showCoins, setShowCoins] = useState(false);
  const [chatMode, setChatMode] = useState("video");
  const { toast, showToast } = useToast();

  useEffect(() => {
    S.connect().catch(() => {});

    S.on("connect", () => showToast("🔗 Connected to server", "success"));
    S.on("connect_error", () =>
      showToast(
        "❌ Server unreachable — is backend running on port 4000?",
        "error",
      ),
    );
    S.on("disconnect", () =>
      showToast("⚠️ Disconnected. Reconnecting...", "error"),
    );
    S.on("live_stats", ({ online }) => {
      if (online > 0) setOnline(online);
    });
    S.on("matched", () => setScreen("chat"));
    S.on("partner_disconnected", () => {
      showToast("🔄 Stranger left. Finding next match...", "info");
      doStartMatching(chatMode);
    });
    S.on("kicked", ({ reason }) => {
      showToast(`🚫 ${reason}`, "error");
      goLobby();
    });
    S.on("gift_sent", ({ cost }) => setCoins((c) => Math.max(0, c - cost)));
    S.on("report_received", ({ message }) =>
      showToast(`🚩 ${message}`, "info"),
    );

    // Fake count drift when server not connected
    const drift = setInterval(() => {
      setOnline((c) =>
        Math.max(2500, Math.min(3500, c + Math.floor(Math.random() * 20) - 8)),
      );
    }, 3000);

    return () => {
      clearInterval(drift);
      [
        "connect",
        "connect_error",
        "disconnect",
        "live_stats",
        "matched",
        "partner_disconnected",
        "kicked",
        "gift_sent",
        "report_received",
      ].forEach((e) => S.off(e));
    };
  }, []);

  function goLobby() {
    S.leaveQueue();
    S.stopLocalStream();
    setScreen("lobby");
  }

  // ── KEY FIX: don't call getLocalStream here — socket.js does it
  //    at exactly the right moment inside the 'matched' handler
  function doStartMatching(mode) {
    const m = mode || chatMode;
    setChatMode(m);
    setScreen("matching");
    S.joinQueue(m);
  }

  function handleNext() {
    S.skip();
    setScreen("matching");
    S.joinQueue(chatMode);
  }

  function handleEnd() {
    S.leaveQueue();
    S.stopLocalStream();
    setScreen("lobby");
    showToast("Chat ended", "info");
  }

  function handleCancel() {
    S.leaveQueue();
    S.stopLocalStream();
    setScreen("lobby");
  }

  function handleBuyCoins(amount) {
    setCoins((c) => c + amount);
    setShowCoins(false);
    showToast(`🪙 +${amount} FlashCoins added!`, "success");
  }

  return (
    <>
      {screen === "landing" && (
        <Landing onStart={() => setScreen("lobby")} onlineCount={onlineCount} />
      )}
      {screen === "lobby" && (
        <Lobby
          coins={coins}
          onStart={doStartMatching}
          onBuyCoins={() => setShowCoins(true)}
        />
      )}
      {screen === "matching" && <Matching onCancel={handleCancel} />}
      {screen === "chat" && (
        <Chat onEnd={handleEnd} onNext={handleNext} showToast={showToast} />
      )}
      {showCoins && (
        <CoinModal onClose={() => setShowCoins(false)} onBuy={handleBuyCoins} />
      )}
      <div className={`toast ${toast.show ? "show" : ""} ${toast.type}`}>
        {toast.msg}
      </div>
    </>
  );
}
