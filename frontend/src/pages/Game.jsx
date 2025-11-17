import React, { useEffect, useRef, useState } from "react";
import PlinkoBoard from "../components/PlinkoBoard";
import { api } from "../utils/api";

export default function Game() {
  const [roundId, setRoundId] = useState(null);
  const [dropColumn, setDropColumn] = useState(6);
  const [bet, setBet] = useState(100);
  const [clientSeed, setClientSeed] = useState(
    "user-seed-" + Math.floor(Math.random() * 10000)
  );
  const [pegMapHash, setPegMapHash] = useState(null);
  const [decisions, setDecisions] = useState(null);
  const [binIndex, setBinIndex] = useState(null);
  const boardRef = useRef();

  // 🎮 Keyboard accessibility: ← → and Space to drop
  useEffect(() => {
    function handleKey(e) {
      if (e.key === "ArrowLeft")
        setDropColumn((d) => Math.max(0, d - 1));
      else if (e.key === "ArrowRight")
        setDropColumn((d) => Math.min(12, d + 1));
      else if (e.key === " ") startRound();
    }

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [roundId]); // reattach if round changes

  async function newRound() {
    const c = await api.post("/api/rounds/commit", {});
    setRoundId(c.roundId);
    setPegMapHash(null);
    setDecisions(null);
    setBinIndex(null);
    alert(`Round created ${c.roundId}. Commit: ${c.commitHex}`);
  }

  async function startRound() {
    if (!roundId) return alert("Create a round first");
    const payload = { clientSeed, betCents: bet, dropColumn };
    const r = await api.post(`/api/rounds/${roundId}/start`, payload);
    setPegMapHash(r.pegMapHash);
    setDecisions(r.decisions);
    setBinIndex(r.binIndex);
    boardRef.current && boardRef.current.replayPath(r.decisions, r.binIndex);
  }

  async function revealRound() {
    if (!roundId) return;
    await api.post(`/api/rounds/${roundId}/reveal`, {});
    alert(`Server seed revealed (saved serverSeed in DB).`);
  }

  return (
    <div className="game">
      <aside className="controls">
        <button onClick={newRound}>Create Round (server commit)</button>
        <div>
          <label>Drop Column: {dropColumn}</label>
          <input
            type="range"
            min="0"
            max="12"
            value={dropColumn}
            onChange={(e) => setDropColumn(Number(e.target.value))}
          />
        </div>
        <div>
          <label>Bet (cents)</label>
          <input
            value={bet}
            onChange={(e) => setBet(Number(e.target.value))}
          />
        </div>
        <div>
          <label>Client Seed</label>
          <input
            value={clientSeed}
            onChange={(e) => setClientSeed(e.target.value)}
          />
        </div>
        <div>
          <button onClick={startRound}>Start (client seed)</button>
          <button onClick={revealRound}>Reveal</button>
        </div>
        <div>
          <p>
            pegMapHash: <code>{pegMapHash}</code>
          </p>
          <p>Bin: {binIndex}</p>
          <p>RoundId: {roundId}</p>
        </div>
      </aside>
      <div className="board-area">
        <PlinkoBoard ref={boardRef} rows={12} columns={13} />
      </div>
    </div>
  );
}
