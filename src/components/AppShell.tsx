import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Apple,
  BarChart3,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanLine,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { BrandMark } from './BrandMark.tsx';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/inspect', label: 'New Inspection', icon: ScanLine },
  { to: '/nutrition', label: 'Nutrition Analyzer', icon: Apple },
  { to: '/history', label: 'Inspection History', icon: History },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/inspect': 'New Inspection',
  '/nutrition': 'Nutrition Analyzer',
  '/history': 'Inspection History',
  '/analytics': 'Analytics',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Workspace';

  const handleLogout = async () => {
    await logout();
    notify('You have signed out.', 'info');
    navigate('/');
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Workspace navigation" className="flex flex-col gap-1 px-3">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-[#166534] text-white'
                : 'text-[#4B5A50] hover:bg-[#EDF2EA] hover:text-[#1F2937]'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8FAF7] text-[#1F2937] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E2E8E0] bg-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex h-16 items-center border-b border-[#E2E8E0] px-5">
          <Link to="/" aria-label="FreshVision AI Home">
            <BrandMark />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto py-5">{renderNavLinks()}</div>

        <div className="border-t border-[#E2E8E0] p-4">
          <div className="mb-3 px-2">
            <p className="truncate text-sm font-semibold text-[#1F2937]">{user?.name || 'Inspector'}</p>
            <p className="truncate text-xs text-[#526058]">
              {user?.email || ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#526058] transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#1F2937]/40"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-72 max-w-[82vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-[#E2E8E0] px-5">
              <BrandMark />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#526058] hover:bg-[#F8FAF7]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-5">
              {renderNavLinks(() => setMobileOpen(false))}
            </div>
            <div className="border-t border-[#E2E8E0] p-4">
              <p className="mb-2 truncate px-2 text-sm font-semibold text-[#1F2937]">
                {user?.name}
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#526058] hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8E0] bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-[#4B5A50] hover:bg-[#F8FAF7] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-[#526058] sm:inline">Workspace</span>
              <span className="hidden text-[#CBD5CB] sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="truncate font-display text-base font-semibold text-[#1F2937]">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {location.pathname !== '/inspect' && location.pathname !== '/dashboard' && (
              <Link
                to="/inspect"
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#166534] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] sm:px-4"
              >
                <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sm:hidden">New Scan</span>
                <span className="hidden sm:inline">Start New Inspection</span>
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
