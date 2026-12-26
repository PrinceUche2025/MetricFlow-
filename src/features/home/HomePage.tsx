import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Cpu,
  Database,
  Layers,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Upload,
  Waves,
} from 'lucide-react';
import { LiveDataModal } from '../../components/LiveDataModal';

const CAPABILITIES = [
  {
    title: 'Zero-Drift Telemetry',
    copy: 'Every calculation runs on exact integer-cent arithmetic—eliminating floating-point rounding before a single chart renders.',
    tag: 'Precision Engine',
    icon: Cpu,
    accent: 'emerald',
  },
  {
    title: 'Temporal Windowing',
    copy: 'Slice momentum across rolling intervals, compare relative shifts, and spot inflection points without losing historical context.',
    tag: 'Cohort Dynamics',
    icon: Waves,
    accent: 'teal',
  },
  {
    title: 'Reversible Ledger States',
    copy: 'Stage synthetic scenarios or switch into production records while keeping your imported workspace intact in local storage.',
    tag: 'Safe Switching',
    icon: Database,
    accent: 'amber',
  },
] as const;

const ANIMATED_BARS = [28, 46, 39, 64, 58, 82, 74, 96, 88, 100, 92, 108];

export function HomePage() {
  const [liveModalOpen, setLiveModalOpen] = useState(false);

  return (
    <div className="min-w-0 space-y-8">
      <style>{`
        @keyframes mfFloatSlow {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(0, -10px, 0) scale(1.03); }
        }
        @keyframes mfPulseBar {
          0%, 100% { transform: scaleY(0.72); opacity: 0.55; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes mfScanLine {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(260%); }
        }
        @keyframes mfOrbit {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .mf-float { animation: mfFloatSlow 7s ease-in-out infinite; }
        .mf-orbit { animation: mfOrbit 24s linear infinite; }
        .mf-scan { animation: mfScanLine 4.6s cubic-bezier(0.4, 0, 0.2, 1) infinite; }
      `}</style>

      {/* Editorial Analytical Hero — zero live ledger figures leaked */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-400/20 bg-slate-950 p-6 sm:p-9 lg:p-12">
        {/* Background signal grid + ambient glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(52, 211, 153, 0.22) 1px, transparent 0)',
            backgroundSize: '26px 26px',
          }}
        />
        <div
          aria-hidden="true"
          className="mf-float pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="mf-float pointer-events-none absolute -bottom-28 left-1/4 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl"
          style={{ animationDelay: '-3.2s' }}
        />

        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>MetricFlow · Analytical Architecture</span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-5xl sm:leading-[1.08]">
              Turn raw financial motion into{' '}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-200 bg-clip-text text-transparent">
                unshakable clarity.
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-300/85 sm:text-base">
              An analytical workspace engineered for teams that refuse noisy
              spreadsheets. Model revenue curves, audit ledger provenance, and
              move from macro signals to single-entry truth in one fluid motion.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/overview"
                className="group inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:bg-emerald-300"
              >
                Enter Overview
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>

              <Link
                to="/transactions"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700/90 bg-slate-900/80 px-5 py-3 text-sm font-medium text-slate-100 backdrop-blur transition hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-slate-900"
              >
                Explore Ledger
              </Link>

              <button
                type="button"
                onClick={() => setLiveModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm font-medium text-amber-200 transition hover:-translate-y-0.5 hover:bg-amber-500/20"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Load Dataset
              </button>
            </div>
          </div>

          {/* Kinetic Signal Stage — abstract choreography, no real metrics */}
          <div className="min-w-0 lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/65 p-5 backdrop-blur-md">
              <div
                aria-hidden="true"
                className="mf-scan pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-emerald-400/15 to-transparent"
              />

              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </span>
                  <span className="text-xs font-medium tracking-wider uppercase text-slate-300">
                    Signal Synthesis
                  </span>
                </div>
                <span className="rounded-md border border-slate-700/80 bg-slate-950/80 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                  INT64 · UTC
                </span>
              </div>

              {/* Animated harmonic bars */}
              <div className="mt-5 flex h-36 items-end gap-1.5 rounded-xl border border-slate-800/80 bg-slate-950/80 px-3.5 pt-6 pb-3">
                {ANIMATED_BARS.map((height, idx) => (
                  <div
                    key={idx}
                    className="h-full flex-1 flex items-end"
                  >
                    <div
                      className="w-full origin-bottom rounded-t-sm bg-gradient-to-t from-emerald-500/35 via-emerald-400/80 to-teal-200"
                      style={{
                        height: `${Math.min(100, height)}%`,
                        animation: `mfPulseBar 2.8s ease-in-out ${idx * 0.14}s infinite`,
                      }}
                    />
                  </div>
                ))}
              </div>

              {/* Rotating lattice indicator */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                  <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10">
                    <div className="mf-orbit absolute inset-1 rounded-full border border-dashed border-emerald-300/40" />
                    <Layers className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-100">
                      Multi-Lens
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      Curves & cohorts
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10">
                    <ShieldCheck className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-100">
                      Auditable
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      Row-level trace
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Analytical Pillars */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {CAPABILITIES.map((item) => {
          const Icon = item.icon;
          const accentClasses =
            item.accent === 'emerald'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 group-hover:border-emerald-400/50'
              : item.accent === 'teal'
                ? 'border-teal-500/30 bg-teal-500/10 text-teal-300 group-hover:border-teal-400/50'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300 group-hover:border-amber-400/50';

          return (
            <article
              key={item.title}
              className="group relative overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/55 p-6 transition duration-300 hover:-translate-y-1 hover:border-slate-700 hover:bg-slate-900/90"
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${accentClasses}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="rounded-full border border-slate-800 bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-slate-400">
                  {item.tag}
                </span>
              </div>

              <h2 className="mt-5 text-base font-semibold text-slate-100">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {item.copy}
              </p>
            </article>
          );
        })}
      </section>

      {/* Interactive Destination Portals */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Link
          to="/overview"
          className="group flex items-center justify-between gap-4 rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-emerald-950/40 via-slate-900/80 to-slate-900/60 p-6 transition hover:border-emerald-400/50"
        >
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              Command Surface
            </div>
            <h3 className="text-lg font-semibold text-slate-50">
              Executive Overview
            </h3>
            <p className="text-sm text-slate-400">
              Unlock trend visualizations, segment ratios, and one-click CSV
              reporting.
            </p>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-400/15 text-emerald-200 transition group-hover:translate-x-0.5 group-hover:bg-emerald-400 group-hover:text-slate-950">
            <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
          </span>
        </Link>

        <Link
          to="/transactions"
          className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-gradient-to-r from-slate-900/90 via-slate-900/70 to-teal-950/30 p-6 transition hover:border-teal-400/40"
        >
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
              <ReceiptText className="h-4 w-4" aria-hidden="true" />
              Forensic Index
            </div>
            <h3 className="text-lg font-semibold text-slate-50">
              Transactions Ledger
            </h3>
            <p className="text-sm text-slate-400">
              Search counterparties, slice states, and inspect settlement drawers
              on demand.
            </p>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/90 text-slate-200 transition group-hover:translate-x-0.5 group-hover:border-teal-400/50 group-hover:text-teal-200">
            <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
          </span>
        </Link>
      </section>

      {/* Footer Mark */}
      <footer className="flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-6 pb-2 text-xs text-slate-500 sm:flex-row">
        <div className="inline-flex items-center gap-2.5">
          <span className="relative flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-400/35 bg-emerald-500/10 font-mono text-[11px] font-bold text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.18)]">
            PD
          </span>
          <span className="tracking-wide text-slate-400">
            engineered by{' '}
            <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-200 bg-clip-text font-semibold tracking-wider text-transparent">
              PRINCE_DEV
            </span>
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-500">
          MetricFlow · Deterministic Ledger
        </span>
      </footer>

      <LiveDataModal
        open={liveModalOpen}
        onClose={() => setLiveModalOpen(false)}
        onDataChanged={() => {}}
      />
    </div>
  );
}