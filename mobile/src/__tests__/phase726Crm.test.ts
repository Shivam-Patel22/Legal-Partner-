import { describe, expect, it } from 'vitest';
import { ENDPOINTS } from '../api/endpoints';

describe('Phase 7.2.6.2 — Practice CRM, Appointments & Team Invitation Contracts', () => {
  it('defines all Practice Clients endpoints cleanly', () => {
    expect(ENDPOINTS.PRACTICE_CLIENTS).toBe('/practice/clients');
    expect(ENDPOINTS.PRACTICE_CLIENT_BY_ID('c1')).toBe('/practice/clients/c1');
    expect(ENDPOINTS.PRACTICE_CLIENT_ARCHIVE('c1')).toBe('/practice/clients/c1/archive');
    expect(ENDPOINTS.PRACTICE_CLIENT_RESTORE('c1')).toBe('/practice/clients/c1/restore');
  });

  it('defines all Practice Enquiries & Conversion endpoints cleanly', () => {
    expect(ENDPOINTS.PRACTICE_ENQUIRIES).toBe('/practice/enquiries');
    expect(ENDPOINTS.PRACTICE_ENQUIRY_BY_ID('e1')).toBe('/practice/enquiries/e1');
    expect(ENDPOINTS.PRACTICE_ENQUIRY_CONVERT('e1')).toBe('/practice/enquiries/e1/convert');
  });

  it('defines Appointment Reschedule & Team Member/Invitation endpoints cleanly', () => {
    expect(ENDPOINTS.PRACTICE_APPOINTMENT_BY_ID('a1')).toBe('/practice/appointments/a1');
    expect(ENDPOINTS.PRACTICE_TEAM_MEMBERS).toBe('/practice/team/members');
    expect(ENDPOINTS.PRACTICE_TEAM_MEMBER_BY_ID('m1')).toBe('/practice/team/members/m1');
    expect(ENDPOINTS.PRACTICE_TEAM_INVITATIONS).toBe('/practice/team/invitations');
    expect(ENDPOINTS.PRACTICE_TEAM_INVITATION_BY_ID('i1')).toBe('/practice/team/invitations/i1');
    expect(ENDPOINTS.PRACTICE_TEAM_INVITATION_RESEND('i1')).toBe('/practice/team/invitations/i1/resend');
    expect(ENDPOINTS.PRACTICE_TEAM_INVITATION_ACCEPT).toBe('/practice/team/invitations/accept');
  });

  it('defines Interview Rescheduling endpoint cleanly', () => {
    expect(ENDPOINTS.JOB_EMPLOYER_INTERVIEW_BY_ID('iv1')).toBe('/jobs/employer/interviews/iv1');
  });
});
