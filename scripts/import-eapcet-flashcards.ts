import fs from "node:fs";
import path from "node:path";
import { PrismaClient, PublicationStatus, Subject } from "@prisma/client";
import { z } from "zod";

const dbUrl = process.env.DIRECT_MIGRATION_URL ?? process.env.DATABASE_URL;
const prisma = new PrismaClient(
  dbUrl ? { datasources: { db: { url: dbUrl } } } : undefined
);

const cardSchema = z.object({
  id: z.string().min(1),
  frontEn: z.string().min(1),
  backEn: z.string().min(1),
  explanationEn: z.string().min(1),
});

const deckSchema = z.object({
  subject: z.enum(["MATHS", "PHYSICS", "CHEMISTRY"]),
  chapterId: z.string().min(1),
  chapterEn: z.string().min(1),
  chapterTe: z.string().min(1),
  titleEn: z.string().min(1),
  titleTe: z.string().min(1),
  descriptionEn: z.string().min(1),
  descriptionTe: z.string().min(1),
  cards: z.array(cardSchema).min(1),
});

const DATA_FILES = ["maths.json", "physics.json", "chemistry.json"];

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const dataDir = path.resolve(process.cwd(), "prisma/data/flashcards");

  let totalDecks = 0;
  let totalCards = 0;

  for (const file of DATA_FILES) {
    const filePath = path.join(dataDir, file);
    if (!fs.existsSync(filePath)) {
      console.log(`Skipping ${file} (not found).`);
      continue;
    }

    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const decks = z.array(deckSchema).parse(raw);
    const fileCards = decks.reduce((acc, d) => acc + d.cards.length, 0);
    console.log(`Validated ${decks.length} decks (${fileCards} cards) in ${file}`);

    if (dryRun) {
      totalDecks += decks.length;
      totalCards += fileCards;
      continue;
    }

    for (const d of decks) {
      const deckExternalId = `eapcet-deck-${d.chapterId}`;
      const deck = await prisma.flashcardDeck.upsert({
        where: { externalId: deckExternalId },
        create: {
          externalId: deckExternalId,
          subject: d.subject as Subject,
          chapterId: d.chapterId,
          chapterEn: d.chapterEn,
          chapterTe: d.chapterTe,
          titleEn: d.titleEn,
          titleTe: d.titleTe,
          descriptionEn: d.descriptionEn,
          descriptionTe: d.descriptionTe,
          sourceTitle: "Margam TS/AP EAPCET Syllabus Revision Bank",
          sourceUrl: "https://eapcet.tsche.ac.in",
          verifiedAt: new Date("2026-06-01T00:00:00Z"),
          status: PublicationStatus.PUBLISHED,
          isSample: false,
        },
        update: {
          subject: d.subject as Subject,
          chapterId: d.chapterId,
          chapterEn: d.chapterEn,
          chapterTe: d.chapterTe,
          titleEn: d.titleEn,
          titleTe: d.titleTe,
          descriptionEn: d.descriptionEn,
          descriptionTe: d.descriptionTe,
          status: PublicationStatus.PUBLISHED,
          isSample: false,
        },
      });

      totalDecks += 1;

      for (const c of d.cards) {
        const cardExternalId = `eapcet-fc-${d.chapterId}-${c.id}`;
        await prisma.flashcard.upsert({
          where: { externalId: cardExternalId },
          create: {
            externalId: cardExternalId,
            deckId: deck.id,
            frontEn: c.frontEn,
            frontTe: c.frontEn,
            backEn: c.backEn,
            backTe: c.backEn,
            explanationEn: c.explanationEn,
            explanationTe: c.explanationEn,
            status: PublicationStatus.PUBLISHED,
            isSample: false,
          },
          update: {
            deckId: deck.id,
            frontEn: c.frontEn,
            frontTe: c.frontEn,
            backEn: c.backEn,
            backTe: c.backEn,
            explanationEn: c.explanationEn,
            explanationTe: c.explanationEn,
            status: PublicationStatus.PUBLISHED,
            isSample: false,
          },
        });
        totalCards += 1;
      }
    }
  }

  console.log(`Done. Total decks: ${totalDecks}, total flashcards: ${totalCards}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
