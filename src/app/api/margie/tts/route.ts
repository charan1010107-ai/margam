import { NextResponse } from "next/server";
import { z } from "zod";
import {
  checkDistributedRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";
import { BoundedTtlCache } from "@/lib/response-cache";
import { getVerifiedSession } from "@/lib/security";

const ttsAudioCache = new BoundedTtlCache<ArrayBuffer>(100, 30 * 60_000);

const ttsRequestSchema = z.object({
  text: z.string().trim().min(1).max(600),
  locale: z.enum(["en", "te"]).optional(),
});

const DEFAULT_VOICE_ID = "cgSgspJ2msm6clMCkdW9"; // Jessica - Playful, Bright, Warm

export async function POST(req: Request) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkDistributedRateLimit(`margie-tts:${session.userId}`, 15, 60_000);
  if (!rl.allowed) {
    return rateLimitExceededResponse(rl);
  }

  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "ElevenLabs TTS not configured" },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ttsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid text" }, { status: 400 });
  }

  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_VOICE_ID;
  const cacheKey = `${voiceId}:${parsed.data.text}`;
  const cachedAudio = ttsAudioCache.get(cacheKey);
  if (cachedAudio) {
    return new NextResponse(cachedAudio, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, max-age=86400",
        "X-Margie-Cache": "HIT",
      },
    });
  }

  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: parsed.data.text,
          model_id: "eleven_flash_v2_5",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.78,
            style: 0.2,
            use_speaker_boost: true,
          },
        }),
        signal: AbortSignal.timeout(12_000),
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: "TTS upstream unavailable" },
        { status: 502 }
      );
    }

    const audioBuffer = await res.arrayBuffer();
    ttsAudioCache.set(cacheKey, audioBuffer);
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, max-age=86400",
        "X-Margie-Cache": "MISS",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "TTS request failed" },
      { status: 502 }
    );
  }
}
