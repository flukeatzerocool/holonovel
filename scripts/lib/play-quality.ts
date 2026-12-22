// play-quality.ts — pure comparison logic for the deterministic play-quality
// baseline gate. No I/O, no clock: the check script supplies the measured sheet,
// the committed baseline, and the artifact hash.

export const PLAY_QUALITY_METRICS = [
  "escape_completion",
  "unrecovered_defect_turns",
  "fingerprint_breaks",
  "room_drift",
  "anchor_ratio",
  "unique_answers",
  "player_driven_changes_per_10_turns",
  "bound_hazards",
] as const;

export type PlayQualityMetric = (typeof PLAY_QUALITY_METRICS)[number];

export type MetricDirection = "boolean" | "higher" | "lower" | "exact";

export interface MetricRule {
  direction: MetricDirection;
  tolerance?: number;
}

export const METRIC_RULES: Record<PlayQualityMetric, MetricRule> = {
  escape_completion: { direction: "boolean" },
  unrecovered_defect_turns: { direction: "lower", tolerance: 0 },
  fingerprint_breaks: { direction: "lower", tolerance: 0 },
  room_drift: { direction: "lower", tolerance: 0 },
  anchor_ratio: { direction: "higher", tolerance: 0.02 },
  unique_answers: { direction: "higher", tolerance: 0 },
  player_driven_changes_per_10_turns: { direction: "higher", tolerance: 0.1 },
  bound_hazards: { direction: "exact" },
};

export type MetricValue = number | boolean;

export interface PlayQualitySheet {
  artifact_sha256: string;
  examine_count: number;
  skipped_rooms: string[];
  metrics: Record<string, MetricValue>;
}

export interface BaselineMetric {
  value: MetricValue;
  direction: MetricDirection;
  tolerance?: number;
}

export interface PlayQualityBaseline {
  version: 1;
  artifact_sha256: string;
  reason: string;
  examine_count: number;
  skipped_rooms: string[];
  metrics: Record<string, BaselineMetric>;
}

export interface MetricEvaluation {
  metric: string;
  measured: MetricValue;
  baseline: MetricValue;
  direction: MetricDirection;
  tolerance: number | null;
  ok: boolean;
}

export interface MetricViolation {
  metric: string;
  measured: unknown;
  baseline: unknown;
  direction: MetricDirection;
  tolerance: number | null;
}

export interface Comparison {
  artifact_sha256: string;
  ok: boolean;
  violations: MetricViolation[];
  evaluations: MetricEvaluation[];
}

function toleranceOf(rule: MetricRule): number | null {
  return rule.direction === "higher" || rule.direction === "lower" ? (rule.tolerance ?? 0) : null;
}

function metricOk(measured: MetricValue, baseline: MetricValue, rule: MetricRule): boolean {
  if (rule.direction === "boolean") return measured === true && baseline === true;
  if (rule.direction === "exact") return measured === baseline;
  if (typeof measured !== "number" || typeof baseline !== "number") return false;
  const tolerance = rule.tolerance ?? 0;
  if (rule.direction === "lower") return measured <= baseline + tolerance;
  return measured >= baseline - tolerance;
}

export function buildBaseline(sheet: PlayQualitySheet, reason: string): PlayQualityBaseline {
  const metrics: Record<string, BaselineMetric> = {};
  for (const name of PLAY_QUALITY_METRICS) {
    const rule = METRIC_RULES[name];
    const value = sheet.metrics[name];
    const entry: BaselineMetric = { value: value as MetricValue, direction: rule.direction };
    if (rule.tolerance !== undefined) entry.tolerance = rule.tolerance;
    metrics[name] = entry;
  }
  return {
    version: 1,
    artifact_sha256: sheet.artifact_sha256,
    reason,
    examine_count: sheet.examine_count,
    skipped_rooms: [...sheet.skipped_rooms].sort(),
    metrics,
  };
}

export function compareSheet(
  sheet: PlayQualitySheet,
  baseline: PlayQualityBaseline,
  artifactSha256: string,
): Comparison {
  const violations: MetricViolation[] = [];
  const evaluations: MetricEvaluation[] = [];

  if (baseline.artifact_sha256 !== artifactSha256) {
    violations.push({
      metric: "artifact_sha256",
      measured: artifactSha256,
      baseline: baseline.artifact_sha256,
      direction: "exact",
      tolerance: null,
    });
  }

  if (sheet.examine_count !== baseline.examine_count) {
    violations.push({
      metric: "examine_count",
      measured: sheet.examine_count,
      baseline: baseline.examine_count,
      direction: "exact",
      tolerance: null,
    });
  }
  const measuredSkipped = [...sheet.skipped_rooms].sort();
  const baselineSkipped = Array.isArray(baseline.skipped_rooms) ? [...baseline.skipped_rooms].sort() : null;
  if (baselineSkipped === null || JSON.stringify(measuredSkipped) !== JSON.stringify(baselineSkipped)) {
    violations.push({
      metric: "skipped_rooms",
      measured: measuredSkipped,
      baseline: baselineSkipped,
      direction: "exact",
      tolerance: null,
    });
  }

  for (const name of PLAY_QUALITY_METRICS) {
    const rule = METRIC_RULES[name];
    const tolerance = toleranceOf(rule);
    const measured = sheet.metrics[name];
    const baselineValue = baseline.metrics?.[name]?.value;
    const ok =
      measured !== undefined &&
      baselineValue !== undefined &&
      metricOk(measured, baselineValue, rule);
    evaluations.push({
      metric: name,
      measured: measured as MetricValue,
      baseline: baselineValue as MetricValue,
      direction: rule.direction,
      tolerance,
      ok,
    });
    if (measured === undefined || baselineValue === undefined || !metricOk(measured, baselineValue, rule)) {
      violations.push({
        metric: name,
        measured: measured ?? null,
        baseline: baselineValue ?? null,
        direction: rule.direction,
        tolerance,
      });
    }
  }

  return {
    artifact_sha256: artifactSha256,
    ok: violations.length === 0,
    violations,
    evaluations,
  };
}

export function renderTextReport(comparison: Comparison): string {
  const lines: string[] = [];
  for (const evaluation of comparison.evaluations) {
    lines.push(
      `metric ${evaluation.metric}: measured=${String(evaluation.measured)} baseline=${String(evaluation.baseline)} ${evaluation.ok ? "ok" : "FAIL"}`,
    );
  }
  for (const violation of comparison.violations) {
    lines.push(
      `violation ${violation.metric}: measured=${String(violation.measured)} baseline=${String(violation.baseline)} (${violation.direction}, tolerance ${violation.tolerance === null ? "n/a" : String(violation.tolerance)})`,
    );
  }
  if (comparison.violations.length === 0) {
    lines.push("play-quality: PASS");
  } else {
    lines.push(`primary violation: ${comparison.violations[0]!.metric}`);
  }
  return `${lines.join("\n")}\n`;
}
