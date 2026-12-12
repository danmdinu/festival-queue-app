import { CornerCases } from "./components/CornerCases";
import { Examples } from "./components/Examples";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";

export default function App() {
  return (
    <div id="top" className="app-glow min-h-screen">
      <Header />
      <main>
        <Hero />
        <Examples />
        <CornerCases />
      </main>
      <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-white/40 md:px-6">
        Măsurat pe 12 decembrie 2026. YOLO11x felii + ROI, conf 0,15. VLM: xai:grok-4.3, două rulări pe cadru.
      </footer>
    </div>
  );
}
