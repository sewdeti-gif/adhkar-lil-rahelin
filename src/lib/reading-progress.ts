import { ADHKAR } from "../data/adhkar";

export const PROGRESS_KEY = "udhkuru-progress-v2";
export type ReadingProgress = { counts: number[]; step: number };

export function freshProgress(): ReadingProgress {
  return { counts: ADHKAR.map(() => 0), step: -1 };
}

export function restoreProgress(raw: string | null): ReadingProgress {
  if (!raw) return freshProgress();
  try {
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== "object" || !("counts" in saved) || !("step" in saved)) return freshProgress();
    if (!Array.isArray(saved.counts) || saved.counts.length !== ADHKAR.length || !Number.isInteger(saved.step)) return freshProgress();
    const counts = saved.counts.map((value: unknown, i: number) =>
      typeof value === "number" && Number.isInteger(value) ? Math.min(Math.max(0, value), ADHKAR[i]?.count ?? 0) : 0,
    );
    const firstIncomplete = counts.findIndex((count, i) => count < (ADHKAR[i]?.count ?? 0));
    const furthest = firstIncomplete === -1 ? ADHKAR.length : firstIncomplete;
    return { counts, step: Math.max(-1, Math.min(Number(saved.step), furthest)) };
  } catch {
    return freshProgress();
  }
}

export function countReading(progress: ReadingProgress): ReadingProgress {
  const current = ADHKAR[progress.step];
  if (!current?.text) return progress;
  const value = progress.counts[progress.step] ?? 0;
  if (value >= current.count) return progress;
  const next = value + 1;
  return {
    counts: progress.counts.map((count, i) => i === progress.step ? next : count),
    step: next === current.count ? progress.step + 1 : progress.step,
  };
}

export function nextReading(progress: ReadingProgress): ReadingProgress {
  if (progress.step === -1) return { ...progress, step: 0 };
  const current = ADHKAR[progress.step];
  if (!current || (progress.counts[progress.step] ?? 0) < current.count) return progress;
  return { ...progress, step: progress.step + 1 };
}