import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-black text-white">
      <div className="text-center space-y-6">
        <h1 className="text-3xl sm:text-4xl font-bold">
          Demo multijugador — Canvas 2D
        </h1>

        <Link
          href="/game"
          className="inline-flex items-center gap-2 rounded-full px-6 py-3 bg-white text-black font-semibold hover:opacity-90 transition"
        >
          🎮 Jugar demo
        </Link>
      </div>
    </main>
  );
}
