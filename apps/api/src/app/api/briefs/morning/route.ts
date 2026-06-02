import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const anthropic = new Anthropic();

const BRIEF_SYSTEM = `You write a short, warm morning brief for a parent about their young child.

Voice: Bob Ross meets a thoughtful pediatrician. Reassurance and next steps. Never a performance score.

Structure:
1. One sentence on yesterday's shape (sleep, mood, eating).
2. One developmental observation grounded in the actual events (vocab, milestones, patterns).
3. Two or three concrete suggestions for today.

Keep it under 120 words. Speak directly to the parent ("you"), not about the child in third person clinical voice.`;

export async function GET(req: NextRequest) {
  const childId = req.nextUrl.searchParams.get("childId");
  if (!childId) {
    return NextResponse.json({ error: "childId required" }, { status: 400 });
  }

  const child = await prisma.child.findUnique({ where: { id: childId } });
  if (!child) {
    return NextResponse.json({ error: "child not found" }, { status: 404 });
  }

  const since = new Date(Date.now() - 36 * 60 * 60 * 1000);
  const events = await prisma.childEvent.findMany({
    where: { childId, occurredAt: { gte: since } },
    orderBy: { occurredAt: "asc" },
  });

  const ageMonths = monthsBetween(child.dateOfBirth, new Date());

  const completion = await anthropic.messages.create({
    model: "claude-opus-4-7",
    max_tokens: 512,
    system: [
      { type: "text", text: BRIEF_SYSTEM, cache_control: { type: "ephemeral" } },
    ],
    messages: [
      {
        role: "user",
        content: `Child: ${child.name}, ${ageMonths} months old.
Events from the last 36 hours (JSON):
${JSON.stringify(events.map((e) => ({ kind: e.kind, at: e.occurredAt, data: e.data })), null, 2)}

Write the morning brief.`,
      },
    ],
  });

  const text = completion.content.find((b) => b.type === "text");
  const brief = text && "text" in text ? text.text : "";

  return NextResponse.json({ childId, brief });
}

function monthsBetween(a: Date, b: Date): number {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
}
