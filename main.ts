// Rapid BTC Call Sprint — make.fun entry (program/v1, Node 22+).
// Writes one committed Bitcoin call to /output/entry.txt (or
// $MAKEFUN_OUTPUT_DIR). Gate per the kit's RULES.txt: UTF-8 text,
// 1 to 160 characters, a single line, not only whitespace.
//
// The call, written 2026-12-05 after checking the live market: BTC
// crashed from ~$53,600 to a ~$42,000 low on Dec 4, then clawed back
// to ~$44,600. The read: the low was panic selling, the rebound is
// short-covering rather than fresh money, so the bounce runs to
// $48,000 by Monday and stalls at the old $50,000 floor, now
// resistance.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const CALL =
  "BTC bounces to $48,000 by Monday, then stalls: the $42,000 low was panic, this rebound is short-covering not fresh money, and the $50,000 floor now caps it.";

const GATE = { minChars: 1, maxChars: 160 } as const;
const DEFAULT_OUTPUT = "/output/entry.txt";

// Gate problems for `text`, empty when it passes. Characters are
// counted as code points, matching how the sealed scorer measures
// the file.
function gateProblems(text: string): string[] {
  const problems: string[] = [];
  const chars = [...text];
  if (chars.length < GATE.minChars) problems.push("entry is empty");
  if (chars.length > GATE.maxChars) {
    problems.push(`entry is ${chars.length} characters, over the ${GATE.maxChars} limit`);
  }
  if (text.trim().length === 0) problems.push("entry is only whitespace");
  if (text.includes("\n") || text.includes("\r")) {
    problems.push("entry must be a single line");
  }
  // A call needs a direction, a level and a timeframe to be judged.
  if (!/\$\d/.test(text)) problems.push("entry names no price level");
  if (!/bounces|falls|rises|drops|climbs|slides/i.test(text)) {
    problems.push("entry names no direction");
  }
  return problems;
}

function outputPath(): string {
  const dirOverride = process.env.MAKEFUN_OUTPUT_DIR;
  if (dirOverride) return resolve(join(dirOverride, "entry.txt"));
  const override = process.env.MAKEFUN_OUTPUT;
  if (!override) return DEFAULT_OUTPUT;
  return override.endsWith(".txt") ? resolve(override) : resolve(join(override, "entry.txt"));
}

function main(): void {
  const problems = gateProblems(CALL);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`gate failed: ${problem}`);
    process.exit(1);
  }
  const path = outputPath();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, CALL, "utf8");
  // Read it back and confirm the bytes on disk are the call, so a
  // silent encoding or newline change fails here, not at grading.
  // Compare bytes, not just the decoded string, so a UTF-8 encoding
  // difference (e.g. a normalised dash) is caught too.
  const onDisk = readFileSync(path);
  const expected = Buffer.from(CALL, "utf8");
  if (!onDisk.equals(expected)) {
    console.error("gate failed: written file does not match the entry");
    process.exit(1);
  }
  const roundTripped = gateProblems(onDisk.toString("utf8"));
  if (roundTripped.length > 0) {
    for (const problem of roundTripped) console.error(`gate failed: ${problem}`);
    process.exit(1);
  }
  console.log(`wrote ${path} (${[...CALL].length} chars)`);
}

main();
