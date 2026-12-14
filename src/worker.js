// Solana Tokenisation Desk: Cloudflare Worker entry.
// Routing lives in ./routes.js so the Vercel Function can serve the same paths.
// Static files in ./public are served by Workers Static Assets before this runs.
import { handleRequest } from "./routes.js";

export default {
  async fetch(request, env) {
    return handleRequest(request, env);
  },
};
