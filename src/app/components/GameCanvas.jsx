"use client";
import { useEffect, useRef } from "react";

export default function GameCanvas() {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { alpha: false });

    // --- Resize + HiDPI (retina) ---
    function resize() {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // dibujar en unidades CSS
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    // --- Input: teclas presionadas ---
    const keys = new Set();
    const onDown = (e) => keys.add(e.key.toLowerCase());
    const onUp = (e) => keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);

    // --- Estado mínimo del “juego” ---
    const player = { x: 80, y: 80, size: 36, speed: 220 }; // px/s
    let last = performance.now();
    let fpsAvg = 60;

    // --- Bucle a ~60 FPS (rAF) ---
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); // clamp 50ms
      last = now;
      fpsAvg = fpsAvg * 0.9 + (1 / dt) * 0.1;

      // Update: WASD / flechas
      const vx =
        (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
        (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
      const vy =
        (keys.has("s") || keys.has("arrowdown") ? 1 : 0) -
        (keys.has("w") || keys.has("arrowup") ? 1 : 0);

      player.x += vx * player.speed * dt;
      player.y += vy * player.speed * dt;

      // Limitar a los bordes visibles (en unidades CSS)
      const rect = canvas.getBoundingClientRect();
      player.x = Math.max(0, Math.min(rect.width - player.size, player.x));
      player.y = Math.max(0, Math.min(rect.height - player.size, player.y));

      // Draw
      ctx.clearRect(0, 0, rect.width, rect.height);

      // Fondo
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Rejilla suave para referencia
      ctx.globalAlpha = 0.12;
      ctx.strokeStyle = "#94a3b8";
      for (let x = 0; x < rect.width; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, rect.height); ctx.stroke();
      }
      for (let y = 0; y < rect.height; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(rect.width, y); ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Jugador (cuadrado)
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(player.x, player.y, player.size, player.size);

      // HUD: FPS
      ctx.fillStyle = "white";
      ctx.font = "14px system-ui, sans-serif";
      ctx.fillText(`FPS: ${fpsAvg.toFixed(0)}`, 12, 20);

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      ro.disconnect();
    };
  }, []);

  // Tamaño visual controlado por CSS (el buffer se ajusta con ResizeObserver)
  return (
    <div
      style={{
        width: "100%",
        maxWidth: 960,
        margin: "24px auto",
        aspectRatio: "16 / 9",
        borderRadius: 12,
        overflow: "hidden",
        boxShadow: "0 8px 32px rgba(0,0,0,.25)",
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          position: "fixed",
          inset: 0,             // top:0 right:0 bottom:0 left:0
          width: "100vw",
          height: "100vh",
          display: "block",
          background: "#0f172a",
        }}
      />
    </div>
  );
}
