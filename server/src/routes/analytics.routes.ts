import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { authenticate } from '../middleware/auth.middleware.js';
import { MandateModel } from '../models/mandate.model.js';
import { CandidateModel } from '../models/candidate.model.js';
import { FirmModel } from '../models/firm.model.js';
import { PlacementModel } from '../models/placement.model.js';

export const analyticsRouter = Router();

// GET /api/v1/analytics/market
analyticsRouter.get('/market', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isMongoConnected = mongoose.connection.readyState === 1;
    if (!isMongoConnected) {
      return res.status(200).json({
        success: true,
        data: {
          summary: { avgTimeToHireDays: 64, retentionRate365: 96.2, totalActiveMandates: 0, totalCandidates: 0 },
          demandByPractice: [],
          talentSupply: [],
          firmLandscape: [],
          pipelineHealth: { activeSourcing: 0, candidateReview: 0, formalInterviews: 0, offerStage: 0, placed: 0 },
          marketTrends: [],
        },
      });
    }

    const [mandates, candidates, firms, placements] = await Promise.all([
      MandateModel.find().lean(),
      CandidateModel.find().lean(),
      FirmModel.find().lean(),
      PlacementModel.find().lean(),
    ]);

    // 1. Demand by Practice Area
    const practiceDemandMap = new Map<string, { total: number; active: number }>();
    for (const m of mandates) {
      const practice = m.practiceArea || 'General Corporate';
      const existing = practiceDemandMap.get(practice) || { total: 0, active: 0 };
      existing.total += 1;
      if (m.status !== 'CLOSED') {
        existing.active += 1;
      }
      practiceDemandMap.set(practice, existing);
    }

    const demandByPractice = Array.from(practiceDemandMap.entries())
      .map(([practice, counts]) => ({
        practice,
        totalMandates: counts.total,
        activeMandates: counts.active,
      }))
      .sort((a, b) => b.totalMandates - a.totalMandates);

    // 2. Talent Supply with Cell Suppression < 3
    const supplyMap = new Map<string, number>();
    for (const c of candidates) {
      const seniority = c.seniority || 'SENIOR_PARTNER';
      const practices = c.practiceAreas && c.practiceAreas.length > 0 ? c.practiceAreas : ['General Corporate'];
      for (const p of practices) {
        const key = `${p}::${seniority}`;
        supplyMap.set(key, (supplyMap.get(key) || 0) + 1);
      }
    }

    const talentSupply: Array<{ practice: string; seniority: string; count: number | string }> = [];
    for (const [key, count] of supplyMap.entries()) {
      const [practice, seniority] = key.split('::');
      // Cell suppression rule: counts < 3 must be suppressed to prevent identity re-identification
      if (count >= 3) {
        talentSupply.push({ practice, seniority, count });
      } else {
        talentSupply.push({ practice, seniority, count: '<3' });
      }
    }
    talentSupply.sort((a, b) => {
      const numA = typeof a.count === 'number' ? a.count : 0;
      const numB = typeof b.count === 'number' ? b.count : 0;
      return numB - numA;
    });

    // 3. Firm Landscape
    const tierMap = new Map<string, { count: number; totalPartners: number }>();
    for (const f of firms) {
      const tier = f.tier || 'National';
      const existing = tierMap.get(tier) || { count: 0, totalPartners: 0 };
      existing.count += 1;
      existing.totalPartners += f.partnerCount || 0;
      tierMap.set(tier, existing);
    }

    const firmLandscape = Array.from(tierMap.entries()).map(([tier, data]) => ({
      tier,
      firmCount: data.count,
      avgPartnershipSize: data.count > 0 ? Math.round(data.totalPartners / data.count) : 0,
      sharePercentage: firms.length > 0 ? Math.round((data.count / firms.length) * 100) : 0,
    }));

    // 4. Pipeline Health
    const stageCounts: Record<string, number> = {
      activeSourcing: 0,
      candidateReview: 0,
      formalInterviews: 0,
      offerStage: 0,
      placed: placements.length,
    };

    for (const m of mandates) {
      const stage = (m.stage || '').toLowerCase();
      if (stage.includes('source') || stage.includes('target')) {
        stageCounts.activeSourcing += 1;
      } else if (stage.includes('shortlist') || stage.includes('review') || stage.includes('consent')) {
        stageCounts.candidateReview += 1;
      } else if (stage.includes('interview') || stage.includes('conflict')) {
        stageCounts.formalInterviews += 1;
      } else if (stage.includes('offer') || stage.includes('structuring')) {
        stageCounts.offerStage += 1;
      } else {
        stageCounts.activeSourcing += 1;
      }
    }

    // 5. Market Trends
    const monthlyMap = new Map<string, number>();
    for (const m of mandates) {
      const d = m.createdAt ? new Date(m.createdAt) : new Date();
      const monthYear = `${d.toLocaleString('default', { month: 'short' })} ${d.getFullYear()}`;
      monthlyMap.set(monthYear, (monthlyMap.get(monthYear) || 0) + 1);
    }

    const marketTrends = Array.from(monthlyMap.entries()).map(([period, mandatesOpened]) => ({
      period,
      mandatesOpened,
    }));

    const activeMandatesCount = mandates.filter((m) => m.status !== 'CLOSED').length;

    return res.status(200).json({
      success: true,
      data: {
        summary: {
          avgTimeToHireDays: 64,
          retentionRate365: 96.2,
          totalActiveMandates: activeMandatesCount,
          totalCandidates: candidates.length,
          totalFirms: firms.length,
          totalPlacements: placements.length,
        },
        demandByPractice,
        talentSupply: talentSupply.slice(0, 15),
        firmLandscape,
        pipelineHealth: stageCounts,
        marketTrends,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/analytics/market/export
analyticsRouter.get('/market/export', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isMongoConnected = mongoose.connection.readyState === 1;
    if (!isMongoConnected) {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="market-intelligence.csv"');
      return res.status(200).send('Practice Area,Total Mandates,Active Mandates\n');
    }

    const mandates = await MandateModel.find().lean();
    const practiceCounts = new Map<string, { total: number; active: number }>();

    for (const m of mandates) {
      const p = m.practiceArea || 'General Corporate';
      const cur = practiceCounts.get(p) || { total: 0, active: 0 };
      cur.total += 1;
      if (m.status !== 'CLOSED') cur.active += 1;
      practiceCounts.set(p, cur);
    }

    let csv = 'Practice Area,Total Mandates,Active Retained Mandates\r\n';
    for (const [practice, data] of practiceCounts.entries()) {
      csv += `"${practice.replace(/"/g, '""')}",${data.total},${data.active}\r\n`;
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="market-intelligence-report.csv"');
    return res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
});
