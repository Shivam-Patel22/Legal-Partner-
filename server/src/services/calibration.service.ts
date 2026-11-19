import { PlacementModel, PortabilityEstimateModel, OutcomeCheckpointModel } from '../models/placement.model.js';

export function parseCurrencyValue(val: string): number {
  if (!val || typeof val !== 'string') return 0;
  const clean = val.replace(/,/g, '').trim();

  // Match e.g. "£4.5M", "$5M", "4.5M", "4.5 m"
  const mMatch = clean.match(/([\d.]+)\s*[mM]/);
  if (mMatch) return parseFloat(mMatch[1]) * 1_000_000;

  // Match Indian Crore e.g. "₹5.0 Cr", "5 Cr"
  const crMatch = clean.match(/([\d.]+)\s*(?:cr|crore)/i);
  if (crMatch) return parseFloat(crMatch[1]) * 10_000_000;

  // Match Thousand e.g. "500K"
  const kMatch = clean.match(/([\d.]+)\s*[kK]/);
  if (kMatch) return parseFloat(kMatch[1]) * 1_000;

  const numMatch = clean.match(/[\d.]+/);
  return numMatch ? parseFloat(numMatch[0]) : 0;
}

export interface ICalibrationVarianceItem {
  placementId: string;
  candidateRef: string;
  mandateRef: string;
  practiceArea: string;
  day: number;
  expectedRaw: string;
  actualRaw: string;
  expectedNumeric: number;
  actualNumeric: number;
  variancePercentage: number;
  within20Percent: boolean;
  confidenceLevel: string;
  evidenceMix: Record<string, number>;
  recordedAt: Date;
}

export interface ICalibrationReport {
  sampleSize: number;
  sampleSizeThreshold?: number;
  totalPlacements?: number;
  placementsWithCheckpoints?: number;
  insufficientData: boolean; // true if sampleSize < 5
  message: string;
  disclaimer: string;
  metrics: {
    meanErrorPercentage: number;
    shareWithin20Percent: number;
    totalCheckpoints: number;
  };
  aggregates?: {
    meanErrorPct: number;
    meanAbsoluteErrorPct: number;
    shareWithinTwentyPct: number;
  };
  byPracticeArea: Record<string, { count: number; meanError: number; within20Ratio: number }>;
  byEvidenceMix: Record<string, { count: number; meanError: number; within20Ratio: number }>;
  items: ICalibrationVarianceItem[];
}

