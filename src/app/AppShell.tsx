import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BarChart3, Home, Menu, Moon, ReceiptText, Sun, X } from 'lucide-react';

interface AppShellProps {
  children: ReactNode;
}

type Theme = 'light' | 'dark';

function getStoredTheme(): Theme {
  try {
    return window.localStorage.getItem('metricflow-theme') === 'light'
      ? 'light'
      : 'dark';
  } catch {
    return 'dark';
  }
}

function ThemeToggle({
  theme,
  onToggle,
  compact = false,
}: {
  theme: Theme;
  onToggle: () => void;
  compact?: boolean;
}) {
  const Icon = theme === 'dark' ? Sun : Moon;
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 text-slate-300 transition hover:bg-slate-800 hover:text-slate-100 ${compact ? 'h-9 w-9' : 'w-full px-3 py-2 text-sm font-medium'}`}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {!compact && <span>{label}</span>}
    </button>
  );
}

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100 border border-transparent'
  }`;

function NavContent({
  onNavigate,
  theme,
  onToggleTheme,
}: {
  onNavigate?: () => void;
  theme: Theme;
  onToggleTheme: () => void;
}) {
  return (
    <>
      <div className="relative px-1">
        <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold">
          MetricFlow
        </p>
        <p className="text-xs text-slate-500 mt-0.5">B2B Analytics</p>
        <div className="absolute right-0 top-0">
          <ThemeToggle
            compact
            theme={theme}
            onToggle={onToggleTheme}
          />
        </div>
      </div>

      <nav className="flex flex-col gap-1.5" aria-label="Primary navigation">
        <NavLink to="/" end className={navClass} onClick={onNavigate}>
          <Home className="h-4 w-4" aria-hidden="true" />
          Home
        </NavLink>
        <NavLink to="/overview" className={navClass} onClick={onNavigate}>
          <BarChart3 className="h-4 w-4" aria-hidden="true" />
          Overview
        </NavLink>
        <NavLink to="/transactions" className={navClass} onClick={onNavigate}>
          <ReceiptText className="h-4 w-4" aria-hidden="true" />
          Transactions
        </NavLink>
      </nav>

      <div className="mt-auto rounded-lg border border-slate-800/80 bg-slate-900/50 p-3 text-xs text-slate-400">
        <p className="font-medium text-slate-200">Ledger Mode</p>
        <p className="mt-1">Integer-cent accounting · UTC</p>
      </div>
    </>
  );
}

export function AppShell({ children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(getStoredTheme);
  const { pathname } = useLocation();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('metricflow-theme', theme);
    } catch {
      // Keep the theme active for this session if storage is unavailable.
    }
  }, [theme]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Mobile / Tablet Topbar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="text-sm font-semibold tracking-tight text-slate-100">
            MetricFlow
          </span>
        </div>
        <span className="text-xs text-slate-500">UTC Ledger</span>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col gap-6 overflow-y-auto border-r border-slate-800 bg-slate-950 p-4">
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:bg-slate-900 hover:text-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <NavContent
              onNavigate={() => setMobileOpen(false)}
              theme={theme}
              onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
            />
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:gap-6 lg:border-r lg:border-slate-800/80 lg:bg-slate-950/90 lg:p-4">
        <NavContent
          theme={theme}
          onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
        />
      </aside>

      <main className="flex-1 min-w-0 w-full p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}