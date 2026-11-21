import { FirmModel } from '../../models/firm.model.js';
import { CandidateModel } from '../../models/candidate.model.js';
import { RoleDashboardResponse } from './types.js';

export interface ResearchAnalystSections {
  marketMap: Array<{
    practice: string;
    tier: string;
    firmCount: number;
  }>;
  dataQualityQueue: Array<{
    candidateRef: string;
    missingFields: string[];
    seniority: string;
    practiceAreas: string[];
  }>;
  recentlyUpdatedFirms: Array<{
    id: string;
    name: string;
    tier: string;
    headquarters: string;
    updatedAt: string;
    practicesCount: number;
  }>;
  anonymisedCandidatePool: Array<{
    practice: string;
    seniority: string;
    count: number;
  }>;
}

export async function buildResearchAnalystDashboard(
  user: { id: string; fullName: string; email: string; role: string; firmId?: string }
): Promise<RoleDashboardResponse<ResearchAnalystSections>> {
  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalFirms,
    staleFirmsCount,
    totalCandidates,
    newCandidatesThisMonth,
    rawPractices,
    candidatePoolAgg,
    recentFirms,
    candidatesForQualityCheck,
  ] = await Promise.all([
    FirmModel.countDocuments(),
    FirmModel.countDocuments({ updatedAt: { $lt: ninetyDaysAgo } }),
    CandidateModel.countDocuments(),
    CandidateModel.countDocuments({ createdAt: { $gte: startOfMonth } }),
    CandidateModel.distinct('practiceAreas'),
    CandidateModel.aggregate([
      { $unwind: '$practiceAreas' },
      { $group: { _id: { practice: '$practiceAreas', seniority: '$seniority' }, count: { $sum: 1 } } },
      { $match: { count: { $gte: 3 } } }, // Cell suppression: small cells < 3 are suppressed for privacy
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    FirmModel.find().sort({ updatedAt: -1 }).limit(5).lean(),
    CandidateModel.find({
      $or: [
        { anonymisedSummary: { $exists: false } },
        { 'sectors.0': { $exists: false } },
        { 'practiceAreas.0': { $exists: false } },
        { aiReadiness: { $exists: false } },
      ],
    })
      .limit(6)
      .lean(),
  ]);

  // Aggregate market map by practice and firm tier
  const marketMapRaw = await FirmModel.aggregate([
    { $unwind: '$practiceStrengths' },
    { $group: { _id: { practice: '$practiceStrengths', tier: '$tier' }, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 8 },
  ]);

  const marketMap = marketMapRaw.map((m: { _id: { practice: string; tier: string }; count: number }) => ({
    practice: m._id.practice,
    tier: m._id.tier,
    firmCount: m.count,
  }));

  const dataQualityQueue = candidatesForQualityCheck.map((c) => {
    const missing: string[] = [];
    if (!c.anonymisedSummary || c.anonymisedSummary.length < 20) missing.push('Summary Incomplete');
    if (!c.sectors || c.sectors.length === 0) missing.push('Sectors Missing');
    if (!c.practiceAreas || c.practiceAreas.length === 0) missing.push('Practices Missing');
    if (!c.aiReadiness) missing.push('AI-Readiness Assessment');
    return {
      candidateRef: c.referenceId,
      missingFields: missing.length > 0 ? missing : ['Evidence Verification'],
      seniority: c.seniority,
      practiceAreas: c.practiceAreas || [],
    };
  });

  const recentlyUpdatedFirms = recentFirms.map((f) => ({
    id: f._id.toString(),
    name: f.name,
    tier: f.tier,
    headquarters: f.headquarters,
    updatedAt: f.updatedAt ? new Date(f.updatedAt).toISOString() : new Date().toISOString(),
    practicesCount: f.practiceStrengths?.length || 0,
  }));

  const anonymisedCandidatePool = candidatePoolAgg.map(
    (item: { _id: { practice: string; seniority: string }; count: number }) => ({
      practice: item._id.practice,
      seniority: item._id.seniority,
      count: item.count,
    })
  );

  const kpis = [
    {
      key: 'firmsProfiled',
      label: 'Firms Profiled',
      value: totalFirms,
      helper: 'Law firm institutional entities',
      tone: 'neutral' as const,
      link: '/workspace?view=firms',
    },
    {
      key: 'staleProfiles',
      label: 'Stale Firm Profiles',
      value: staleFirmsCount,
      helper: staleFirmsCount > 0 ? 'Not refreshed in 90 days' : 'All profiles current',
      tone: staleFirmsCount > 0 ? ('warning' as const) : ('success' as const),
    },
    {
      key: 'dataQualityAction',
      label: 'Quality Flags',
      value: dataQualityQueue.length,
      helper: dataQualityQueue.length > 0 ? 'Pending evidence enrichment' : '100% verified schema',
      tone: dataQualityQueue.length > 0 ? ('warning' as const) : ('success' as const),
    },
    {
      key: 'practicesCovered',
      label: 'Practices Covered',
      value: rawPractices.length,
      helper: 'Active legal taxonomy sectors',
      tone: 'neutral' as const,
    },
    {
      key: 'newThisMonth',
      label: 'New Candidates (Mo)',
      value: newCandidatesThisMonth,
      helper: `${totalCandidates} total talent pool mapped`,
      tone: 'accent' as const,
      link: '/workspace?view=candidates',
    },
  ];

  return {
    role: 'RESEARCH_ANALYST',
    homeType: 'research_analyst',
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: 'RESEARCH_ANALYST',
      firmName: 'Apex Legal Advisory',
      department: 'Market Intelligence & Practice Taxonomy',
    },
    kpis,
    sections: {
      marketMap,
      dataQualityQueue,
      recentlyUpdatedFirms,
      anonymisedCandidatePool,
    },
    generatedAt: new Date().toISOString(),
  };
}
