import { GatedStageView } from "@/components/GatedStageView";

export const metadata = { title: "Flashcards" };

export default function FlashcardsPage() {
  return <GatedStageView routeTitle="Flashcards" targetStage="Stage 5" />;
}
