/// <reference no-default-lib="true" />
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
/// <reference lib="dom.asynciterable" />
/// <reference lib="deno.ns" />

// Load .env only in local development (Deno Deploy provides env vars via project settings)
if (Deno.env.get("DENO_DEPLOYMENT_ID") === undefined) {
  await import("jsr:@std/dotenv/load");
}

import { start } from "$fresh/server.ts";
import manifest from "./fresh.gen.ts";
import config from "./fresh.config.ts";

await start(manifest, config);
