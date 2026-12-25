'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Briefcase, Clock, MapPin, Search, Building2 } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';

interface PublicJob {
  _id: string;
  jobTitle: string;
  jobCategory: string;
  companyName: string;
  companyLogoUrl?: string;
  location: string;
  employmentType: string;
  workMode: string;
  minSalary?: number;
  maxSalary?: number;
  salaryPeriod?: string;
  experienceMin: number;
  experienceMax?: number;
  description: string;
  publishedAt?: string;
  applicationDeadline?: string;
}

interface JobCategory {
  _id: string;
  name: string;
}

function formatLabel(val: string) {
  return val
    .toLowerCase()
    .split('_')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(' ');
}

function formatSalary(job: PublicJob) {
  if (!job.minSalary && !job.maxSalary) return null;
  const period = job.salaryPeriod === 'MONTHLY' ? '/mo' : job.salaryPeriod === 'HOURLY' ? '/hr' : '/yr';
  if (job.minSalary && job.maxSalary) {
    return `₹${job.minSalary.toLocaleString('en-IN')} – ₹${job.maxSalary.toLocaleString('en-IN')}${period}`;
  }
  if (job.minSalary) return `From ₹${job.minSalary.toLocaleString('en-IN')}${period}`;
  return `Up to ₹${job.maxSalary!.toLocaleString('en-IN')}${period}`;
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<PublicJob[]>([]);
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [sort, setSort] = useState('newest');

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '12');
      params.set('sort', sort);
      if (q.trim()) params.set('q', q.trim());
      if (category) params.set('category', category);
      if (location.trim()) params.set('location', location.trim());
      if (employmentType) params.set('employmentType', employmentType);
      if (workMode) params.set('workMode', workMode);

      const res = await apiClient<PublicJob[]>(`/jobs?${params.toString()}`, {
        cache: 'no-store',
      });
      if (res.success && Array.isArray(res.data)) {
        setJobs(res.data);
        const pag = (res as unknown as { pagination?: { total: number; totalPages: number } }).pagination;
        setTotal(pag?.total ?? res.data.length);
        setTotalPages(pag?.totalPages ?? 1);
      } else {
        setJobs([]);
        setFetchError(res.error?.message || 'Unable to load job listings right now.');
      }
    } catch {
      setJobs([]);
      setFetchError('Unable to connect to the server to load job listings.');
    } finally {
      setLoading(false);
    }
  }, [page, sort, q, category, location, employmentType, workMode]);

  useEffect(() => {
    apiClient<JobCategory[]>('/jobs/categories').then((res) => {
      if (res.success && Array.isArray(res.data)) setCategories(res.data);
    });
  }, []);

  useEffect(() => {
    void fetchJobs();
  }, [fetchJobs]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
      <CustomNavbar />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16 space-y-10">
        {/* Hero */}
        <section className="text-center space-y-4 max-w-3xl mx-auto">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#438E91]">
            Jobs &amp; Recruitment
          </p>
          <h1 className="font-bold text-[clamp(2.2rem,4.4vw,3.6rem)] leading-[1.06] tracking-[-0.03em]">
            Find Your Next Opportunity
          </h1>
          <p className="text-[16px] text-[#414141] leading-relaxed">
            Discover verified career opportunities published directly by law firms, accounting practices, and professional service organisations. Free to browse and apply.
          </p>
        </section>

        {/* Search & Filters */}
        <section className="rounded-2xl bg-[#FFFFFF] border border-[#DCD8D1] p-5 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              void fetchJobs();
            }}
            className="grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            <div className="relative md:col-span-5">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C5A55]" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Job title, company, or skill..."
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#DCD8D1] bg-[#F7F4EF]/50 text-[14px] focus:outline-none focus:border-[#438E91]"
              />
            </div>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (e.g. Mumbai, Remote)"
              className="md:col-span-4 h-11 px-4 rounded-xl border border-[#DCD8D1] bg-[#F7F4EF]/50 text-[14px] focus:outline-none focus:border-[#438E91]"
            />
            <button
              type="submit"
              className="md:col-span-3 h-11 rounded-full bg-[#080808] text-[#FFFFFF] text-[14px] font-semibold hover:bg-[#1f1f1f] transition-colors"
            >
              Search Jobs
            </button>
          </form>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="h-10 px-3 rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] text-[13px]"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={employmentType}
              onChange={(e) => {
                setEmploymentType(e.target.value);
                setPage(1);
              }}
              className="h-10 px-3 rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] text-[13px]"
            >
              <option value="">All Employment Types</option>
              <option value="FULL_TIME">Full-time</option>
              <option value="PART_TIME">Part-time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="CONTRACT">Contract</option>
              <option value="FREELANCE">Freelance</option>
            </select>

            <select
              value={workMode}
              onChange={(e) => {
                setWorkMode(e.target.value);
                setPage(1);
              }}
              className="h-10 px-3 rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] text-[13px]"
            >
              <option value="">All Work Modes</option>
              <option value="ON_SITE">On-site</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
            </select>

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="h-10 px-3 rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] text-[13px]"
            >
              <option value="newest">Newest First</option>
              <option value="deadline">Closing Soon</option>
              <option value="salary">Highest Salary</option>
            </select>
          </div>
        </section>

        {/* Results */}
        <section className="space-y-4">
          <p className="text-[13px] font-medium text-[#5C5A55]">
            {loading ? 'Loading vacancies...' : `${total} active opportunit${total === 1 ? 'y' : 'ies'} found`}
          </p>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-64 rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] animate-pulse" />
              ))}
            </div>
          ) : fetchError ? (
            <div className="rounded-2xl border border-[#F5C2C2] bg-[#FFFFFF] p-10 text-center space-y-3">
              <Briefcase className="w-8 h-8 mx-auto text-[#A62626]" />
              <h2 className="text-[18px] font-bold text-[#080808]">Unable to load jobs</h2>
              <p className="text-[14px] text-[#5C5A55]">{fetchError}</p>
              <button
                type="button"
                onClick={() => void fetchJobs()}
                className="rounded-full bg-[#080808] text-[#FFFFFF] px-5 py-2 text-[13px] font-semibold"
              >
                Retry
              </button>
            </div>
          ) : jobs.length === 0 ? (
            <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-12 text-center space-y-3">
              <Briefcase className="w-8 h-8 mx-auto text-[#438E91]" />
              <h2 className="text-[18px] font-bold text-[#080808]">No matching jobs available</h2>
              <p className="text-[14px] text-[#5C5A55]">
                Try broadening your search filters or check back soon for newly published vacancies.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {jobs.map((job) => {
                const salary = formatSalary(job);
                return (
                  <article
                    key={job._id}
                    className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 flex flex-col justify-between gap-5 hover:border-[#438E91] transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl border border-[#DCD8D1] bg-[#F7F4EF] flex items-center justify-center shrink-0 overflow-hidden">
                            {job.companyLogoUrl ? (
                              <img
                                src={job.companyLogoUrl}
                                alt={job.companyName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Building2 className="w-5 h-5 text-[#438E91]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h2 className="text-[17px] font-bold text-[#080808] truncate">
                              {job.jobTitle}
                            </h2>
                            <p className="text-[13px] font-medium text-[#5C5A55] truncate">
                              {job.companyName}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                        <span className="rounded-full bg-[#E4F0E8] text-[#080808] px-2.5 py-0.5">
                          {formatLabel(job.employmentType)}
                        </span>
                        <span className="rounded-full bg-[#F7F4EF] border border-[#DCD8D1] text-[#414141] px-2.5 py-0.5">
                          {formatLabel(job.workMode)}
                        </span>
                        <span className="rounded-full bg-[#F7F4EF] border border-[#DCD8D1] text-[#414141] px-2.5 py-0.5">
                          {job.experienceMin}
                          {job.experienceMax ? `–${job.experienceMax}` : '+'} yrs
                        </span>
                      </div>

                      <div className="space-y-1 text-[13px] text-[#414141]">
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#438E91] shrink-0" />
                          <span className="truncate">{job.location}</span>
                        </p>
                        {salary && <p className="font-semibold text-[#080808]">{salary}</p>}
                        {job.applicationDeadline && (
                          <p className="flex items-center gap-1.5 text-[12px] text-[#5C5A55]">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            Apply by {new Date(job.applicationDeadline).toLocaleDateString('en-IN')}
                          </p>
                        )}
                      </div>

                      <p className="text-[13px] text-[#414141] line-clamp-2 leading-relaxed">
                        {job.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-2">
                      <Link
                        href={`/jobs/${job._id}`}
                        className="inline-flex items-center justify-center rounded-full border border-[#080808] px-4 py-2 text-[13px] font-semibold text-[#080808] hover:bg-[#080808] hover:text-[#FFFFFF] transition-colors"
                      >
                        View Details
                      </Link>
                      <Link
                        href={`/jobs/${job._id}#apply`}
                        className="inline-flex items-center justify-center rounded-full bg-[#080808] px-4 py-2 text-[13px] font-semibold text-[#FFFFFF] hover:bg-[#1f1f1f] transition-colors"
                      >
                        Apply Now
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-full border border-[#DCD8D1] bg-[#FFFFFF] px-4 py-2 text-[13px] font-semibold disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-[13px] text-[#5C5A55]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-full border border-[#DCD8D1] bg-[#FFFFFF] px-4 py-2 text-[13px] font-semibold disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </main>

      <CustomFooter />
    </div>
  );
}
