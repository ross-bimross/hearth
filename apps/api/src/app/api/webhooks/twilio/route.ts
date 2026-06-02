import { NextRequest, NextResponse } from "next/server";
import { ingestMessage } from "@/lib/ingest";

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const from = String(form.get("From") ?? "");
  const body = String(form.get("Body") ?? "");
  const messageSid = String(form.get("MessageSid") ?? "");
  const numMedia = Number(form.get("NumMedia") ?? 0);

  const media: { url: string; contentType: string }[] = [];
  for (let i = 0; i < numMedia; i++) {
    media.push({
      url: String(form.get(`MediaUrl${i}`) ?? ""),
      contentType: String(form.get(`MediaContentType${i}`) ?? ""),
    });
  }

  await ingestMessage({
    source: "whatsapp_bot",
    sourceMessageId: messageSid,
    fromPhone: from.replace(/^whatsapp:/, ""),
    text: body,
    media,
  });

  return new NextResponse(
    `<?xml version="1.0" encoding="UTF-8"?><Response></Response>`,
    { headers: { "Content-Type": "text/xml" } },
  );
}
