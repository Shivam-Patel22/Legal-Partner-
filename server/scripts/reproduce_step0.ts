import mongoose from 'mongoose';
import { AccessRequestModel } from '../src/models/accessRequest.model.js';
import { UserModel } from '../src/models/user.model.js';

const API_BASE = 'http://localhost:5000/api/v1';
const DB_URI = 'mongodb://localhost:27017/legal_partner';

async function main() {
  console.log('=== STEP 0: END-TO-END REPRODUCTION TEST ===\n');

  await mongoose.connect(DB_URI);
  console.log('[DB] Connected to MongoDB at', DB_URI);

  const timestamp = Date.now();
  const testPassword = 'Password2026!#$';

  // Emails for tests
  const emailApproved = `approved.test.${timestamp}@step0.legalpartner.local`;
  const emailApproved2 = `approved2.test.${timestamp}@step0.legalpartner.local`;
  const emailPending = `pending.test.${timestamp}@step0.legalpartner.local`;
  const emailRejected = `rejected.test.${timestamp}@step0.legalpartner.local`;

  // -------------------------------------------------------------
  // a) Sign up a new user (fresh email) & check MongoDB AccessRequest
  // -------------------------------------------------------------
  console.log('\n--- Step a: Sign up new user (Approved User 1) ---');
  const signupRes = await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Alice Approved',
      position: 'Recruiter',
      phone: '+44 7700 900077',
      email: emailApproved,
      password: testPassword,
    }),
  });
  const signupJson = await signupRes.json();
  console.log(`POST /auth/signup -> Status: ${signupRes.status}`, signupJson);

  const reqDocApproved = await AccessRequestModel.findOne({ email: emailApproved }).lean();
  console.log('[DB] AccessRequest document exists:', !!reqDocApproved);
  if (reqDocApproved) {
    console.log(`[DB] Document ID: ${reqDocApproved._id}, Status: ${reqDocApproved.status}, RequestedRole: ${reqDocApproved.requestedRole}, HasPasswordHash: ${!!reqDocApproved.passwordHash}`);
  }

  // Also signup second user for role test, third for pending, fourth for rejected
  console.log('\n--- Signing up other users for subsequent steps ---');
  await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Bob Approved2',
      position: 'Research Analyst',
      phone: '+44 7700 900078',
      email: emailApproved2,
      password: testPassword,
    }),
  });
  await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Charlie Pending',
      position: 'Consultant',
      phone: '+44 7700 900079',
      email: emailPending,
      password: testPassword,
    }),
  });
  await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Diana Rejected',
      position: 'Account Manager',
      phone: '+44 7700 900080',
      email: emailRejected,
      password: testPassword,
    }),
  });

  const reqDocApproved2 = await AccessRequestModel.findOne({ email: emailApproved2 }).lean();
  const reqDocPending = await AccessRequestModel.findOne({ email: emailPending }).lean();
  const reqDocRejected = await AccessRequestModel.findOne({ email: emailRejected }).lean();
  console.log('[DB] Seeded requests:', {
    approved1: reqDocApproved?._id?.toString(),
    approved2: reqDocApproved2?._id?.toString(),
    pending: reqDocPending?._id?.toString(),
    rejected: reqDocRejected?._id?.toString(),
  });

  // -------------------------------------------------------------
  // b) Sign in as Admin & GET /admin/access-requests
  // -------------------------------------------------------------
  console.log('\n--- Step b: Sign in as Admin & list access requests ---');
  const adminLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'superadmin@synthetic.legalpartner.local',
      password: 'LegalPartnerDev2026!',
    }),
  });
  const adminLoginJson = await adminLoginRes.json();
  console.log(`POST /auth/login (Admin) -> Status: ${adminLoginRes.status}`, {
    success: adminLoginJson.success,
    role: adminLoginJson.data?.user?.role,
    hasToken: !!adminLoginJson.data?.token,
  });

  const adminToken = adminLoginJson.data?.token;

  // GET /admin/access-requests?status=PENDING&limit=1 (Count badge endpoint)
  const badgeRes = await fetch(`${API_BASE}/admin/access-requests?status=PENDING&limit=1`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const badgeJson = await badgeRes.json();
  console.log(`GET /admin/access-requests?status=PENDING&limit=1 -> Status: ${badgeRes.status}`, {
    counts: badgeJson.data?.counts,
  });

  // GET /admin/access-requests?status=PENDING (List endpoint)
  const listRes = await fetch(`${API_BASE}/admin/access-requests?status=PENDING`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const listJson = await listRes.json();
  console.log(`GET /admin/access-requests?status=PENDING -> Status: ${listRes.status}`, {
    totalRequests: listJson.data?.requests?.length,
    counts: listJson.data?.counts,
  });

  // -------------------------------------------------------------
  // c) Open a request, approve it (and test again with different role)
  // -------------------------------------------------------------
  console.log('\n--- Step c: Approve request 1 (RECRUITER) ---');
  const approveRes1 = await fetch(`${API_BASE}/admin/access-requests/${reqDocApproved!._id}/approve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      role: 'RECRUITER',
      note: 'Verified credentials via regulatory roll.',
    }),
  });
  const approveJson1 = await approveRes1.json();
  console.log(`POST /admin/access-requests/${reqDocApproved!._id}/approve -> Status: ${approveRes1.status}`, approveJson1);

  // Check user in DB
  const user1 = await UserModel.findOne({ email: emailApproved }).lean();
  console.log('[DB] User 1 created:', {
    exists: !!user1,
    role: user1?.role,
    isActive: user1?.isActive,
    isSuspended: user1?.isSuspended,
    passwordHashMatchesAccessRequest: !!user1 && user1.passwordHash === reqDocApproved!.passwordHash,
  });

  console.log('\n--- Step c (part 2): Approve request 2 (RESEARCH_ANALYST) ---');
  const approveRes2 = await fetch(`${API_BASE}/admin/access-requests/${reqDocApproved2!._id}/approve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      role: 'RESEARCH_ANALYST',
      note: 'Approved for market research team.',
    }),
  });
  const approveJson2 = await approveRes2.json();
  console.log(`POST /admin/access-requests/${reqDocApproved2!._id}/approve -> Status: ${approveRes2.status}`, approveJson2);

  const user2 = await UserModel.findOne({ email: emailApproved2 }).lean();
  console.log('[DB] User 2 created:', {
    exists: !!user2,
    role: user2?.role,
    isActive: user2?.isActive,
    isSuspended: user2?.isSuspended,
    passwordHashMatchesAccessRequest: !!user2 && user2.passwordHash === reqDocApproved2!.passwordHash,
  });

  // -------------------------------------------------------------
  // d) Reject a second request with a reason
  // -------------------------------------------------------------
  console.log('\n--- Step d: Reject request (Diana Rejected) ---');
  const rejectRes = await fetch(`${API_BASE}/admin/access-requests/${reqDocRejected!._id}/reject`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      reason: 'Applicant does not meet jurisdictional compliance criteria for SRA lateral desks.',
    }),
  });
  const rejectJson = await rejectRes.json();
  console.log(`POST /admin/access-requests/${reqDocRejected!._id}/reject -> Status: ${rejectRes.status}`, rejectJson);

  const updatedReqRejected = await AccessRequestModel.findById(reqDocRejected!._id).lean();
  console.log('[DB] Rejected request status:', {
    status: updatedReqRejected?.status,
    rejectionReason: updatedReqRejected?.rejectionReason,
  });

  // -------------------------------------------------------------
  // e) Sign in as the approved user
  // -------------------------------------------------------------
  console.log('\n--- Step e: Sign in as Approved User 1 ---');
  const user1LoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: emailApproved,
      password: testPassword,
    }),
  });
  const user1LoginJson = await user1LoginRes.json();
  console.log(`POST /auth/login -> Status: ${user1LoginRes.status}`, {
    success: user1LoginJson.success,
    user: user1LoginJson.data?.user,
    hasToken: !!user1LoginJson.data?.token,
  });

  // Confirm GET /auth/me returns the assigned role
  const user1Token = user1LoginJson.data?.token;
  const meRes = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${user1Token}` },
  });
  const meJson = await meRes.json();
  console.log(`GET /auth/me -> Status: ${meRes.status}`, {
    success: meJson.success,
    user: meJson.data?.user,
    actualRole: meJson.data?.actualRole,
  });

  // -------------------------------------------------------------
  // f) Sign in as pending and rejected users
  // -------------------------------------------------------------
  console.log('\n--- Step f (part 1): Sign in as Pending User ---');
  const pendingLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: emailPending,
      password: testPassword,
    }),
  });
  const pendingLoginJson = await pendingLoginRes.json();
  console.log(`POST /auth/login (Pending) -> Status: ${pendingLoginRes.status}`, pendingLoginJson);

  // Attempt login with wrong password for pending user (should be 401 INVALID_CREDENTIALS)
  const pendingWrongPassRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: emailPending,
      password: 'WrongPassword999!',
    }),
  });
  const pendingWrongPassJson = await pendingWrongPassRes.json();
  console.log(`POST /auth/login (Pending + Wrong Password) -> Status: ${pendingWrongPassRes.status}`, pendingWrongPassJson);

  console.log('\n--- Step f (part 2): Sign in as Rejected User ---');
  const rejectedLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: emailRejected,
      password: testPassword,
    }),
  });
  const rejectedLoginJson = await rejectedLoginRes.json();
  console.log(`POST /auth/login (Rejected) -> Status: ${rejectedLoginRes.status}`, rejectedLoginJson);

  // Clean up test documents
  console.log('\n--- Cleaning up test documents ---');
  await UserModel.deleteMany({ email: { $in: [emailApproved, emailApproved2, emailPending, emailRejected] } });
  await AccessRequestModel.deleteMany({ email: { $in: [emailApproved, emailApproved2, emailPending, emailRejected] } });
  console.log('Cleanup complete.');

  await mongoose.disconnect();
  console.log('\n=== REPRODUCTION RUN COMPLETE ===');
}

main().catch((err) => {
  console.error('Fatal reproduction error:', err);
  process.exit(1);
});
