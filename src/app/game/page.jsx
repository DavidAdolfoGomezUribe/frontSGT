import GameCanvas from "../components/GameCanvas";

export const metadata = { title: "Game • Canvas 2D" };

export default function Page() {
  return (
    <main style={{ padding: "16px" }}>
      <h1 style={{ fontFamily: "system-ui, sans-serif", fontWeight: 700 }}>
        Demo Canvas 2D (60 FPS)
      </h1>
      <p style={{ color: "#64748b", marginTop: 4 }}>
        Mueve el cuadrado con WASD o flechas. Esto sienta la base para el multijugador.
      </p>
      <GameCanvas />
    </main>
  );
}
