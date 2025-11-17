import React, { useState } from "react";
import { api } from "../utils/api";

export default function Verify() {
  const [serverSeed, setServerSeed] = useState("");
  const [clientSeed, setClientSeed] = useState("");
  const [nonce, setNonce] = useState("");
  const [dropColumn, setDropColumn] = useState(6);
  const [result, setResult] = useState(null);

  async function runVerify() {
    const q = new URLSearchParams({ serverSeed, clientSeed, nonce, dropColumn }).toString();
    const r = await api.get(`/api/rounds/verify?${q}`);
    setResult(r);
  }

  return (
    <div className="verify">
      <h2>Verifier</h2>
      <div className="form">
        <label>serverSeed</label>
        <input value={serverSeed} onChange={e=>setServerSeed(e.target.value)} />
        <label>clientSeed</label>
        <input value={clientSeed} onChange={e=>setClientSeed(e.target.value)} />
        <label>nonce</label>
        <input value={nonce} onChange={e=>setNonce(e.target.value)} />
        <label>dropColumn</label>
        <input type="number" min="0" max="12" value={dropColumn} onChange={e=>setDropColumn(e.target.value)} />
        <button onClick={runVerify}>Verify</button>
      </div>
      {result && (
        <div className="result">
          <p>commitHex: <code>{result.commitHex}</code></p>
          <p>combinedSeed: <code>{result.combinedSeed}</code></p>
          <p>pegMapHash: <code>{result.pegMapHash}</code></p>
          <p>binIndex: {result.binIndex}</p>
          <p>decisions: {JSON.stringify(result.decisions)}</p>
        </div>
      )}
    </div>
  );
}
