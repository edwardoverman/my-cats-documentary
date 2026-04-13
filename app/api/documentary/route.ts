import Anthropic from "@anthropic-ai/sdk";
import type { CatInterview } from "@/lib/cat-interview";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const MODEL = "claude-sonnet-4-20250514";

function buildPrompt(answers: CatInterview): string {
  return `You are writing narration for a BBC-style nature documentary, spoken in the voice and rhythm of David Attenborough: hushed wonder, precise vocabulary, long reflective sentences, and gentle gravitas—then subvert it with absurd comedy.

Use ONLY these facts about the subject (a domestic cat). Do not invent contradictory biographical details; you may embellish tone and imagery.

Cat's name: ${answers.name}
Breed or appearance: ${answers.breedOrColor}
Most annoying habit: ${answers.annoyingHabit}
Greatest achievement: ${answers.greatestAchievement}
Villain origin story: ${answers.villainOrigin}
Feelings about Mondays: ${answers.mondays}

Write a short nature documentary script, 3-4 paragraphs, very funny, suitable to read aloud. No stage directions in brackets—just the narration. No title line. Address the cat by name at least once.`;
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing ANTHROPIC_API_KEY. Add it to .env.local and restart the dev server." },
      { status: 500 },
    );
  }

  let body: CatInterview;
  try {
    body = (await request.json()) as CatInterview;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const fields: (keyof CatInterview)[] = [
    "name",
    "breedOrColor",
    "annoyingHabit",
    "greatestAchievement",
    "villainOrigin",
    "mondays",
  ];

  for (const key of fields) {
    if (typeof body[key] !== "string" || !body[key].trim()) {
      return NextResponse.json(
        { error: `Missing or invalid field: ${key}` },
        { status: 400 },
      );
    }
  }

  const anthropic = new Anthropic({ apiKey });

  try {
    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1200,
      messages: [
        {
          role: "user",
          content: buildPrompt(body),
        },
      ],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    const script =
      textBlock && textBlock.type === "text" ? textBlock.text.trim() : "";

    if (!script) {
      return NextResponse.json(
        { error: "The model returned an empty response. Try again." },
        { status: 502 },
      );
    }

    return NextResponse.json({ script });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Anthropic API error: ${message}` },
      { status: 502 },
    );
  }
}
