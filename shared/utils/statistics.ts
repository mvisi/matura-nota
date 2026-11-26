import type { PointBucket } from "../types/types";

export function sum(nums: number[]): number {
  return nums.reduce((acc, curr) => acc + curr, 0);
}

export function getAverage(nums: number[]): number {
  if (nums.length === 0) return 0;
  return sum(nums) / nums.length;
}

export function median(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const midpoint = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[midpoint - 1] + sorted[midpoint]) / 2;
  }

  return sorted[midpoint];
}

export function formatNumber(value: number, digits = 1): string {
  return new Intl.NumberFormat("sq-AL", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

export function createPointDistribution(
  points: number[],
  length: number,
): number[] {
  const arr = Array(length).fill(0);
  points.forEach((p) => (arr[p] = arr[p] + 1));

  return arr;
}

export function fillBuckets(
  pointDistribution: number[],
  buckets: PointBucket[],
): PointBucket[] {
  return buckets.map((bucket) => {
    let count = 0;

    for (let i = bucket.from; i <= bucket.to; i++) {
      count += pointDistribution[i] ?? 0;
    }

    return {
      ...bucket,
      count,
    };
  });
}

export function getPassRateFromDistribution(
  distribution: number[],
  threshold = 15,
): number {
  const total = sum(distribution);
  if (total === 0) return 0;

  let passing = 0;
  for (let i = threshold; i < distribution.length; i++) {
    passing += distribution[i] ?? 0;
  }
  return passing / total;
}

export function standardDeviation(values: number[]): number {
  if (values.length < 2) {
    throw new Error("At least 2 values are required");
  }

  const mean = getAverage(values);

  const variance =
    values.reduce((sum, value) => {
      const diff = value - mean;
      return sum + diff * diff;
    }, 0) /
    (values.length - 1);

  return Math.sqrt(variance);
}

export function getRank(points: number, dist?: number[]) {
  if (!dist || points < 0) return 0;

  let more = 0;

  for (let i = points + 1; i < dist.length; i++) {
    more += dist[i];
  }

  return more + 1;
}

export function getPercentile(points: number, dist?: number[]) {
  if (!dist || points < 0) return 0;

  let total = 0;
  let count = 0;

  for (let i = 0; i < dist.length; i++) {
    total += dist[i];
    if (i <= points) count += dist[i];
  }

  return total === 0 ? 0 : count / total;
}

export function minMax<T>(
  arr: T[],
  selector: (item: T) => number,
): { min: T | undefined; max: T | undefined } {
  if (arr.length === 0) {
    return { min: undefined, max: undefined };
  }

  let minItem = arr[0];
  let maxItem = arr[0];
  let minValue = selector(minItem);
  let maxValue = selector(maxItem);

  for (let i = 1; i < arr.length; i++) {
    const value = selector(arr[i]);

    if (value < minValue) {
      minValue = value;
      minItem = arr[i];
    }

    if (value > maxValue) {
      maxValue = value;
      maxItem = arr[i];
    }
  }

  return { min: minItem, max: maxItem };
}

/**
 * Smallest score whose cumulative share reaches `q` (0–1).
 * `dist[i]` is the number of candidates that scored exactly `i`.
 */
export function quantileFromDistribution(dist: number[], q: number): number {
  const total = sum(dist);
  if (total === 0) return 0;

  const target = q * total;
  let cumulative = 0;
  for (let i = 0; i < dist.length; i++) {
    cumulative += dist[i];
    if (cumulative >= target && cumulative > 0) return i;
  }
  return dist.length - 1;
}

/** Median from a distribution, averaging the two middle scores on even totals. */
export function medianFromDistribution(dist: number[]): number {
  const total = sum(dist);
  if (total === 0) return 0;

  const lower = valueAtPosition(dist, Math.floor((total - 1) / 2));
  const upper = valueAtPosition(dist, Math.floor(total / 2));
  return (lower + upper) / 2;
}

function valueAtPosition(dist: number[], position: number): number {
  let cumulative = 0;
  for (let i = 0; i < dist.length; i++) {
    cumulative += dist[i];
    if (cumulative > position) return i;
  }
  return dist.length - 1;
}

export type DistributionSummary = {
  count: number;
  mean: number;
  median: number;
  std: number;
  min: number;
  max: number;
  p10: number;
  p25: number;
  p75: number;
  p90: number;
  passRate: number;
  perfectRate: number;
};

export function summarizeDistribution(
  dist: number[],
  passingScore = 15,
): DistributionSummary {
  const count = sum(dist);
  if (count === 0) {
    return {
      count: 0, mean: 0, median: 0, std: 0, min: 0, max: 0,
      p10: 0, p25: 0, p75: 0, p90: 0, passRate: 0, perfectRate: 0,
    };
  }

  let weighted = 0;
  for (let i = 0; i < dist.length; i++) weighted += i * dist[i];
  const mean = weighted / count;

  let squares = 0;
  for (let i = 0; i < dist.length; i++) squares += dist[i] * (i - mean) ** 2;
  const std = count > 1 ? Math.sqrt(squares / (count - 1)) : 0;

  const min = dist.findIndex((c) => c > 0);
  let max = dist.length - 1;
  while (max > 0 && dist[max] === 0) max--;

  return {
    count,
    mean,
    median: medianFromDistribution(dist),
    std,
    min,
    max,
    p10: quantileFromDistribution(dist, 0.1),
    p25: quantileFromDistribution(dist, 0.25),
    p75: quantileFromDistribution(dist, 0.75),
    p90: quantileFromDistribution(dist, 0.9),
    passRate: getPassRateFromDistribution(dist, passingScore),
    perfectRate: (dist[dist.length - 1] ?? 0) / count,
  };
}

export type Standing = {
  /** 1 + number of candidates with strictly more points. */
  rank: number;
  /** Share with the same or more points — "top X%". */
  topShare: number;
  /** Share with strictly fewer points. */
  betterThan: number;
  total: number;
};

export function standingInDistribution(points: number, dist: number[]): Standing {
  const total = sum(dist);
  if (total === 0 || points < 0) {
    return { rank: 0, topShare: 0, betterThan: 0, total };
  }

  let above = 0;
  let below = 0;
  for (let i = 0; i < dist.length; i++) {
    if (i > points) above += dist[i];
    else if (i < points) below += dist[i];
  }

  return {
    rank: above + 1,
    topShare: (total - below) / total,
    betterThan: below / total,
    total,
  };
}

/** Converts counts to shares of their total (0–1). */
export function toShares(dist: number[]): number[] {
  const total = sum(dist);
  return total === 0 ? dist.map(() => 0) : dist.map((c) => c / total);
}

/** Cumulative share at or below each index (0–1). */
export function cumulativeShares(dist: number[]): number[] {
  const total = sum(dist);
  let running = 0;
  return dist.map((c) => {
    running += c;
    return total === 0 ? 0 : running / total;
  });
}
