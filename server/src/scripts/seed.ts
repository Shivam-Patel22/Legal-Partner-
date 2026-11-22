import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { FirmModel } from '../models/firm.model.js';
import { UserModel } from '../models/user.model.js';
import { CandidateModel } from '../models/candidate.model.js';
import { CandidateIdentityModel } from '../models/candidateIdentity.model.js';
import { MandateModel } from '../models/mandate.model.js';
import { ConflictCheckModel } from '../models/conflictCheck.model.js';
import { ConsentRecordModel } from '../models/dpdp.model.js';
import { PlacementModel, OutcomeCheckpointModel } from '../models/placement.model.js';
import { ProfileAccessEventModel } from '../models/profileAccessEvent.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { encryptIdentity, hashPasswordSync } from '../utils/crypto.js';

export async function runSeed(): Promise<void> {
  try {
    logger.info('Connecting to MongoDB for seeding synthetic data...', {
      context: { uri: env.MONGODB_URI },
    });
    await mongoose.connect(env.MONGODB_URI);

    logger.info('Clearing existing synthetic collections...');
    await Promise.all([
      FirmModel.deleteMany({}),
      UserModel.deleteMany({}),
      CandidateModel.deleteMany({}),
      CandidateIdentityModel.deleteMany({}),
      MandateModel.deleteMany({}),
      AuditLogModel.deleteMany({}),
    ]);

    logger.info('Creating genesis cryptographic audit entry...');
    await AuditLogModel.createAuditEntry({
      userId: 'system_genesis',
      userEmail: 'system@legalpartner.local',
      userRole: 'SUPER_ADMIN',
      action: 'SYSTEM_INITIALIZATION',
      resource: 'AUDIT_LOG_CHAIN',
      details: { environment: 'synthetic_seed', version: '1.0.0' },
      status: 'SUCCESS',
    });

    // 1. Seed Law Firms
    logger.info('Seeding synthetic law firms...');
    const apexFirm = await FirmModel.create({
      name: 'Apex Legal Chambers (Synthetic Mock)',
      tier: 'TIER_1',
      headquarters: 'Mumbai',
      locations: ['Mumbai', 'Delhi NCR', 'Bengaluru'],
      practiceStrengths: ['Corporate M&A', 'Private Equity', 'Capital Markets'],
      partnerCompensationModel: 'MODIFIED_LOCKSTEP',
      cultureNotes: 'High-growth transactional focus with strong cross-border client portfolio.',
      isActive: true,
    });

    const indusFirm = await FirmModel.create({
      name: 'Indus Juris Associates (Synthetic Mock)',
      tier: 'TIER_2',
      headquarters: 'Delhi NCR',
      locations: ['Delhi NCR', 'Mumbai'],
      practiceStrengths: ['Banking & Finance', 'Dispute Resolution', 'Insolvency'],
      partnerCompensationModel: 'EAT_WHAT_YOU_KILL',
      cultureNotes: 'Specialized regulatory and restructuring dispute focus.',
      isActive: true,
    });

    // 2. Seed Users across all 7 Roles
    logger.info('Seeding synthetic users across all platform roles...');
    const demoPassword = env.DEMO_ACCOUNT_PASSWORD || 'LegalPartnerDev2026!';
    const defaultPasswordHash = hashPasswordSync(demoPassword);

    const recruiterUser = await UserModel.create({
      email: 'recruiter@synthetic.legalpartner.local',
      passwordHash: defaultPasswordHash,
      role: 'RECRUITER',
      fullName: 'Rahul Sharma (Synthetic Recruiter)',
      mfaEnabled: true,
      isActive: true,
    });

    await UserModel.create([
      {
        email: 'superadmin@synthetic.legalpartner.local',
        passwordHash: defaultPasswordHash,
        role: 'SUPER_ADMIN',
        fullName: 'Master Super Administrator (Root Governance)',
        mfaEnabled: true,
        isActive: true,
      },
      {
        email: 'admin@synthetic.legalpartner.local',
        passwordHash: defaultPasswordHash,
        role: 'PLATFORM_ADMIN',
        fullName: 'Admin User (Synthetic)',
        mfaEnabled: true,
        isActive: true,
      },
      {
        email: 'senior.consultant@synthetic.legalpartner.local',
        passwordHash: defaultPasswordHash,
        role: 'SENIOR_CONSULTANT',
        fullName: 'Alistair Finch (Senior Consultant)',
        mfaEnabled: true,
        isActive: true,
      },
      {
        email: 'consultant@synthetic.legalpartner.local',
        passwordHash: defaultPasswordHash,
        role: 'CONSULTANT',
        fullName: 'Devika Rao (Consultant)',
        mfaEnabled: true,
        isActive: true,
      },
      {
        email: 'candidate@synthetic.lawyer.local',
        passwordHash: defaultPasswordHash,
        role: 'CANDIDATE',
        fullName: 'Corporate Partner Candidate (Synthetic)',
        mfaEnabled: true,
        isActive: true,
      },
      {
        email: 'analyst@synthetic.legalpartner.local',
        passwordHash: defaultPasswordHash,
        role: 'RESEARCH_ANALYST',
        fullName: 'Ananya Roy (Synthetic Analyst)',
        mfaEnabled: true,
        isActive: true,
      },
      {
        email: 'account.manager@synthetic.legalpartner.local',
        passwordHash: defaultPasswordHash,
        role: 'ACCOUNT_MANAGER',
        fullName: 'Vikram Mehta (Synthetic AM)',
        mfaEnabled: true,
        isActive: true,
      },
      {
        email: 'managing.partner@synthetic.apexfirm.local',
        passwordHash: defaultPasswordHash,
        role: 'FIRM_USER',
        fullName: 'Suresh Singhania (Synthetic Partner)',
        firmId: apexFirm._id,
        mfaEnabled: true,
        isActive: true,
      },
      {
        email: 'compliance@synthetic.legalpartner.local',
        passwordHash: defaultPasswordHash,
        role: 'COMPLIANCE_OFFICER',
        fullName: 'Pooja Iyer (Synthetic Compliance)',
        mfaEnabled: true,
        isActive: true,
      },
    ]);

    // 3. Seed Candidates (Anonymised) and Identities (Encrypted)
    logger.info('Seeding anonymised candidates and encrypted identity records...');
    
    // Candidate 1: Corporate M&A Partner
    const cand1 = await CandidateModel.create({
      referenceId: 'LP-MUM-MA-001',
      seniority: 'EQUITY_PARTNER',
      pqeYears: 15,
      practiceAreas: ['Corporate M&A', 'Private Equity'],
      sectors: ['Financial Services', 'Technology', 'Healthcare'],
      primaryLocation: 'Mumbai',
      secondaryLocations: ['Delhi NCR'],
      currentFirmTier: 'TIER_1',
      statedMobility: 'SELECTIVELY_OPEN',
      anonymisedSummary:
        '15-year PQE Tier-1 Corporate/M&A Equity Partner leading cross-border PE acquisitions ($50M-$400M ticket size). Extensive experience advising sovereign wealth and buyout funds.',
      hasIdentityLinked: true,
      isActive: true,
    });

    const encIdentity1 = encryptIdentity({
      legalName: 'Synthetic Jane Doe',
      currentEmployer: 'Prestige Legal Partners (Mock)',
      personalEmail: 'candidate1@synthetic.example.local',
      phoneNumber: '+919876543210',
    });

    await CandidateIdentityModel.create({
      candidateId: cand1._id,
      encryptedData: encIdentity1.encryptedData,
      iv: encIdentity1.iv,
      authTag: encIdentity1.authTag,
    });

    await UserModel.updateOne(
      { email: 'candidate@synthetic.lawyer.local' },
      { candidateId: cand1._id.toString(), candidateRef: cand1.referenceId }
    );

    // Candidate 2: Banking & Finance Counsel
    const cand2 = await CandidateModel.create({
      referenceId: 'LP-DEL-BF-002',
      seniority: 'COUNSEL',
      pqeYears: 11,
      practiceAreas: ['Banking & Finance', 'Structured Finance'],
      sectors: ['Energy & Infrastructure', 'NBFCs'],
      primaryLocation: 'Delhi NCR',
      secondaryLocations: ['Mumbai'],
      currentFirmTier: 'TIER_1',
      statedMobility: 'ACTIVELY_EXPLORING',
      anonymisedSummary:
        '11-year PQE Banking Counsel specializing in project finance, syndicated debt facilities, and external commercial borrowings (ECB).',
      hasIdentityLinked: true,
      isActive: true,
    });

    const encIdentity2 = encryptIdentity({
      legalName: 'Synthetic John Smith',
      currentEmployer: 'Capital Law Chambers (Mock)',
      personalEmail: 'candidate2@synthetic.example.local',
      phoneNumber: '+919876543211',
    });

    await CandidateIdentityModel.create({
      candidateId: cand2._id,
      encryptedData: encIdentity2.encryptedData,
      iv: encIdentity2.iv,
      authTag: encIdentity2.authTag,
    });

    // 4. Seed Mandates
    logger.info('Seeding synthetic hiring mandates...');
    await MandateModel.create([
      {
        firmId: apexFirm._id,
        title: 'Lateral Partner — Corporate M&A / Private Equity',
        practiceArea: 'Corporate M&A',
        sectors: ['Technology', 'Financial Services'],
        targetSeniority: 'EQUITY_PARTNER',
        location: 'Mumbai',
        status: 'OPEN',
        minPqeYears: 12,
        assignedRecruiterId: recruiterUser._id,
        description:
          'Apex Legal is expanding its Mumbai transactional practice. Seeking an established partner with proven portability in sponsor-backed buyout transactions.',
      },
      {
        firmId: indusFirm._id,
        title: 'Partner / Counsel — Banking & Insolvency',
        practiceArea: 'Banking & Finance',
        sectors: ['Energy & Infrastructure', 'Manufacturing'],
        targetSeniority: 'SALARIED_PARTNER',
        location: 'Delhi NCR',
        status: 'SHORTLISTING',
        minPqeYears: 10,
        assignedRecruiterId: recruiterUser._id,
        description:
          'Seeking a senior practitioner to spearhead resolution processes, stressed asset financing, and corporate insolvency matters.',
      },
    ]);

    // 5. Link Candidate User to Candidate Profile
    await UserModel.updateOne(
      { email: 'candidate@synthetic.lawyer.local' },
      { $set: { candidateId: cand1._id } }
    );

    // 6. Seed Lateral Conflict Checks (for Compliance Officer & Audits)
    logger.info('Seeding synthetic conflict checks...');
    await ConflictCheckModel.deleteMany({});
    await ConflictCheckModel.create([
      {
        referenceCode: 'CC-2026-MUM-001',
        mandateId: 'MND-8492',
        candidateRef: cand1.referenceId,
        practiceArea: 'Corporate M&A',
        adverseParties: ['Global Telecom Holdings Ltd', 'Alpha Capital Partners'],
        screeningScope: 'FULL_LATERAL_CLEARANCE',
        status: 'CLEARED',
        loggedByName: 'Pooja Iyer (Synthetic Compliance)',
        loggedByRole: 'COMPLIANCE_OFFICER',
        ethicalWallRequired: false,
        auditHash: 'sha256-mock-hash-cleared-001',
      },
      {
        referenceCode: 'CC-2026-DEL-002',
        mandateId: 'MND-8104',
        candidateRef: cand2.referenceId,
        practiceArea: 'Banking & Finance',
        adverseParties: ['National Infrastructure Consortium', 'Stressed Assets Trust'],
        screeningScope: 'ETHICAL_WALL_SCREENING',
        status: 'ETHICAL_WALL_REQUIRED',
        notes: 'Ring-fenced confidentiality protocol required for ongoing NBFC debt restructuring.',
        loggedByName: 'Pooja Iyer (Synthetic Compliance)',
        loggedByRole: 'COMPLIANCE_OFFICER',
        ethicalWallRequired: true,
        auditHash: 'sha256-mock-hash-wall-002',
      },
    ]);

    // 7. Seed Consent Records (DPDP / GDPR)
    logger.info('Seeding DPDP consent records...');
    await ConsentRecordModel.deleteMany({});
    const retentionDate = new Date();
    retentionDate.setFullYear(retentionDate.getFullYear() + 2);

    await ConsentRecordModel.create({
      candidateId: cand1.referenceId,
      purpose: 'Lateral Placement & Representation Evaluation',
      unbundledConsentFlags: {
        lateralRepresentation: true,
        conflictReview: true,
        portabilityVerification: true,
      },
      status: 'ACTIVE',
      grantedAt: new Date(),
      retentionExpiryDate: retentionDate,
    });

    // 8. Seed Placements & Checkpoints (for Account Manager & Calibration)
    logger.info('Seeding historical placement records...');
    await PlacementModel.deleteMany({});
    await OutcomeCheckpointModel.deleteMany({});
    const seedPlacement = await PlacementModel.create({
      candidateRef: cand1.referenceId,
      mandateRef: 'MND-8492',
      firmId: apexFirm._id.toString(),
      practiceArea: 'Corporate M&A',
      placedAt: new Date('2025-06-01'),
      status: 'COMPLETED',
    });

    await OutcomeCheckpointModel.create([
      {
        placementId: seedPlacement._id,
        day: 30,
        actualOrigination: '£2.4M',
        clientsRetained: 4,
        teamMembersRetained: 2,
        notes: '30-day initial onboarding and key sponsor client transition on track.',
        recordedAt: new Date('2025-07-01'),
      },
      {
        placementId: seedPlacement._id,
        day: 90,
        actualOrigination: '£2.3M',
        clientsRetained: 5,
        teamMembersRetained: 2,
        notes: '90-day integration confirmed, first 2 private equity mandates originated.',
        recordedAt: new Date('2025-09-01'),
      },
    ]);

    // 9. Seed Profile Access Events (for Candidate Portal)
    logger.info('Seeding profile access events...');
    await ProfileAccessEventModel.deleteMany({});
    await ProfileAccessEventModel.create([
      {
        candidateId: cand1.referenceId,
        viewerFirmTier: 'TIER_1',
        viewerRole: 'FIRM_USER',
        practiceAreaViewed: 'Corporate M&A',
        context: 'Anonymised Committee Review',
      },
      {
        candidateId: cand1.referenceId,
        viewerFirmTier: 'MAGIC_CIRCLE',
        viewerRole: 'FIRM_USER',
        practiceAreaViewed: 'Private Equity',
        context: 'Cross-Border Lateral Search',
      },
    ]);

    logger.info('Synthetic data seeding completed successfully!');
  } catch (error) {
    logger.error('Error during synthetic seeding', { err: error });
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected.');
  }
}

// Execute directly if run as CLI script
const isDirectCliRun =
  process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js');
if (isDirectCliRun) {
  runSeed();
}
