import GameCanvas from "../components/GameCanvas";

export const metadata = { title: "Game • Realtime" };

export default function Page() {
  return (
    <main style={{ padding: 16 }}>
      <h1 style={{ fontFamily: "system-ui, sans-serif", fontWeight: 700 }}>
        Demo multijugador — tiempo real
      </h1>
      <p style={{ color: "#64748b" }}>WASD / Flechas para moverte.</p>
      <GameCanvas />
    </main>
  );
}
