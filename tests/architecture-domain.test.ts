import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function collectTsFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe("Architectural Layer Invariants (SPEC.md §2)", () => {
  it("keeps src/domain/ pure TypeScript with zero next/*, react, drizzle-orm, or node:* imports", () => {
    const domainDir = path.resolve(process.cwd(), "src/domain");
    const files = collectTsFiles(domainDir);
    expect(files.length).toBeGreaterThan(0);

    const forbiddenPattern =
      /from\s+["'](next(?:\/[^"']*)?|react(?:-dom)?|drizzle-orm(?:\/[^"']*)?|node:[^"']+)["']/;

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(
        forbiddenPattern.test(content),
        `Yasaklı bağımlılık bulundu: ${path.relative(process.cwd(), file)}`,
      ).toBe(false);
    }
  });

  it("enforces Thin Handler Rule: zero files in src/app/ import @/db or drizzle-orm directly", () => {
    const appDir = path.resolve(process.cwd(), "src/app");
    const files = collectTsFiles(appDir);
    expect(files.length).toBeGreaterThan(0);

    const forbiddenDbImport = /from\s+["'](@\/db(?:\/[^"']*)?|drizzle-orm(?:\/[^"']*)?)["']/;

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(
        forbiddenDbImport.test(content),
        `İnce Handler ihlali (doğrudan DB importu): ${path.relative(process.cwd(), file)}`,
      ).toBe(false);
    }
  });
});
