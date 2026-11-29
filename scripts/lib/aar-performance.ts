#!/usr/bin/env npx tsx
/**
 * aar-performance.ts — pure AAR performance-section checks. [library]
 *
 * New AARs must carry a stable `## Session performance` section and a
 * `Planning-phase intervention` line. The checker applies the rule from a
 * cutoff date so legacy AARs keep their existing shape.
 */

export function checkAarPerformance(text: string): string[] {
  const errors: string[] = [];
  if (!/^##[ \t]+(?:[0-9]+\.[ \t]+)?Session performance[ \t]*$/im.test(text)) {
    errors.push("missing '## Session performance' section");
  }
  if (!/planning-phase intervention/i.test(text)) {
    errors.push("missing 'Planning-phase intervention' line");
  }
  return errors;
}

export function aarDate(path: string): string | null {
  const match = path.match(/docs\/plans\/(\d{4}-\d{2}-\d{2})-/);
  return match ? match[1] : null;
}
