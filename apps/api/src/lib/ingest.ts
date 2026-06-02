import Anthropic from "@anthropic-ai/sdk";
import { PrismaClient } from "@prisma/client";
import type { IngestionSource } from "@hearth/shared";

const prisma = new PrismaClient();
const anthropic = new Anthropic();

interface IngestInput {
  source: IngestionSource;
  sourceMessageId?: string;
  fromPhone?: string;
  childId?: string;
  authorId?: string;
  text: string;
  media?: { url: string; contentType: string }[];
  capturedAt?: string;
}

const EXTRACTION_SYSTEM = `You extract structured developmental events from caregiver messages about a young child.

Return JSON of shape:
{
  "events": [
    {
      "kind": "sleep" | "meal" | "vocab" | "mood" | "milestone" | "health" | "activity" | "note",
      "occurredAt": ISO8601 (best inference; default to message time),
      "data": { ...kind-specific fields }
    }
  ]
}

Examples of kind-specific data:
- sleep: { "startedAt": ISO, "endedAt": ISO, "quality": "good"|"poor"|"interrupted" }
- meal: { "what": "pasta with peas", "consumption": "most"|"some"|"none", "mealType": "breakfast"|"lunch"|"dinner"|"snack" }
- vocab: { "word": "duck", "context": "at the park" }
- mood: { "descriptor": "fussy"|"happy"|"tired", "context": "..." }

If the message has no extractable signal, return { "events": [] }. Never invent data.`;

export async function ingestMessage(input: IngestInput) {
  let child = input.childId
    ? await prisma.child.findUnique({ where: { id: input.childId } })
    : null;
  let author = input.authorId
    ? await prisma.careTeamMember.findUnique({ where: { id: input.authorId } })
    : null;

  if (!child && input.fromPhone) {
    author = await prisma.careTeamMember.findUnique({
      where: { phone: input.fromPhone },
      include: { child: true },
    });
    if (author) {
      child = await prisma.child.findUnique({ where: { id: author.childId } });
    }
  }

  if (!child) {
    return { events: [], reason: "no_child_resolved" as const };
  }

  const messageTime = input.capturedAt ?? new Date().toISOString();

  const completion = await anthropic.messages.create({
    model: "claude-opus-4-7",
    max_tokens: 1024,
    system: [
      {
        type: "text",
        text: EXTRACTION_SYSTEM,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: `Child: ${child.name} (DOB ${child.dateOfBirth.toISOString().slice(0, 10)})
Message time: ${messageTime}
Message: ${input.text}`,
      },
    ],
  });

  const textBlock = completion.content.find((b) => b.type === "text");
  const raw = textBlock && "text" in textBlock ? textBlock.text : "{}";
  let parsed: { events: Array<{ kind: string; occurredAt: string; data: unknown }> };
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = { events: [] };
  }

  const created = await Promise.all(
    parsed.events.map((e) =>
      prisma.childEvent.create({
        data: {
          childId: child.id,
          authorId: author?.id,
          kind: e.kind,
          occurredAt: new Date(e.occurredAt),
          source: input.source,
          sourceMessageId: input.sourceMessageId,
          data: e.data as object,
          rawText: input.text,
        },
      }),
    ),
  );

  return { events: created };
}
