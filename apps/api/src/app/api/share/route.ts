import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ingestMessage } from "@/lib/ingest";

const ShareBody = z.object({
  childId: z.string(),
  authorId: z.string(),
  text: z.string().optional(),
  media: z
    .array(z.object({ url: z.string().url(), contentType: z.string() }))
    .optional(),
  capturedAt: z.string().datetime().optional(),
});

export async function POST(req: NextRequest) {
  const json = await req.json();
  const parsed = ShareBody.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const event = await ingestMessage({
    source: "share_sheet",
    childId: parsed.data.childId,
    authorId: parsed.data.authorId,
    text: parsed.data.text ?? "",
    media: parsed.data.media ?? [],
    capturedAt: parsed.data.capturedAt,
  });

  return NextResponse.json({ ok: true, eventCount: event.events.length });
}
