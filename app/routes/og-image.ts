import { env } from "cloudflare:workers";
import { ImageResponse } from "workers-og";
import type { ReactNode } from "react";
import type { Route } from "./+types/og-image";
import { decodeEntities, plainText } from "../lib/text";

// workers-og's HTML-string parser passes text through without decoding entities, so escaped
// characters (`&#39;`, `&amp;`, `&nbsp;`) render literally. Build the element tree directly instead:
// text children are plain strings and need no escaping at all.
type Style = Record<string, string | number>;
function el(type: string, style: Style, ...children: Array<ReactNode>): ReactNode {
  return { type, key: null, props: { style, children: children.length === 1 ? children[0] : children } } as unknown as ReactNode;
}
export async function loader({ params }: Route.LoaderArgs) {
  const [profile, settings] = await Promise.all([
    env.DB.prepare("SELECT display_name,handle FROM profile WHERE id=1").first<{ display_name: string; handle: string }>(),
    env.DB.prepare("SELECT site_name,site_description FROM site_settings WHERE id=1").first<{ site_name: string; site_description: string }>(),
  ]);
  const siteName = settings?.site_name || "Fikra";
  const author = profile?.display_name || "Site Owner";
  const handle = profile?.handle || "owner";
  let title = settings?.site_description || "An independent, single-author social blog.";
  let label = siteName.toUpperCase().slice(0, 42);
  if (params.postId !== "home") {
    const post = await env.DB.prepare("SELECT title, body, body_format, kind FROM posts WHERE id = ? AND status = 'published'").bind(params.postId).first<{ title: string | null; body: string; body_format: string | null; kind: string }>();
    if (!post) throw new Response("Not found", { status: 404 });
    title = post.title || (post.body_format === "html" ? plainText(post.body) : post.body).slice(0, 150);
    label = post.kind === "article" ? "ARTICLE" : "POST";
  }
  title = decodeEntities(title).replace(/\s+/g, " ").trim();
  const nbsp = "\u00a0\u00a0";
  const element = el("div", { width: 1200, height: 630, display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#111416", color: "#f4f4ef", padding: 64, fontFamily: "sans-serif" },
    el("p", { fontSize: 24, fontWeight: 800, letterSpacing: ".12em", color: "#8f9cf4", margin: 0 }, label),
    el("h1", { display: "flex", fontSize: title.length > 95 ? 54 : 68, lineHeight: 1.04, fontWeight: 800, letterSpacing: "-.035em", maxWidth: 1030, margin: 0 }, title),
    el("div", { display: "flex", alignItems: "center", justifyContent: "space-between", width: 1072 },
      el("p", { display: "flex", fontSize: 25, fontWeight: 700, margin: 0 }, `${author}${nbsp}`, el("span", { color: "#aeb3b5", fontWeight: 400 }, `@${handle}`)),
      el("p", { fontSize: 26, color: "#aeb3b5", margin: 0 }, `${new URL(env.SITE_URL).hostname}${nbsp} F•`),
    ),
  );
  const response = new ImageResponse(element, { width: 1200, height: 630 });
  response.headers.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  return response;
}
