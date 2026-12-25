import { NextResponse } from "next/server";

const ADMIN_DASHBOARD_URL = "https://cupid-three-ashen.vercel.app/admin";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      reason?: string;
      postContent?: string;
      postId?: string;
    };

    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (!webhookUrl) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const reason = (body.reason || "Unspecified").slice(0, 80);
    const rawSnippet = (body.postContent || "(No text — photo post)").trim();
    const snippet =
      rawSnippet.length > 200 ? `${rawSnippet.slice(0, 200)}...` : rawSnippet;

    const payload = {
      content: [
        "🚨 **New Post Report on Cupid**",
        `**Reason:** ${reason}`,
        `**Post Snippet:** ${snippet}`,
        `**Review Queue:** ${ADMIN_DASHBOARD_URL}`,
      ].join("\n"),
    };

    const discordRes = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!discordRes.ok) {
      return NextResponse.json(
        { ok: false, error: "Webhook request failed" },
        { status: 200 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
