import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// @nuxt/image v2 keys an unprefixed size as "1px", so "100vw" yields a 1px
// srcset candidate and phones download the desktop variant. Every entry in a
// NuxtImg `sizes` attribute must name a breakpoint (sm:, md:, lg: ...).
const vueFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return vueFiles(path);
    return path.endsWith(".vue") ? [path] : [];
  });

test("every NuxtImg sizes entry has a breakpoint prefix", () => {
  const offenders: string[] = [];
  for (const file of vueFiles("app")) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/<NuxtImg\b[^>]*?\ssizes="([^"]+)"/gs)) {
      const bare = match[1].split(/[\s,]+/).filter((entry) => entry && !entry.includes(":"));
      if (bare.length) offenders.push(`${file}: sizes="${match[1]}"`);
    }
  }
  assert.deepEqual(offenders, []);
});
