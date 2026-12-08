import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const RELATIVE_SPECIFIER_RE = /(?:import|export)\s+(?:type\s+)?[\s\S]*?from\s+['"](\.[^'"]+)['"]/g;
const BROWSER_ONLY_PATTERNS = [
  /\bwindow\b/,
  /\bdocument\b/,
  /import\.meta\.env/,
  /from\s+['"]react/,
  /\.css['"]/,
  /\.json['"](?!\s*with\s*\{\s*type:\s*['"]json['"]\s*\})/,
];

function collectServerFilesAndImports(rootDir: string): {
  visited: Set<string>;
  missingExtension: Array<{ file: string; specifier: string }>;
} {
  const apiDir = path.join(rootDir, 'api');
  const queue = readdirSync(apiDir)
    .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
    .map((name) => path.join(apiDir, name));

  const visited = new Set<string>();
  const missingExtension: Array<{ file: string; specifier: string }> = [];

  while (queue.length > 0) {
    const filePath = queue.shift();
    if (!filePath || visited.has(filePath)) continue;
    visited.add(filePath);

    const content = readFileSync(filePath, 'utf8');
    for (const match of content.matchAll(RELATIVE_SPECIFIER_RE)) {
      const specifier = match[1];
      if (!specifier) continue;
      if (!specifier.endsWith('.js')) {
        missingExtension.push({ file: path.relative(rootDir, filePath), specifier });
      }
      const tsPath = path.resolve(path.dirname(filePath), specifier.replace(/\.js$/, '.ts'));
      if (!visited.has(tsPath)) {
        queue.push(tsPath);
      }
    }
  }

  return { visited, missingExtension };
}

describe('Vercel ESM serverless import hygiene', () => {
  it('requires .js extension on all relative imports in api/ and transitive src/ dependencies', () => {
    const rootDir = process.cwd();
    const { missingExtension } = collectServerFilesAndImports(rootDir);
    expect(missingExtension).toEqual([]);
  });

  it('ensures shared src/ files imported by api/ contain no browser-only code', () => {
    const rootDir = process.cwd();
    const { visited } = collectServerFilesAndImports(rootDir);
    const sharedSrcFiles = Array.from(visited).filter((filePath) =>
      path.relative(rootDir, filePath).startsWith(`src${path.sep}`),
    );

    expect(sharedSrcFiles.length).toBeGreaterThan(0);
    for (const filePath of sharedSrcFiles) {
      const content = readFileSync(filePath, 'utf8');
      for (const pattern of BROWSER_ONLY_PATTERNS) {
        expect(
          pattern.test(content),
          `${path.relative(rootDir, filePath)} matched browser-only pattern ${pattern}`,
        ).toBe(false);
      }
    }
  });
});
