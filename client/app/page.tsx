import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-cream-canvas text-navy flex flex-col font-sans selection:bg-coral selection:text-white">
      {/* Top Institutional Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-cream-border/70 transition">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-navy flex items-center justify-center text-white font-serif text-xl font-bold shadow-subtle">
              §
            </div>
            <div>
              <div className="font-serif text-lg font-semibold tracking-tight text-navy leading-none">
                Legal Partner
              </div>
              <div className="text-[11px] font-mono tracking-wider uppercase text-slate-muted mt-1">
                Confidential Lateral Placement
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-muted">
            <a href="#overview" className="hover:text-navy transition">Platform Overview</a>
            <a href="#capabilities" className="hover:text-navy transition">Capabilities</a>
            <a href="#confidentiality" className="hover:text-navy transition">Confidentiality Model</a>
            <a href="#governance" className="hover:text-navy transition">Institutional Governance</a>
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex flex-col text-right">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-muted font-semibold">
                Internal &bull; Invite-Only
              </span>
              <span className="text-xs font-semibold text-navy">
                Corporate Law Firms
              </span>
            </div>
            <Link
              href="/workspace"
              className="px-5 py-2.5 rounded-md bg-navy hover:bg-navy-dark text-white text-xs font-semibold tracking-wide transition shadow-sm hover:shadow flex items-center gap-2"
            >
              <span>Access Workspace</span>
              <span className="text-amber-restrained font-mono">&rarr;</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-24 border-b border-cream-border/60 bg-gradient-to-b from-white via-cream-light/40 to-cream-canvas">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-cream-border bg-white text-xs font-mono text-slate-muted mb-8 shadow-subtle">
            <span className="w-2 h-2 rounded-full bg-coral animate-pulse" />
            <span className="text-navy font-semibold">Stage 1–3 Operational</span>
            <span className="text-slate-muted">&bull;</span>
            <span>Mumbai &bull; Delhi NCR &bull; Bengaluru</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl text-navy font-normal tracking-tight leading-[1.15] mb-6">
            Confidential Legal Talent. <br />
            <span className="italic font-serif text-navy/90">Intelligent Placement.</span>
          </h1>

          <p className="max-w-3xl mx-auto text-base sm:text-lg text-slate-muted leading-relaxed mb-10 font-normal">
            An intelligence-led platform helping law firms identify, evaluate and recruit exceptional legal partners through confidential discovery, structured assessment and informed decision-making.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/workspace"
              className="w-full sm:w-auto px-8 py-3.5 rounded-md bg-navy hover:bg-navy-dark text-white text-sm font-semibold tracking-wide transition shadow-card flex items-center justify-center gap-2.5"
            >
              <span>Access Workspace</span>
              <span className="text-coral">&rarr;</span>
            </Link>
            <a
              href="#capabilities"
              className="w-full sm:w-auto px-7 py-3.5 rounded-md border border-slate-line/80 hover:border-navy/50 bg-white hover:bg-cream-light text-navy text-sm font-semibold transition"
            >
              Explore Capabilities
            </a>
          </div>

          {/* Institutional Trust Indicators */}
          <div className="mt-16 pt-8 border-t border-cream-border/60 grid grid-cols-2 md:grid-cols-4 gap-6 text-left">
            <div>
              <div className="font-mono text-xs text-coral font-bold mb-1">01 &bull; STAGED CONSENT</div>
              <div className="text-xs font-semibold text-navy">Identity Never Leaked</div>
              <div className="text-[11px] text-slate-muted mt-0.5">Explicit approval required for every single disclosure</div>
            </div>
            <div>
              <div className="font-mono text-xs text-amber-restrained font-bold mb-1">02 &bull; EVIDENCE-LABELED</div>
              <div className="text-xs font-semibold text-navy">Zero Revenue Guarantees</div>
              <div className="text-[11px] text-slate-muted mt-0.5">5-tier labeling distinguishes verified from estimated book</div>
            </div>
            <div>
              <div className="font-mono text-xs text-navy font-bold mb-1">03 &bull; RULES-BASED FIT</div>
              <div className="text-xs font-semibold text-navy">Deterministic Matching</div>
              <div className="text-[11px] text-slate-muted mt-0.5">Transparent compatibility scoring with human approval gate</div>
            </div>
            <div>
              <div className="font-mono text-xs text-slate-muted font-bold mb-1">04 &bull; POST-PLACEMENT</div>
              <div className="text-xs font-semibold text-navy">365-Day Integration</div>
              <div className="text-[11px] text-slate-muted mt-0.5">Disciplined milestones tracking retention and client transfer</div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Core Product Highlights */}
      <section id="capabilities" className="py-20 bg-white border-b border-cream-border/70">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-coral">
              Institutional Capabilities
            </span>
            <h2 className="font-serif text-3xl md:text-4xl text-navy font-normal mt-2 tracking-tight">
              Architected specifically for corporate law firms
            </h2>
            <p className="text-sm text-slate-muted mt-3">
              Standard job boards fail senior legal placements. Our platform provides the confidentiality, portability rigor, and conflict governance required for equity partner moves.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Card 1 */}
            <div className="rounded-lg border border-cream-border bg-cream-canvas p-8 hover:border-slate-line transition shadow-subtle">
              <div className="w-10 h-10 rounded-md bg-navy text-white flex items-center justify-center font-mono text-sm font-bold mb-5">
                01
              </div>
              <h3 className="font-serif text-xl font-medium text-navy mb-2">
                Confidential Candidate Discovery
              </h3>
              <p className="text-sm text-slate-muted leading-relaxed mb-4">
                Senior practitioners explore moves without risking their current partnerships. Anonymised profiles allow hiring committees to evaluate practice strengths, sector depth, and deal caliber while direct identities remain in encrypted storage.
              </p>
              <ul className="space-y-2 text-xs text-slate-muted border-t border-cream-border/70 pt-4 font-medium">
                <li className="flex items-center gap-2">
                  <span className="text-coral font-bold">&check;</span>
                  <span>AES-256-GCM encrypted candidateIdentities storage</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-coral font-bold">&check;</span>
                  <span>Candidate-controlled firm blocking and selective visibility</span>
                </li>
              </ul>
            </div>

            {/* Card 2 */}
            <div className="rounded-lg border border-cream-border bg-cream-canvas p-8 hover:border-slate-line transition shadow-subtle">
              <div className="w-10 h-10 rounded-md bg-navy text-white flex items-center justify-center font-mono text-sm font-bold mb-5">
                02
              </div>
              <h3 className="font-serif text-xl font-medium text-navy mb-2">
                Partner Portability Intelligence
              </h3>
              <p className="text-sm text-slate-muted leading-relaxed mb-4">
                Hiring committees frequently overestimate how much book will transfer. Our 10-dimension assessment requires strict evidence labels, separating verified client relationships from candidate estimates and team-dependent practices.
              </p>
              <ul className="space-y-2 text-xs text-slate-muted border-t border-cream-border/70 pt-4 font-medium">
                <li className="flex items-center gap-2">
                  <span className="text-coral font-bold">&check;</span>
                  <span>5-tier evidence badges on all commercial indicators</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-coral font-bold">&check;</span>
                  <span>Scenario ranges (Conservative / Expected / Optimistic)</span>
                </li>
              </ul>
            </div>

            {/* Card 3 */}
            <div className="rounded-lg border border-cream-border bg-cream-canvas p-8 hover:border-slate-line transition shadow-subtle">
              <div className="w-10 h-10 rounded-md bg-navy text-white flex items-center justify-center font-mono text-sm font-bold mb-5">
                03
              </div>
              <h3 className="font-serif text-xl font-medium text-navy mb-2">
                Intelligent Law Firm Matching
              </h3>
              <p className="text-sm text-slate-muted leading-relaxed mb-4">
                Transparent rules-based matching aligns candidate experience with firm practice briefs across M&A, Private Equity, Banking, Funds, TMT, and Disputes. Every match provides verifiable reasons, qualification gaps, and missing data.
              </p>
              <ul className="space-y-2 text-xs text-slate-muted border-t border-cream-border/70 pt-4 font-medium">
                <li className="flex items-center gap-2">
                  <span className="text-coral font-bold">&check;</span>
                  <span>Mandatory recruiter human review before candidate contact</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-coral font-bold">&check;</span>
                  <span>Auditable override logs with recorded justifications</span>
                </li>
              </ul>
            </div>

            {/* Card 4 */}
            <div className="rounded-lg border border-cream-border bg-cream-canvas p-8 hover:border-slate-line transition shadow-subtle">
              <div className="w-10 h-10 rounded-md bg-navy text-white flex items-center justify-center font-mono text-sm font-bold mb-5">
                04
              </div>
              <h3 className="font-serif text-xl font-medium text-navy mb-2">
                Post-Placement Success Tracking
              </h3>
              <p className="text-sm text-slate-muted leading-relaxed mb-4">
                Most legal search firms disappear once the invoice is cleared. We monitor integration health and client transfer at 30, 90, 180, and 365 days, providing firms with verifiable retention analytics and long-term partnership accountability.
              </p>
              <ul className="space-y-2 text-xs text-slate-muted border-t border-cream-border/70 pt-4 font-medium">
                <li className="flex items-center gap-2">
                  <span className="text-coral font-bold">&check;</span>
                  <span>Structured milestone reviews with practice heads</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-coral font-bold">&check;</span>
                  <span>Placement success reports tracking fee realization</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Staged Confidentiality Model */}
      <section id="confidentiality" className="py-20 bg-cream-canvas border-b border-cream-border/70">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-navy">
              Data Privacy & Ethics
            </span>
            <h2 className="font-serif text-3xl text-navy font-normal mt-2 tracking-tight">
              The 4-Stage Confidential Disclosure Pipeline
            </h2>
            <p className="text-sm text-slate-muted mt-2">
              Candidate confidentiality is our non-negotiable architectural constraint. Information is progressively unlocked only as mutual commitment deepens.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg border border-cream-border p-6 shadow-subtle flex flex-col justify-between">
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-soft text-navy uppercase">
                  Stage 0
                </span>
                <h4 className="font-serif text-base font-medium text-navy mt-3 mb-2">
                  Anonymised Overview
                </h4>
                <p className="text-xs text-slate-muted leading-relaxed">
                  Reference ID, practice area, sector focus, PQE years, current firm tier, and geography. Direct identifiers strictly excluded.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-cream-border/60 text-[11px] font-semibold text-slate-muted">
                Gate: Candidate Visibility Setting
              </div>
            </div>

            <div className="bg-white rounded-lg border border-cream-border p-6 shadow-subtle flex flex-col justify-between">
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-subtle text-navy uppercase">
                  Stage 1
                </span>
                <h4 className="font-serif text-base font-medium text-navy mt-3 mb-2">
                  Expanded Profile
                </h4>
                <p className="text-xs text-slate-muted leading-relaxed">
                  Representative published matters, leadership history, and preliminary evidence-labeled commercial indicators.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-cream-border/60 text-[11px] font-semibold text-slate-muted">
                Gate: Recruiter & Mandate Screening
              </div>
            </div>

            <div className="bg-white rounded-lg border border-cream-border p-6 shadow-subtle flex flex-col justify-between">
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-coral-subtle text-coral uppercase">
                  Stage 2
                </span>
                <h4 className="font-serif text-base font-medium text-navy mt-3 mb-2">
                  Identity Release
                </h4>
                <p className="text-xs text-slate-muted leading-relaxed">
                  Candidate name, current employer, and direct contact details decrypted and shared exclusively with named hiring committee users.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-cream-border/60 text-[11px] font-semibold text-coral">
                Gate: Explicit Candidate Consent
              </div>
            </div>

            <div className="bg-white rounded-lg border border-cream-border p-6 shadow-subtle flex flex-col justify-between">
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-navy text-white uppercase">
                  Stage 3
                </span>
                <h4 className="font-serif text-base font-medium text-navy mt-3 mb-2">
                  Conflict Clearance
                </h4>
                <p className="text-xs text-slate-muted leading-relaxed">
                  Targeted client and adverse party check list provided directly to the firm&apos;s authorized legal conflicts committee.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-cream-border/60 text-[11px] font-semibold text-slate-muted">
                Gate: Serious Mutual Offer Intent
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Institutional Governance & Roles */}
      <section id="governance" className="py-20 bg-white border-b border-cream-border/70">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-coral">
              Access Governance
            </span>
            <h2 className="font-serif text-3xl text-navy font-normal mt-2 tracking-tight">
              Seven distinct, permission-controlled user roles
            </h2>
            <p className="text-sm text-slate-muted mt-2">
              Every route, query, and disclosure is validated server-side according to the user&apos;s role and mandate ownership.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-5 rounded-lg border border-cream-border bg-cream-canvas">
              <div className="text-xs font-mono font-bold text-navy mb-1">01 &bull; RECRUITER / CONSULTANT</div>
              <div className="text-sm font-semibold text-navy mb-1.5">Mandates & Portability</div>
              <div className="text-xs text-slate-muted">Manages briefs, conducts assessments, requests disclosures, and tracks the interview pipeline.</div>
            </div>

            <div className="p-5 rounded-lg border border-cream-border bg-cream-canvas">
              <div className="text-xs font-mono font-bold text-navy mb-1">02 &bull; FIRM HIRING COMMITTEE</div>
              <div className="text-sm font-semibold text-navy mb-1.5">Decision Packs & Shortlists</div>
              <div className="text-xs text-slate-muted">Authorised managing partners and practice heads reviewing comparative briefs and approving interest.</div>
            </div>

            <div className="p-5 rounded-lg border border-cream-border bg-cream-canvas">
              <div className="text-xs font-mono font-bold text-navy mb-1">03 &bull; CANDIDATE PORTAL</div>
              <div className="text-sm font-semibold text-navy mb-1.5">Visibility & Consent Control</div>
              <div className="text-xs text-slate-muted">Prospective partners manage firm blocking, review inbound disclosure requests, and withdraw consent.</div>
            </div>

            <div className="p-5 rounded-lg border border-cream-border bg-cream-canvas">
              <div className="text-xs font-mono font-bold text-navy mb-1">04 &bull; COMPLIANCE OFFICER</div>
              <div className="text-xs font-semibold text-navy mb-1.5">Immutable Audit Trail</div>
              <div className="text-xs text-slate-muted">Independent oversight of NDA registers, consent logs, and data-subject access requests.</div>
            </div>

            <div className="p-5 rounded-lg border border-cream-border bg-cream-canvas">
              <div className="text-xs font-mono font-bold text-navy mb-1">05 &bull; RESEARCH ANALYST</div>
              <div className="text-xs font-semibold text-navy mb-1.5">Market Mapping & Taxonomy</div>
              <div className="text-xs text-slate-muted">Sourcing intelligence, corporate firm tracking, and practice area taxonomy maintenance.</div>
            </div>

            <div className="p-5 rounded-lg border border-cream-border bg-cream-canvas">
              <div className="text-xs font-mono font-bold text-navy mb-1">06 &bull; ACCOUNT MANAGER</div>
              <div className="text-xs font-semibold text-navy mb-1.5">Post-Placement Integration</div>
              <div className="text-xs text-slate-muted">Client firm portfolio health, relationship retention, and 30/90/180/365-day check-in milestones.</div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy text-white py-16 border-t border-navy-border mt-auto">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-navy-border/60">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded bg-white text-navy flex items-center justify-center font-serif text-lg font-bold">
                  §
                </div>
                <span className="font-serif text-lg font-semibold tracking-tight text-white">
                  Legal Partner
                </span>
              </div>
              <p className="text-xs text-slate-soft/80 max-w-sm leading-relaxed mb-4">
                Specialised lateral partner search, structured portability evaluation, and institutional placement governance for corporate law firms across India and international corridors.
              </p>
              <div className="text-[11px] font-mono text-slate-soft/60">
                Operating Corridors: Mumbai &bull; Delhi NCR &bull; Bengaluru &bull; London
              </div>
            </div>

            <div>
              <div className="text-xs font-mono font-semibold uppercase tracking-wider text-coral mb-3">
                Platform Navigation
              </div>
              <ul className="space-y-2 text-xs text-slate-soft/80 font-medium">
                <li><Link href="/workspace" className="hover:text-white transition">Access Workspace</Link></li>
                <li><Link href="/auth/login" className="hover:text-white transition">Sign In to Portal</Link></li>
                <li><a href="#capabilities" className="hover:text-white transition">Portability Intelligence</a></li>
                <li><a href="#confidentiality" className="hover:text-white transition">Confidentiality Model</a></li>
              </ul>
            </div>

            <div>
              <div className="text-xs font-mono font-semibold uppercase tracking-wider text-amber-restrained mb-3">
                Security & Standards
              </div>
              <ul className="space-y-2 text-xs text-slate-soft/80 font-medium">
                <li><span>ISO 27001 Staged Controls</span></li>
                <li><span>AES-256-GCM Field Encryption</span></li>
                <li><span>Append-Only Compliance Audit</span></li>
                <li><span>Strict Zero AI Hallucination</span></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-soft/60">
            <div>
              &copy; {new Date().getFullYear()} Legal Partner Platform. Internal enterprise application.
            </div>
            <div className="text-[11px] text-slate-soft/50 text-center sm:text-right">
              Confidential lateral placement platform. Does not provide legal advice or conflict clearance.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
