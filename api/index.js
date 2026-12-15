// Vercel Function (Node.js). vercel.json rewrites every dynamic route here.
// Static files under public/ are served by Vercel and do not reach this file.
// COINGECKO_PRO_API_KEY, COINGECKO_API_KEY and SOLANA_RPC_URL are optional, same as on the Worker.
import { handleRequest } from "../src/routes.js";

export const config = {
  maxDuration: 60,
};

// Rewrites send /api?path=/note (and the other routes). Some runtimes keep the
// visitor's pathname instead; that pathname is used when it is not this function.
export function requestForHandler(request) {
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  if (pathname !== "/api") return request;
  const path = url.searchParams.get("path");
  if (!isRoutePath(path)) return request;
  const next = new URL(url.origin);
  next.pathname = path;
  for (const [key, value] of url.searchParams) {
    if (key !== "path") next.searchParams.append(key, value);
  }
  return new Request(next, request);
}

function isRoutePath(path) {
  return typeof path === "string" && path.startsWith("/") && !path.startsWith("//") && !path.includes("\\") && !path.includes("?") && !path.includes("#");
}

function serverEnv() {
  return {
    COINGECKO_API_KEY: process.env.COINGECKO_API_KEY,
    COINGECKO_PRO_API_KEY: process.env.COINGECKO_PRO_API_KEY,
    SOLANA_RPC_URL: process.env.SOLANA_RPC_URL,
  };
}

export function dispatch(request) {
  return handleRequest(requestForHandler(request), serverEnv());
}

export default {
  fetch(request) {
    return dispatch(request);
  },
};
