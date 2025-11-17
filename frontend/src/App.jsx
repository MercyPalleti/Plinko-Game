import React, { useState } from "react";
import Game from "./pages/Game";
import Verify from "./pages/Verify";

export default function App() {
  const [page, setPage] = useState("game");
  return (
    <div className="app">
      <header className="topbar">
        <h1>Plinko Lab</h1>
        <nav>
          <button onClick={() => setPage("game")}>Game</button>
          <button onClick={() => setPage("verify")}>Verifier</button>
        </nav>
      </header>
      <main>
        {page === "game" ? <Game /> : <Verify />}
      </main>
    </div>
  );
}
