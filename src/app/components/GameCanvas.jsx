"use client";
import { useEffect, useRef } from "react";
import { useRealtimeGame } from "../../hooks/useRealtimeGame";

export default function GameCanvas() {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const inputIvRef = useRef(null);

  const { connected, meId, world, players, sendInput } = useRealtimeGame("Player");

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { alpha: false });

    // --- tamaño pantalla completa + HiDPI con guarda ---
    let last = { w: 0, h: 0, dpr: 0 };
    let view = { dpr: 1, scale: 1, cssW: 0, cssH: 0 };

    // tamaño de “ventana de cámara” en unidades del mundo (16:9)
    // puedes ajustar el zoom bajando/subiendo VIEW_W/H
    const VIEW_W = 900;
    const VIEW_H = 900 * (9 / 16);

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(window.innerWidth);
      const h = Math.floor(window.innerHeight);
      if (w === last.w && h === last.h && dpr === last.dpr) return;
      last = { w, h, dpr };

      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      // escala para encajar la “ventana” en pantalla
      const scale = Math.min(w / VIEW_W, h / VIEW_H);
      view = { dpr, scale, cssW: w, cssH: h };

      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    // --- input con diagonales + refuerzo periódico ---
    const keys = new Set();
    const dir = () => ({
      ax:
        (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
        (keys.has("a") || keys.has("arrowleft") ? 1 : 0),
      ay:
        (keys.has("s") || keys.has("arrowdown") ? 1 : 0) -
        (keys.has("w") || keys.has("arrowup") ? 1 : 0),
    });
    const onDown = (e) => {
      const k = e.key.toLowerCase();
      if (k.startsWith("arrow")) e.preventDefault();
      keys.add(k);
      const { ax, ay } = dir();
      sendInput(ax, ay);
    };
    const onUp = (e) => {
      const k = e.key.toLowerCase();
      if (k.startsWith("arrow")) e.preventDefault();
      keys.delete(k);
      const { ax, ay } = dir();
      sendInput(ax, ay);
    };
    window.addEventListener("keydown", onDown, { passive: false });
    window.addEventListener("keyup", onUp, { passive: false });

    inputIvRef.current = setInterval(() => {
      const { ax, ay } = dir();
      sendInput(ax, ay, true); // force
    }, 80);

    // --- función para obtener al jugador local (centro x/y) ---
    const meCenter = () => {
      const me = players.find((p) => p.id === meId);
      if (!me) return { cx: world.cx ?? world.width / 2, cy: world.cy ?? world.height / 2, size: 36 };
      return { cx: me.x + (me.size ?? 36) / 2, cy: me.y + (me.size ?? 36) / 2, size: me.size ?? 36 };
    };

    // --- bucle de render ---
    const loop = () => {
      // cámara: centra al jugador en pantalla
      const { cx, cy } = meCenter();
      const sx = view.scale * view.dpr;
      const sy = view.scale * view.dpr;

      // Queremos: world (cx,cy) -> screen center (cssW/2, cssH/2)
      const tx = (view.cssW / 2) * view.dpr - cx * sx;
      const ty = (view.cssH / 2) * view.dpr - cy * sy;

      ctx.setTransform(sx, 0, 0, sy, tx, ty);

      // --- CLIP circular del mundo (en coords del mundo) ---
      const R = world.radius ?? Math.min(world.width, world.height) / 2;
      const WCX = world.cx ?? world.width / 2;
      const WCY = world.cy ?? world.height / 2;

      ctx.save();
      ctx.beginPath();
      ctx.arc(WCX, WCY, R, 0, Math.PI * 2);
      ctx.clip();

      // limpiar y fondo del “mundo”
      ctx.clearRect(WCX - R - 2, WCY - R - 2, (R + 2) * 2, (R + 2) * 2);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(WCX - R, WCY - R, R * 2, R * 2);

      // rejilla dentro del círculo
      ctx.globalAlpha = 0.12;
      ctx.strokeStyle = "#94a3b8";
      for (let x = WCX - R; x <= WCX + R; x += 40) {
        ctx.beginPath(); ctx.moveTo(x + 0.5, WCY - R); ctx.lineTo(x + 0.5, WCY + R); ctx.stroke();
      }
      for (let y = WCY - R; y <= WCY + R; y += 40) {
        ctx.beginPath(); ctx.moveTo(WCX - R, y + 0.5); ctx.lineTo(WCX + R, y + 0.5); ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // jugadores
      for (const p of players) {
        const size = p.size ?? 36;
        ctx.fillStyle = p.id === meId ? "#38bdf8" : "#22c55e";
        ctx.fillRect(p.x, p.y, size, size);
      }

      // borde del círculo (opcional)
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2 / view.scale; // compensar zoom
      ctx.beginPath();
      ctx.arc(WCX, WCY, R, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      // HUD (pantalla)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "white";
      ctx.font = "14px system-ui, sans-serif";
      ctx.fillText(
        `${connected ? "WS: connected" : "WS: connecting…"} • players: ${players.length}`,
        12, 20
      );

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      if (inputIvRef.current) clearInterval(inputIvRef.current);
    };
  }, [world, players, connected, meId, sendInput]);

  // Canvas fullscreen
  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        display: "block",
        background: "#0b1220",
      }}
    />
  );
}
