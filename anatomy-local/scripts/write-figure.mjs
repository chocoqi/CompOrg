import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, lstatSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const output = fileURLToPath(new URL("../output/", import.meta.url));

export function writeFigure(name, html) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(name)) {
    throw new Error("Expected a lowercase HTML filename");
  }
  if (!html.includes("<head>")) throw new Error("Expected an HTML head");

  // HTML parsers normalize line endings before checking inline script hashes.
  html = html.replace(/\r\n?/g, "\n");
  const hashes = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)]
    .map(([, source]) => "'sha256-" + createHash("sha256").update(source).digest("base64") + "'");
  const policy = [
    "default-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "connect-src 'none'",
    "script-src " + (hashes.join(" ") || "'none'"),
    "style-src 'unsafe-inline'",
    "img-src data:",
  ].join("; ");
  const page = html.replace("<head>", () =>
    `<head><meta http-equiv="Content-Security-Policy" content="${policy}">`);

  mkdirSync(output, { recursive: true });
  const directory = lstatSync(output.replace(/[\\/]$/, ""));
  if (!directory.isDirectory() || directory.isSymbolicLink()) {
    throw new Error("The output path must be a workspace directory");
  }
  const temporary = join(output, `${randomUUID()}.tmp`);
  writeFileSync(temporary, page, { flag: "wx" });
  try {
    renameSync(temporary, join(output, name));
  } catch (error) {
    unlinkSync(temporary);
    throw error;
  }
}
