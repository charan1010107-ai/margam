import { GatedStageView } from "@/components/GatedStageView";

export const metadata = { title: "Scholarships" };

export default function ScholarshipsPage() {
  return <GatedStageView routeTitle="Scholarships" targetStage="Stage 6" />;
}
