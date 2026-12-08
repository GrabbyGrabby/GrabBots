import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const VERSION = "v1.2.0";
const EXE_URL = `https://github.com/QwinkleTee/fastsh/releases/download/${VERSION}/fastsh-windows-x86_64.exe`;
const SHA_URL = `https://github.com/QwinkleTee/fastsh/releases/download/${VERSION}/SHA256SUMS.txt`;

function parseExpectedSha256(sumsText, filename) {
  for (const line of sumsText.split(/\r?\n/)) {
    const match = line.trim().match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/);
    if (match && match[2].trim() === filename) return match[1].toLowerCase();
  }
  throw new Error(`Checksum for ${filename} not found in SHA256SUMS.txt`);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const outDir = join(process.cwd(), ".tools");
  const outPath = join(outDir, "fastsh.exe");

  if (args.has("--check")) {
    console.log(JSON.stringify({ version: VERSION, binaryUrl: EXE_URL, installed: existsSync(outPath), targetPath: outPath }));
    return;
  }

  const sumsRes = await fetch(SHA_URL, { signal: AbortSignal.timeout(15_000) });
  if (!sumsRes.ok) throw new Error(`Failed to fetch SHA256SUMS.txt: HTTP ${sumsRes.status}`);
  const expectedSha = parseExpectedSha256(await sumsRes.text(), "fastsh-windows-x86_64.exe");

  const binRes = await fetch(EXE_URL, { signal: AbortSignal.timeout(60_000) });
  if (!binRes.ok) throw new Error(`Failed to download binary: HTTP ${binRes.status}`);
  const buf = Buffer.from(await binRes.arrayBuffer());
  const actualSha = createHash("sha256").update(buf).digest("hex");
  if (actualSha !== expectedSha) {
    throw new Error(`SHA256 mismatch for fastsh-windows-x86_64.exe: expected ${expectedSha}, got ${actualSha}`);
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, buf);
  console.log(`Verified & installed ${VERSION} to ${outPath} (sha256:${actualSha}).`);
  console.log("Run `.tools\\fastsh.exe install --dry-run` to preview MCP integration without altering existing configs.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
