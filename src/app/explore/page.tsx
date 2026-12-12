import { GatedStageView } from "@/components/GatedStageView";

export const metadata = { title: "Events & Workshops" };

export default function ExplorePage() {
  return (
    <GatedStageView routeTitle="Events & Workshops" targetStage="Stage 6" />
  );
}
