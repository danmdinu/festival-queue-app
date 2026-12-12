import { AngleRoi } from "./components/AngleRoi";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { LittleLaw } from "./components/LittleLaw";
import { MultiRoi } from "./components/MultiRoi";
import { SceneExplorer } from "./components/SceneExplorer";
import { Scorecard } from "./components/Scorecard";
import { BENCHMARK_STAMP } from "./data/benchmarks";

export default function App() {
  return (
    <div id="top" className="app-glow min-h-screen">
      <Header />
      <main>
        <Hero />
        <SceneExplorer />
        <Scorecard />
        <AngleRoi />
        <MultiRoi />
        <LittleLaw />
      </main>
      <footer className="mx-auto max-w-7xl px-4 pt-4 pb-12 text-sm text-white/45 md:px-6">
        <p>
          Cifre măsurate la {BENCHMARK_STAMP}. Surse: results_nibiru.md, detector_counts_nibiru.json,
          results_detector.md, results_front.md, grok_general_comparison.json (xai:grok-4.3, două rulări pe cadru),
          hackstage_trenta_pizza_reading.json și hackstage_entry_queue_reading.json. Detector: YOLO11x, felii,
          prag 0,15, ROI desenat o dată la montare.
        </p>
      </footer>
    </div>
  );
}
