"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { socket } from "../lib/socket";

const PROTOCOL = Number(process.env.NEXT_PUBLIC_PROTOCOL_VERSION ?? 1);

// Convierte array de players del server → Map rápido para lookup
function toMap(arr) {
  const m = new Map();
  for (const p of arr) m.set(p.id, p);
  return m;
}

export function useRealtimeGame(nickname = "Player") {
  const [connected, setConnected] = useState(false);
  const [meId, setMeId] = useState(null);
  const [world, setWorld] = useState({ width: 1600, height: 900 });
  const playersRef = useRef(new Map());           // estado autoritativo más reciente
  const [playersVersion, setPlayersVersion] = useState(0); // trigger render
  const seqRef = useRef(0);                       // contador de inputs
  const lastDirRef = useRef("0,0");               // evitar spam si no cambió dirección
  const joinSentRef = useRef(false);

  // conectar y registrar handlers + heartbeat
  useEffect(() => {
    function onConnect() {
      setConnected(true);
      // join (handshake)
      if (!joinSentRef.current) {
        socket.emit("join", { nickname, protocolVersion: PROTOCOL });
        joinSentRef.current = true;
      }
    }
    function onDisconnect() {
      setConnected(false);
      setMeId(null);
      playersRef.current.clear();
      setPlayersVersion((v) => v + 1);
      joinSentRef.current = false;
    }
    function onWelcome(msg) {
      setMeId(msg.playerId);
      if (msg.world?.width && msg.world?.height) setWorld(msg.world);
    }
    function onSnapshot(msg) {
      // msg.players = [{id,x,y,vx,vy,size}]
      playersRef.current = toMap(msg.players || []);
      setPlayersVersion((v) => v + 1); // rerender canvas
      // msg.ackSeq existe por socket (para reconciliación más adelante)
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("welcome", onWelcome);
    socket.on("snapshot", onSnapshot);

    if (!socket.connected) socket.connect();

    // 💓 Heartbeat cada 5s para evitar que el server te marque como inactivo
    const hb = setInterval(() => {
      if (socket.connected) {
        socket.emit("ping2", { tClient: Date.now() });
      }
    }, 5000);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("welcome", onWelcome);
      socket.off("snapshot", onSnapshot);
      clearInterval(hb);
      // Si prefieres desconectar al desmontar:
      // socket.disconnect();
    };
  }, [nickname]);

  // Enviar input (ax,ay ∈ {-1,0,1})
  // force=true salta el filtro anti-spam; útil para un refuerzo periódico desde el canvas
  const sendInput = (ax, ay, force = false) => {
    const key = `${ax},${ay}`;
    if (!force && key === lastDirRef.current) return;
    lastDirRef.current = key;
    const seq = ++seqRef.current;
    socket.emit("input", { ax, ay, seq, tClient: Date.now() });
  };

  // snapshot actual como array (para dibujar)
  const players = useMemo(
    () => Array.from(playersRef.current.values()),
    [playersVersion]
  );

  return { connected, meId, world, players, sendInput };
}
