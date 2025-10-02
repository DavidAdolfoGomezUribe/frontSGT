"use client";
import { useEffect, useRef } from "react";
import { useRealtimeGame } from "../../hooks/useRealtimeGame";

export default function GameCanvas() {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);

  // 👇 tiempo real: estado y funciones
  const { connected, meId, world, players, sendInput } = useRealtimeGame("Player");

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { alpha: false });

    // --- Resize + HiDPI + "encajar mundo" ---
    let view = { dpr: 1, scale: 1, offX: 0, offY: 0, cssW: 0, cssH: 0 };

    function resize() {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);

      // Escala uniforme para encajar el mundo (world.width x world.height)
      const scale = Math.min(rect.width / world.width, rect.height / world.height);
      const offX = (rect.width - world.width * scale) / 2;
      const offY = (rect.height - world.height * scale) / 2;

      view = { dpr, scale, offX, offY, cssW: rect.width, cssH: rect.height };
      ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offX * dpr, offY * dpr);
      // A partir de aquí, dibujar en unidades del "mundo" (px del server)
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    // --- Input de teclas → intenciones (ax, ay) ---
    const keys = new Set();
    const onDown = (e) => { keys.add(e.key.toLowerCase()); sendDir(); };
    const onUp   = (e) => { keys.delete(e.key.toLowerCase()); sendDir(); };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);

    function sendDir() {
      const ax = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
      const ay = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
      sendInput(ax, ay); // ← enviamos al servidor; él decide posiciones
    }

    // Recalcular transform si cambia el tamaño del mundo (cuando llega welcome)
    const worldObserver = new MutationObserver(() => resize());

    // --- Loop de render a ~60 FPS ---
    const loop = () => {
      // Fondo (dibujamos en coords de mundo gracias a setTransform)
      ctx.save();
      ctx.setTransform(view.scale * view.dpr, 0, 0, view.scale * view.dpr, view.offX * view.dpr, view.offY * view.dpr);
      ctx.clearRect(0, 0, world.width, world.height);

      // fondo
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, world.width, world.height);

      // rejilla
      ctx.globalAlpha = 0.12;
      ctx.strokeStyle = "#94a3b8";
      for (let x = 0; x < world.width; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, world.height); ctx.stroke();
      }
      for (let y = 0; y < world.height; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(world.width, y); ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // jugadores
      for (const p of players) {
        ctx.fillStyle = p.id === meId ? "#38bdf8" : "#22c55e";
        const size = p.size ?? 36;
        ctx.fillRect(p.x, p.y, size, size);
      }

      ctx.restore();

      // HUD (sin transform, en px de pantalla)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "white";
      ctx.font = "14px system-ui, sans-serif";
      const status = connected ? `WS: connected` : `WS: connecting...`;
      ctx.fillText(`${status} • players: ${players.length}`, 12, 20);

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      ro.disconnect();
      worldObserver.disconnect();
    };
  }, [world, players, connected, meId, sendInput]);

  // Canvas full-width responsive (puedes cambiar a fullscreen si quieres)
return (
  <canvas
    ref={canvasRef}
    style={{
      position: "fixed",
      inset: 0,               // ocupa toda la ventana
      width: "100vw",
      height: "100vh",
      display: "block",
      background: "#0f172a",
    }}
  />
);
}
