import { TopBar } from "./components/TopBar";
import { OrganizerView } from "./components/organizer/OrganizerView";
import { ParticipantView } from "./components/participant/ParticipantView";
import { StoreProvider, useStore } from "./state/store";

function Shell() {
  const { state } = useStore();
  return (
    <div className="app-glow min-h-screen text-white">
      <TopBar />
      {state.mode === "ops" ? <OrganizerView /> : <ParticipantView />}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
