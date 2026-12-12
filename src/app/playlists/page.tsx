import { GatedStageView } from "@/components/GatedStageView";

export const metadata = { title: "Playlists" };

export default function PlaylistsPage() {
  return <GatedStageView routeTitle="Playlists" targetStage="Stage 5" />;
}
