import { TopBar } from "./components/TopBar";
import { OrganizerView } from "./components/organizer/OrganizerView";
import { StoreProvider } from "./state/store";

export default function App() {
  return (
    <StoreProvider>
      <div className="app-glow min-h-screen text-white">
        <TopBar />
        <OrganizerView />
      </div>
    </StoreProvider>
  );
}
