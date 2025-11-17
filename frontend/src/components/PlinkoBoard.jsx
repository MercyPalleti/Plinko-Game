import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from "react";
import confetti from "canvas-confetti";
import { Howl } from "howler";

const pegSound = new Howl({
  src: ["/sounds/peg-tick.mp3"],
  volume: 0.2
});
const winSound = new Howl({
  src: ["/sounds/win.mp3"],
  volume: 0.4
});

const PlinkoBoard = forwardRef(({ rows = 12, columns = 13 }, ref) => {
  const canvasRef = useRef();
  const [muted, setMuted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useImperativeHandle(ref, () => ({
    replayPath(decisions = [], binIndex = 0) {
      drawReplay(decisions, binIndex);
    }
  }));

  useEffect(() => {
    const c = canvasRef.current;
    c.width = 600;
    c.height = 600;
    drawGrid();

    // motion preference
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
  }, []);

  function playTick() {
    if (!muted && !reducedMotion) pegSound.play();
  }

  function playWin() {
    if (!muted && !reducedMotion) winSound.play();
  }

  function drawGrid() {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const pegSpacingX = canvas.width / columns;
    const rowSpacing = (canvas.height - 160) / rows;
    const topY = 60;

    for (let r = 0; r < rows; r++) {
      for (let p = 0; p <= r; p++) {
        const x = canvas.width / 2 - (r * pegSpacingX) / 2 + p * pegSpacingX;
        const y = topY + r * rowSpacing;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#374151";
        ctx.fill();
      }
    }

    // bins
    ctx.strokeStyle = "#ccc";
    for (let b = 0; b < columns; b++) {
      const x = (b + 0.5) * (canvas.width / columns);
      ctx.beginPath();
      ctx.moveTo(x, canvas.height - 80);
      ctx.lineTo(x, canvas.height - 20);
      ctx.stroke();
    }
  }

  async function drawReplay(decisions, binIndex) {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    drawGrid();

    const pegSpacingX = canvas.width / columns;
    const rowSpacing = (canvas.height - 160) / rows;
    const topY = 60;
    let pos = 0;
    const centerX = canvas.width / 2;

    for (let r = 0; r < decisions.length; r++) {
      const pegIndex = Math.min(pos, r);
      const pegX = centerX - (r * pegSpacingX) / 2 + pegIndex * pegSpacingX;
      const pegY = topY + r * rowSpacing;

      await new Promise((resolve) => setTimeout(resolve, reducedMotion ? 0 : 150));
      drawGrid();

      ctx.beginPath();
      ctx.arc(pegX, pegY - 8, 10, 0, Math.PI * 2);
      ctx.fillStyle = "#ef4444";
      ctx.fill();
      playTick();

      if (decisions[r] === "R") pos++;
    }

    // final landing
    const finalX = (binIndex + 0.5) * (canvas.width / columns);
    const finalY = canvas.height - 90;

    drawGrid();
    ctx.beginPath();
    ctx.arc(finalX, finalY, 14, 0, Math.PI * 2);
    ctx.fillStyle = "#facc15";
    ctx.fill();
    playWin();

    // confetti celebration 🎉
    if (!reducedMotion) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { x: finalX / canvas.width, y: 0.8 },
        colors: ["#fde047", "#f87171", "#60a5fa"]
      });
    }
  }

  return (
    <div className="plinko-wrapper">
      <canvas
        ref={canvasRef}
        style={{
          borderRadius: 12,
          boxShadow: "0 6px 18px rgba(0,0,0,0.1)",
          background: "#f8fafc"
        }}
      />
      <button
        onClick={() => setMuted(!muted)}
        className="mute-btn"
        aria-label="Toggle sound"
      >
        {muted ? "🔇" : "🔊"}
      </button>
    </div>
  );
});

export default PlinkoBoard;