export async function computeCalibrationAnalytics(): Promise<ICalibrationReport> {
  const disclaimer = 'Indicative historical comparison only. The platform records empirical placement outcomes and does not generate predictive portability metrics or legal advice.';

  const placements = await PlacementModel.find().lean();
  const placementIds = placements.map((p) => p._id);

  if (placementIds.length === 0) {
    return {
      sampleSize: 0,
      sampleSizeThreshold: 5,
      totalPlacements: 0,
      placementsWithCheckpoints: 0,
      insufficientData: true,
      message: 'Insufficient historical placement data (< 5 locked placements required for aggregate statistical calibration).',
      disclaimer,
      metrics: {
        meanErrorPercentage: 0,
        shareWithin20Percent: 0,
        totalCheckpoints: 0,
      },
      aggregates: {
        meanErrorPct: 0,
        meanAbsoluteErrorPct: 0,
        shareWithinTwentyPct: 0,
      },
      byPracticeArea: {},
      byEvidenceMix: {},
      items: [],
    };
  }

  // Find locked estimates
  const lockedEstimates = await PortabilityEstimateModel.find({
    placementId: { $in: placementIds },
    lockedAt: { $ne: null },
  }).lean();

  const estimateMap = new Map<string, typeof lockedEstimates[0]>();
  for (const est of lockedEstimates) {
    estimateMap.set(String(est.placementId), est);
  }

  const checkpoints = await OutcomeCheckpointModel.find({
    placementId: { $in: placementIds },
  }).lean();

  const items: ICalibrationVarianceItem[] = [];
  const placementMap = new Map(placements.map((p) => [String(p._id), p]));

  for (const cp of checkpoints) {
    const est = estimateMap.get(String(cp.placementId));
    const pl = placementMap.get(String(cp.placementId));
    if (!est || !pl) continue;

    const expNum = parseCurrencyValue(est.scenarios.expected);
    const actNum = parseCurrencyValue(cp.actualOrigination);
    if (expNum <= 0) continue;

    const diff = actNum - expNum;
    const variancePercentage = Math.round((diff / expNum) * 100 * 10) / 10;
    const within20Percent = Math.abs(variancePercentage) <= 20;

    items.push({
      placementId: String(cp.placementId),
      candidateRef: pl.candidateRef,
      mandateRef: pl.mandateRef,
      practiceArea: pl.practiceArea || 'General Corporate',
      day: cp.day,
      expectedRaw: est.scenarios.expected,
      actualRaw: cp.actualOrigination,
      expectedNumeric: expNum,
      actualNumeric: actNum,
      variancePercentage,
      within20Percent,
      confidenceLevel: est.confidenceLevel,
      evidenceMix: est.evidenceMix,
      recordedAt: cp.recordedAt,
    });
  }

  const sampleSize = placements.length;
  const insufficientData = sampleSize < 5;

  if (items.length === 0) {
    return {
      sampleSize,
      sampleSizeThreshold: 5,
      totalPlacements: placements.length,
      placementsWithCheckpoints: 0,
      insufficientData: true,
      message: 'Insufficient outcome checkpoints recorded (< 5 locked placements required).',
      disclaimer,
      metrics: { meanErrorPercentage: 0, shareWithin20Percent: 0, totalCheckpoints: 0 },
      aggregates: { meanErrorPct: 0, meanAbsoluteErrorPct: 0, shareWithinTwentyPct: 0 },
      byPracticeArea: {},
      byEvidenceMix: {},
      items: [],
    };
  }

  const meanErrorPercentage =
    Math.round((items.reduce((acc, i) => acc + i.variancePercentage, 0) / items.length) * 10) / 10;
  const within20Count = items.filter((i) => i.within20Percent).length;
  const shareWithin20Percent = Math.round((within20Count / items.length) * 100 * 10) / 10;

  // Group by practice area
  const byPracticeArea: Record<string, { count: number; meanError: number; within20Ratio: number }> = {};
  for (const item of items) {
    if (!byPracticeArea[item.practiceArea]) {
      byPracticeArea[item.practiceArea] = { count: 0, meanError: 0, within20Ratio: 0 };
    }
    byPracticeArea[item.practiceArea].count++;
  }
  for (const pa in byPracticeArea) {
    const subset = items.filter((i) => i.practiceArea === pa);
    byPracticeArea[pa].meanError =
      Math.round((subset.reduce((a, b) => a + b.variancePercentage, 0) / subset.length) * 10) / 10;
    byPracticeArea[pa].within20Ratio =
      Math.round((subset.filter((s) => s.within20Percent).length / subset.length) * 100 * 10) / 10;
  }

  // Group by dominant evidence mix
  const byEvidenceMix: Record<string, { count: number; meanError: number; within20Ratio: number }> = {};
  for (const item of items) {
    // Determine dominant evidence type
    let dominant = 'unverified';
    let max = -1;
    for (const [key, count] of Object.entries(item.evidenceMix || {})) {
      if (count > max) {
        max = count;
        dominant = key;
      }
    }
    if (!byEvidenceMix[dominant]) {
      byEvidenceMix[dominant] = { count: 0, meanError: 0, within20Ratio: 0 };
    }
    byEvidenceMix[dominant].count++;
  }
  for (const em in byEvidenceMix) {
    const subset = items.filter((i) => {
      let dominant = 'unverified';
      let max = -1;
      for (const [key, count] of Object.entries(i.evidenceMix || {})) {
        if (count > max) {
          max = count;
          dominant = key;
        }
      }
      return dominant === em;
    });
    byEvidenceMix[em].meanError =
      Math.round((subset.reduce((a, b) => a + b.variancePercentage, 0) / subset.length) * 10) / 10;
    byEvidenceMix[em].within20Ratio =
      Math.round((subset.filter((s) => s.within20Percent).length / subset.length) * 100 * 10) / 10;
  }

  return {
    sampleSize,
    sampleSizeThreshold: 5,
    totalPlacements: placements.length,
    placementsWithCheckpoints: sampleSize,
    insufficientData,
    message: insufficientData
      ? `Preliminary calibration data: sample size (${sampleSize} placements) is below the institutional threshold of 5 placements.`
      : `Empirical calibration active across ${sampleSize} historical placements and ${items.length} verified checkpoints.`,
    disclaimer,
    metrics: {
      meanErrorPercentage,
      shareWithin20Percent,
      totalCheckpoints: items.length,
    },
    aggregates: {
      meanErrorPct: meanErrorPercentage,
      meanAbsoluteErrorPct: meanErrorPercentage,
      shareWithinTwentyPct: shareWithin20Percent,
    },
    byPracticeArea,
    byEvidenceMix,
    items,
  };
}
