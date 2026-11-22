import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel, IUser } from '../src/models/user.model.js';
import { AccessRequestModel } from '../src/models/accessRequest.model.js';
import { AuditLogModel } from '../src/models/auditLog.model.js';
import { createSessionToken } from '../src/utils/token.js';
import { signupRateLimiter } from '../src/utils/rateLimiter.js';
import { purgeOldAccessRequests } from '../src/scripts/purgeAccessRequests.js';
import { seedDemoAccounts } from '../src/scripts/seedDemoAccounts.js';
import http from 'http';

describe('Signup, Access Requests & Demo Accounts Suite', () => {
  let server: http.Server;
  let port: number;

  let superAdminUser: IUser;
  let recruiterUser: IUser;

  let superAdminToken: string;
  let recruiterToken: string;

  beforeAll(async () => {
    await connectDB();

    // Clean test data
    await UserModel.deleteMany({ email: { $regex: /@signup-test\.local$/ } });
    await AccessRequestModel.deleteMany({ email: { $regex: /@signup-test\.local$/ } });

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    port = (server.address() as { port: number }).port;

    const timestamp = Date.now();

    superAdminUser = await UserModel.create({
      email: `superadmin-${timestamp}@signup-test.local`,
      passwordHash: 'test_hash_superadmin',
      role: 'SUPER_ADMIN',
      fullName: 'Chief Super Administrator',
      isActive: true,
      mfaEnabled: true,
    });
    superAdminToken = createSessionToken({
      id: superAdminUser._id.toString(),
      email: superAdminUser.email,
      role: superAdminUser.role,
      fullName: superAdminUser.fullName,
    });

    recruiterUser = await UserModel.create({
      email: `recruiter-${timestamp}@signup-test.local`,
      passwordHash: 'test_hash_recruiter',
      role: 'RECRUITER',
      fullName: 'Standard Recruiter',
      isActive: true,
    });
    recruiterToken = createSessionToken({
      id: recruiterUser._id.toString(),
      email: recruiterUser.email,
      role: recruiterUser.role,
      fullName: recruiterUser.fullName,
    });
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await UserModel.deleteMany({ email: { $regex: /@signup-test\.local$/ } });
    await AccessRequestModel.deleteMany({ email: { $regex: /@signup-test\.local$/ } });
  });

  /* -------------------------------------------------------------------------- */
  /*                        1. PUBLIC SIGNUP & VALIDATION                       */
  /* -------------------------------------------------------------------------- */
  describe('Public Signup Flow (POST /api/v1/auth/signup)', () => {
    const validPassword = 'SecurePassword2026!#';

    it('submits a valid access request and returns neutral 202', async () => {
      signupRateLimiter.reset();

      const res = await fetch(`http://localhost:${port}/api/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Alexander Hamilton',
          position: 'Senior Consultant',
          phone: '+44 20 7946 0912',
          email: 'alexander.hamilton@signup-test.local',
          password: validPassword,
        }),
      });

      expect(res.status).toBe(202);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.message).toContain('Request received');

      // Verify request in DB
      const record = await AccessRequestModel.findOne({ email: 'alexander.hamilton@signup-test.local' });
      expect(record).toBeDefined();
      expect(record?.fullName).toBe('Alexander Hamilton');
      expect(record?.position).toBe('Senior Consultant');
      expect(record?.requestedRole).toBe('SENIOR_CONSULTANT');
      expect(record?.status).toBe('PENDING');
      expect(record?.passwordHash).toBeDefined();
      expect(record?.passwordHash).not.toBe(validPassword); // Never store plain password

      // Verify audit log entry
      const audit = await AuditLogModel.findOne({
        action: 'ACCESS_REQUEST_SUBMITTED',
        resourceId: record?._id.toString(),
      });
      expect(audit).toBeDefined();
      expect(audit?.userId).toBe('anonymous');
    });

    it('rejects signup with weak or denylisted password', async () => {
      // Too short
      const resShort = await fetch(`http://localhost:${port}/api/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'John Doe',
          position: 'Recruiter',
          phone: '+1 555 123 4567',
          email: 'weak1@signup-test.local',
          password: 'Short1!',
        }),
      });
      expect(resShort.status).toBe(400);

      // Common denylisted password
      const resDeny = await fetch(`http://localhost:${port}/api/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'John Doe',
          position: 'Recruiter',
          phone: '+1 555 123 4567',
          email: 'weak2@signup-test.local',
          password: 'password123!',
        }),
      });
      expect(resDeny.status).toBe(400);
    });

    it('rejects signup with invalid position or illegal name', async () => {
      const resBadPos = await fetch(`http://localhost:${port}/api/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Valid Name',
          position: 'Super Administrator', // Disallowed position
          phone: '+1 555 123 4567',
          email: 'badpos@signup-test.local',
          password: validPassword,
        }),
      });
      expect(resBadPos.status).toBe(400);

      const resBadName = await fetch(`http://localhost:${port}/api/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'A', // Too short
          position: 'Recruiter',
          phone: '+1 555 123 4567',
          email: 'badname@signup-test.local',
          password: validPassword,
        }),
      });
      expect(resBadName.status).toBe(400);
    });

    it('silently ignores honeypot submissions and stores nothing', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Bot User',
          position: 'Recruiter',
          phone: '+1 555 123 4567',
          email: 'bot@signup-test.local',
          password: validPassword,
          website: 'http://spam.example.com', // Honeypot filled
        }),
      });

      expect(res.status).toBe(202);
      const record = await AccessRequestModel.findOne({ email: 'bot@signup-test.local' });
      expect(record).toBeNull(); // Nothing stored
    });

    it('prevents account enumeration on duplicate submissions (neutral 202)', async () => {
      // Submitting again with existing email returns 202 without creating duplicate
      const initialCount = await AccessRequestModel.countDocuments({ email: 'alexander.hamilton@signup-test.local' });
      expect(initialCount).toBe(1);

      const res = await fetch(`http://localhost:${port}/api/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Alexander Hamilton',
          position: 'Senior Consultant',
          phone: '+44 20 7946 0912',
          email: 'alexander.hamilton@signup-test.local',
          password: validPassword,
        }),
      });

      expect(res.status).toBe(202);
      const postCount = await AccessRequestModel.countDocuments({ email: 'alexander.hamilton@signup-test.local' });
      expect(postCount).toBe(1); // No duplicate created
    });

    it('enforces in-memory rate limiting and returns 429 when threshold exceeded', async () => {
      signupRateLimiter.reset();

      const testNames = [
        'Alpha Test User',
        'Beta Test User',
        'Gamma Test User',
        'Delta Test User',
        'Epsilon Test User',
      ];

      // Submit 5 requests for unique emails under same IP
      for (let i = 0; i < 5; i++) {
        const res = await fetch(`http://127.0.0.1:${port}/api/v1/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: testNames[i],
            position: 'Recruiter',
            phone: '+44 20 7946 0999',
            email: `ratelimit-${i}@signup-test.local`,
            password: validPassword,
          }),
        });
        expect(res.status).toBe(202);
      }

      // 6th request from same IP exceeds 5/hr threshold
      const resBlocked = await fetch(`http://127.0.0.1:${port}/api/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'User Exceeding Limit',
          position: 'Recruiter',
          phone: '+44 20 7946 0999',
          email: 'exceeded@signup-test.local',
          password: validPassword,
        }),
      });

      expect(resBlocked.status).toBe(429);
      const json = await resBlocked.json();
      expect(json.success).toBe(false);
      expect(json.error.code).toBe('RATE_LIMIT_EXCEEDED');

      signupRateLimiter.reset(); // Clear for subsequent tests
    });
  });

  /* -------------------------------------------------------------------------- */
  /*                  2. ADMIN ACCESS REQUEST MANAGEMENT ENDPOINTS             */
  /* -------------------------------------------------------------------------- */
  describe('Admin Access Requests Endpoints', () => {
    let pendingRequestId: string;
    const testPassword = 'CandidatePassword2026!#';

    beforeAll(async () => {
      signupRateLimiter.reset();
      const req = await AccessRequestModel.create({
        fullName: 'Eleanor Sterling',
        position: 'Firm Hiring Committee Member',
        requestedRole: 'FIRM_USER',
        phone: '+44 20 7946 0111',
        email: 'eleanor.sterling@signup-test.local',
        passwordHash: 'hashed_password_for_eleanor',
        status: 'PENDING',
        submittedAt: new Date(),
      });
      pendingRequestId = req._id.toString();
    });

    it('forbids non-admin users from accessing access requests', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/admin/access-requests`, {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      });
      expect(res.status).toBe(403);
    });

    it('allows admin to list requests with status filtering and counts', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/admin/access-requests?status=PENDING`, {
        headers: { Authorization: `Bearer ${superAdminToken}` },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data.requests)).toBe(true);
      expect(json.data.counts.pending).toBeGreaterThanOrEqual(1);

      // Verify passwordHash is never returned in response
      const found = json.data.requests.find((r: { email: string }) => r.email === 'eleanor.sterling@signup-test.local');
      expect(found).toBeDefined();
      expect(found.passwordHash).toBeUndefined();
    });

    it('retrieves single access request by ID without returning passwordHash', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/admin/access-requests/${pendingRequestId}`, {
        headers: { Authorization: `Bearer ${superAdminToken}` },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data._id).toBe(pendingRequestId);
      expect(json.data.passwordHash).toBeUndefined();
    });

    it('rejects an access request with a reason and records an audit log', async () => {
      const reqToReject = await AccessRequestModel.create({
        fullName: 'Marcus Vance',
        position: 'Candidate',
        requestedRole: 'CANDIDATE',
        phone: '+44 20 7946 0222',
        email: 'marcus.vance@signup-test.local',
        passwordHash: 'hashed_password_for_marcus',
        status: 'PENDING',
        submittedAt: new Date(),
      });

      const res = await fetch(`http://localhost:${port}/api/v1/admin/access-requests/${reqToReject._id}/reject`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${superAdminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reason: 'Application does not meet current partner lateral criteria.',
        }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);

      const updated = await AccessRequestModel.findById(reqToReject._id);
      expect(updated?.status).toBe('REJECTED');
      expect(updated?.rejectionReason).toContain('Application does not meet');
      expect(updated?.reviewedBy).toBe(superAdminUser.fullName);

      // Approving or rejecting again returns 409 Conflict
      const resAgain = await fetch(`http://localhost:${port}/api/v1/admin/access-requests/${reqToReject._id}/reject`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${superAdminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: 'Duplicate attempt reason.' }),
      });
      expect(resAgain.status).toBe(409);
    });

    it('approves an access request, provisions a real User, and creates audit entries', async () => {
      // Create request with known hash to test subsequent login
      const signupRes = await fetch(`http://localhost:${port}/api/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Approved Candidate',
          position: 'Candidate',
          phone: '+44 20 7946 0333',
          email: 'approved.candidate@signup-test.local',
          password: testPassword,
        }),
      });
      expect(signupRes.status).toBe(202);

      const accessReq = await AccessRequestModel.findOne({ email: 'approved.candidate@signup-test.local' });
      expect(accessReq).toBeDefined();

      const resApprove = await fetch(`http://localhost:${port}/api/v1/admin/access-requests/${accessReq?._id}/approve`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${superAdminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: 'CANDIDATE',
          candidateId: 'REF-7718',
          note: 'Verified candidate credentials via Law Society portal.',
        }),
      });

      expect(resApprove.status).toBe(200);
      const json = await resApprove.json();
      expect(json.success).toBe(true);
      expect(json.data.userId).toBeDefined();

      // Verify User is created in DB
      const user = await UserModel.findById(json.data.userId);
      expect(user).toBeDefined();
      expect(user?.email).toBe('approved.candidate@signup-test.local');
      expect(user?.role).toBe('CANDIDATE');
      expect(user?.isActive).toBe(true);
      expect(user?.candidateRef).toBe('REF-7718');
      expect(user?.approvedBy).toBe(superAdminUser.email);

      // Verify request is APPROVED
      const updatedReq = await AccessRequestModel.findById(accessReq?._id);
      expect(updatedReq?.status).toBe('APPROVED');
      expect(updatedReq?.createdUserId?.toString()).toBe(user?._id.toString());

      // Verify the newly approved user is immediately returned in Platform User Directory (/admin/users)
      const resUsers = await fetch(`http://localhost:${port}/api/v1/admin/users?role=CANDIDATE`, {
        headers: { Authorization: `Bearer ${superAdminToken}` },
      });
      expect(resUsers.status).toBe(200);
      const jsonUsers = await resUsers.json();
      expect(jsonUsers.success).toBe(true);
      const foundInDirectory = jsonUsers.data.users.find(
        (u: { email: string; role: string }) => u.email === 'approved.candidate@signup-test.local'
      );
      expect(foundInDirectory).toBeDefined();
      expect(foundInDirectory.role).toBe('CANDIDATE');
      expect(foundInDirectory.department).toBe('Candidate');

      // Attempting to approve again returns 409 Conflict
      const resAgain = await fetch(`http://localhost:${port}/api/v1/admin/access-requests/${accessReq?._id}/approve`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${superAdminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: 'CANDIDATE' }),
      });
      expect(resAgain.status).toBe(409);
    });
  });

  /* -------------------------------------------------------------------------- */
  /*                          3. AUTHENTICATION & LOGIN CHECKS                  */
  /* -------------------------------------------------------------------------- */
  describe('Login Integration & Approval Verification', () => {
    const candidatePassword = 'CandidatePassword2026!#';

    it('returns 403 ACCESS_REQUEST_PENDING only when password matches pending request', async () => {
      // Pending request exists for alexander.hamilton@signup-test.local with password 'SecurePassword2026!#'

      // 1. Wrong password returns generic 401 (no information leakage)
      const resWrong = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'alexander.hamilton@signup-test.local',
          password: 'IncorrectPassword123!',
        }),
      });
      expect(resWrong.status).toBe(401);
      const jsonWrong = await resWrong.json();
      expect(jsonWrong.error.code).toBe('INVALID_CREDENTIALS');

      // 2. Correct password returns 403 awaiting approval
      const resCorrect = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'alexander.hamilton@signup-test.local',
          password: 'SecurePassword2026!#',
        }),
      });
      expect(resCorrect.status).toBe(403);
      const jsonCorrect = await resCorrect.json();
      expect(jsonCorrect.error.code).toBe('ACCESS_REQUEST_PENDING');
      expect(jsonCorrect.error.message).toContain('awaiting administrator approval');
    });

    it('returns 403 ACCESS_REQUEST_REJECTED with reason when password matches rejected request', async () => {
      // Create rejected request
      const rejectedPassword = 'RejectedSecret2026!#';
      const { hashPassword } = await import('../src/utils/crypto.js');
      const passwordHash = await hashPassword(rejectedPassword);

      await AccessRequestModel.create({
        fullName: 'Rejected Applicant',
        position: 'Recruiter',
        requestedRole: 'RECRUITER',
        phone: '+44 20 7946 0444',
        email: 'rejected.applicant@signup-test.local',
        passwordHash,
        status: 'REJECTED',
        rejectionReason: 'Position not currently hiring for this jurisdiction.',
        submittedAt: new Date(),
      });

      // Wrong password -> 401
      const resWrong = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'rejected.applicant@signup-test.local',
          password: 'WrongPassword!',
        }),
      });
      expect(resWrong.status).toBe(401);

      // Correct password -> 403 with rejection reason
      const resCorrect = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'rejected.applicant@signup-test.local',
          password: rejectedPassword,
        }),
      });
      expect(resCorrect.status).toBe(403);
      const jsonCorrect = await resCorrect.json();
      expect(jsonCorrect.error.code).toBe('ACCESS_REQUEST_REJECTED');
      expect(jsonCorrect.error.message).toContain('Position not currently hiring');
    });

    it('allows newly approved user to sign in successfully and reach their role profile', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'approved.candidate@signup-test.local',
          password: candidatePassword,
        }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.user.email).toBe('approved.candidate@signup-test.local');
      expect(json.data.user.role).toBe('CANDIDATE');

      // Test session with /auth/me
      const token = json.data.token;
      const meRes = await fetch(`http://localhost:${port}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(meRes.status).toBe(200);
      const meJson = await meRes.json();
      expect(meJson.data.user.role).toBe('CANDIDATE');
    });
  });

  /* -------------------------------------------------------------------------- */
  /*                    4. DEMO ACCOUNTS & RETENTION SCRIPTS                   */
  /* -------------------------------------------------------------------------- */
  describe('Demo Accounts & Retention Scripts', () => {
    it('GET /api/v1/auth/demo-accounts returns configured accounts with env password', async () => {
      const res = await fetch(`http://localhost:${port}/api/v1/auth/demo-accounts`);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data)).toBe(true);
      expect(json.data.length).toBeGreaterThanOrEqual(8);

      const recruiterAccount = json.data.find((a: { role: string }) => a.role === 'RECRUITER');
      expect(recruiterAccount).toBeDefined();
      expect(recruiterAccount.email).toBe('recruiter@synthetic.legalpartner.local');
      expect(typeof recruiterAccount.password).toBe('string');
      expect(recruiterAccount.password.length).toBeGreaterThan(0);
    });

    it('seed:demo script executes idempotently', async () => {
      const { upsertedCount } = await seedDemoAccounts();
      expect(upsertedCount).toBeGreaterThanOrEqual(10);

      // Verify a seeded demo account exists in DB
      const seededRecruiter = await UserModel.findOne({ email: 'recruiter@synthetic.legalpartner.local' });
      expect(seededRecruiter).toBeDefined();
      expect(seededRecruiter?.isActive).toBe(true);
    });

    it('access-requests:purge script runs in dry-run by default and executes when requested', async () => {
      // Create an old rejected request (older than 90 days) using direct driver insert to preserve timestamp
      const ninetyFiveDaysAgo = new Date(Date.now() - 95 * 24 * 60 * 60 * 1000);
      const insertRes = await AccessRequestModel.collection.insertOne({
        fullName: 'Ancient Applicant',
        position: 'Consultant',
        requestedRole: 'CONSULTANT',
        phone: '+44 20 7946 0555',
        email: 'ancient@signup-test.local',
        passwordHash: 'hash',
        status: 'REJECTED',
        submittedAt: ninetyFiveDaysAgo,
        createdAt: ninetyFiveDaysAgo,
        updatedAt: ninetyFiveDaysAgo,
      });
      const oldReqId = insertRes.insertedId;

      // Dry run
      const dryResult = await purgeOldAccessRequests(false);
      expect(dryResult.matchedCount).toBeGreaterThanOrEqual(1);
      expect(dryResult.deletedCount).toBe(0);

      // Verify still exists
      const stillThere = await AccessRequestModel.findById(oldReqId);
      expect(stillThere).toBeDefined();

      // Execute purge
      const execResult = await purgeOldAccessRequests(true);
      expect(execResult.deletedCount).toBeGreaterThanOrEqual(1);

      // Verify deleted
      const purged = await AccessRequestModel.findById(oldReqId);
      expect(purged).toBeNull();
    });
  });
});
