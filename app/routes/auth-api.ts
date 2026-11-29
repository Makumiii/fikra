import { env } from "cloudflare:workers";

import type { Route } from "./+types/auth-api";
import { createBetterAuth } from "../lib/better-auth.server";

// Only the magic-link verification URL (the link inside sign-in emails) is reachable over
// HTTP. Every other Better Auth endpoint (sign-in requests, session listing, user updates)
// is closed: the app calls them in-process via `createBetterAuth(env).api` / `.handler`,
// behind its own rate limits and account checks, so they never need a public route.
const PUBLIC_GET_PATHS = new Set(["/api/auth/magic-link/verify"]);

function notFound() {
  return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
}

export async function loader({ request }: Route.LoaderArgs) {
  if (!PUBLIC_GET_PATHS.has(new URL(request.url).pathname)) return notFound();
  return createBetterAuth(env).handler(request);
}

export async function action() {
  return notFound();
}
