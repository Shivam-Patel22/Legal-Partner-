import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-between p-8 md:p-24 bg-slate-900 text-slate-100">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm flex">
        <p className="fixed left-0 top-0 flex w-full justify-center border-b border-slate-700 bg-slate-950/80 backdrop-blur-md pb-6 pt-8 lg:static lg:w-auto lg:rounded-xl lg:border lg:bg-slate-800/60 lg:p-4">
          Legal Partner &mdash; Confidential Placement Platform
        </p>
        <div className="fixed bottom-0 left-0 flex h-48 w-full items-end justify-center bg-gradient-to-t from-slate-950 via-slate-950/80 lg:static lg:h-auto lg:w-auto lg:bg-none">
          <span className="text-xs text-amber-400 font-medium">Stage 1 Foundation &bull; Internal Platform</span>
        </div>
      </div>

      <div className="relative flex flex-col items-center justify-center my-12 text-center max-w-3xl">
        <div className="inline-block px-3 py-1 mb-4 text-xs font-semibold tracking-wider text-amber-300 uppercase bg-amber-950/50 border border-amber-500/30 rounded-full">
          Trust-First &bull; Staged Consent &bull; Evidence-Based
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-4">
          Confidential Legal Lateral Placement
        </h1>
        <p className="text-lg text-slate-300 mb-8 leading-relaxed">
          Helping Indian and international law firms hire the right corporate partners through confidential market intelligence, rigorous portability assessment, and disciplined post-placement support.
        </p>
        <div className="flex gap-4">
          <Link
            href="/auth/login"
            className="px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition shadow-lg shadow-amber-500/20"
          >
            Access Workspace
          </Link>
          <a
            href="http://localhost:5000/api/v1/health"
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-300 font-semibold transition"
          >
            API Health Check
          </a>
        </div>
      </div>

      <div className="mb-8 grid text-center lg:max-w-5xl lg:w-full lg:mb-0 lg:grid-cols-4 lg:text-left gap-4">
        <div className="group rounded-lg border border-slate-800 bg-slate-800/30 px-5 py-4 transition-colors hover:border-slate-700 hover:bg-slate-800/60">
          <h2 className="mb-2 text-base font-semibold text-slate-200">
            Confidential Discovery
          </h2>
          <p className="m-0 text-xs text-slate-400">
            Anonymised profiles with staged, explicit consent-gated identity reveal.
          </p>
        </div>

        <div className="group rounded-lg border border-slate-800 bg-slate-800/30 px-5 py-4 transition-colors hover:border-slate-700 hover:bg-slate-800/60">
          <h2 className="mb-2 text-base font-semibold text-slate-200">
            Portability Intelligence
          </h2>
          <p className="m-0 text-xs text-slate-400">
            Evidence-labeled assessments distinguishing verified, candidate-reported, and unverified book.
          </p>
        </div>

        <div className="group rounded-lg border border-slate-800 bg-slate-800/30 px-5 py-4 transition-colors hover:border-slate-700 hover:bg-slate-800/60">
          <h2 className="mb-2 text-base font-semibold text-slate-200">
            Law Firm Matching
          </h2>
          <p className="m-0 text-xs text-slate-400">
            Rules-based match criteria with explainable reasons, gaps, and recruiter approval.
          </p>
        </div>

        <div className="group rounded-lg border border-slate-800 bg-slate-800/30 px-5 py-4 transition-colors hover:border-slate-700 hover:bg-slate-800/60">
          <h2 className="mb-2 text-base font-semibold text-slate-200">
            Post-Placement Tracking
          </h2>
          <p className="m-0 text-xs text-slate-400">
            Disciplined integration tracking at 30, 90, 180, and 365-day check-in milestones.
          </p>
        </div>
      </div>
    </main>
  );
}
