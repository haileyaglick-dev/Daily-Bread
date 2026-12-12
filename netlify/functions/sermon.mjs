// Daily Bread — sermon notes reader.
// Receives photos of handwritten church notes, asks Claude to read them,
// and streams back a JSON "week plan" the app weaves into prayers and devotionals.
//
// Environment variables (Netlify → Site configuration → Environment variables):
//   ANTHROPIC_API_KEY  (required)  your key from console.anthropic.com
//   APP_PASSCODE       (required)  any passcode you choose; you type it once in the app
//   CLAUDE_MODEL       (optional)  defaults to claude-sonnet-5-5

const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-5-5";
const MAX_PHOTOS = 6;

const SYSTEM = `You help a Christian woman carry what she heard at church into her week.
She will send photos of her handwritten sermon notes. Read the handwriting carefully.

Rules:
- Base everything on what is actually in her notes. Do not invent quotes or claim the pastor said things that aren't written.
- Where the notes are thin, you may add faithful, mainstream Christian application, but keep it clearly tied to the notes' main idea.
- For scripture, give references only (e.g. "Romans 8:28"). Do not quote verse text.
- Plain, warm, direct language. No jargon. Address her as "you" in questions and "I/me" in prayer lines.
- If parts are unreadable, say so briefly in "unreadable" and work with what you can read.

Respond with ONLY a JSON object, no markdown, in exactly this shape:
{
  "title": "sermon title from notes, or a short descriptive title",
  "speaker": "speaker name if written, else empty string",
  "scriptures": ["references mentioned in the notes"],
  "bigIdea": "the main point in one sentence",
  "remember": "one short, memorable line that captures the message, for revisiting it weeks later",
  "summary": "a 3–5 sentence synopsis of the message in plain language",
  "keyPoints": ["3–5 short key points from the notes"],
  "action": "one practical thing to do this week, based on the message",
  "morningLine": "one sentence to pray in the morning, in first person, tied to the message",
  "nightLine": "one sentence to pray at night, in first person, tied to the message",
  "days": [
    {
      "focus": "2–4 word theme for the day",
      "ref": "one Bible reference to read that day — use the sermon's scriptures first, then closely related passages",
      "idea": "2–3 sentences connecting that passage to the message and to everyday life",
      "question": "one short reflection question",
      "reminder": "a short phone-notification line (under 80 characters) that calls the message back to mind"
    }
  ],
  "midweek": "one honest check-in question for halfway through the week",
  "prayerTopics": ["2–4 short items to add to her prayer list, e.g. people or needs mentioned"],
  "unreadable": "brief note about anything you couldn't read, or empty string"
}
"days" must have exactly 7 items: day 1 is the day of the service, and the week should build on the message step by step.`;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const key = process.env.ANTHROPIC_API_KEY;
  const pass = process.env.APP_PASSCODE;
  if (!key) return json({ error: "The notes reader isn’t set up yet (missing API key)." }, 500);
  if (!pass) return json({ error: "The notes reader isn’t set up yet (missing passcode)." }, 500);
  if (req.headers.get("x-app-passcode") !== pass) return json({ error: "Wrong passcode — check Settings in the app." }, 401);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request." }, 400); }
  const images = Array.isArray(body.images) ? body.images.filter((s) => typeof s === "string" && s.length > 100).slice(0, MAX_PHOTOS) : [];
  if (!images.length) return json({ error: "No photos were sent." }, 400);

  const details = [
    body.service ? `Service: ${body.service}` : "",
    body.date ? `Date: ${body.date}` : "",
    body.title ? `Title she wrote: ${body.title}` : "",
    body.take ? `Her one-line takeaway: ${body.take}` : "",
  ].filter(Boolean).join("\n");

  const content = [
    ...images.map((data) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } })),
    { type: "text", text: `Here ${images.length === 1 ? "is a photo" : `are ${images.length} photos`} of my church notes.${details ? "\n" + details : ""}\nReturn the JSON.` },
  ];

  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 4000, stream: true, system: SYSTEM, messages: [{ role: "user", content }] }),
  });

  if (!upstream.ok || !upstream.body) {
    let detail = "";
    try { detail = (await upstream.text()).slice(0, 400); } catch {}
    return json({ error: `Claude couldn’t read the notes (error ${upstream.status}).`, detail }, 502);
  }

  // Turn Claude's event stream into plain text so the app can just read it.
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body.getReader();
      let buf = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf("\n\n")) >= 0) {
            const event = buf.slice(0, i);
            buf = buf.slice(i + 2);
            const line = event.split("\n").find((l) => l.startsWith("data:"));
            if (!line) continue;
            let d;
            try { d = JSON.parse(line.slice(5)); } catch { continue; }
            if (d.type === "content_block_delta" && d.delta && d.delta.type === "text_delta") controller.enqueue(enc.encode(d.delta.text));
            else if (d.type === "error") controller.enqueue(enc.encode("\n__ERROR__" + JSON.stringify(d.error || {})));
          }
        }
      } catch (e) {
        controller.enqueue(enc.encode("\n__ERROR__" + JSON.stringify({ message: String(e) })));
      }
      controller.close();
    },
  });

  return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
};

export const config = { path: "/api/sermon" };
