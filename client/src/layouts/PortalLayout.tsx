import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  PlusCircle,
  Shield,
  UserCircle2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const CITIZEN_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/report', label: 'Report Issue', icon: PlusCircle },
  { to: '/complaints', label: 'My Complaints', icon: ClipboardList },
  { to: '/profile', label: 'Profile', icon: UserCircle2 },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Command Center', icon: LayoutDashboard, end: true },
  { to: '/admin/complaints', label: 'All Grievances', icon: ClipboardList },
  { to: '/admin/analytics', label: 'Analytics & Clusters', icon: BarChart3 },
  { to: '/admin/departments', label: 'Departments', icon: Building2 },
];

export function PortalLayout({ mode }: { mode: 'citizen' | 'admin' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = mode === 'admin' ? ADMIN_NAV : CITIZEN_NAV;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-[#F5F7FC] text-[#101B35]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-[#101B35] text-white lg:flex">
        <div className="flex items-center gap-2.5 border-b border-white/10 px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#315EFB] text-white">
              {mode === 'admin' ? (
                <Shield className="h-5 w-5" />
              ) : (
                <Mic className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="text-base font-bold tracking-tight">AWAAZ</div>
              <div className="text-[11px] text-slate-300">
                {mode === 'admin' ? 'Civic Operations Console' : 'Citizen Portal'}
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#315EFB] text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 p-3">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
            <span className="mt-1.5 inline-block rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200">
              {user?.role.replace('_', ' ')}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-[#101B35] text-white">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
              <span className="font-bold">AWAAZ {mode === 'admin' ? 'Admin' : 'Citizen'}</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 px-3 py-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        isActive ? 'bg-[#315EFB] text-white' : 'text-slate-300'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <div className="border-t border-white/10 p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="shrink-0 rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-sm font-semibold text-[#101B35]">
              {mode === 'admin' ? 'Admin Console' : 'Citizen Portal'}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {mode === 'citizen' && (
              <Link
                to="/report"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#315EFB] px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#254EE0]"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Report</span>
              </Link>
            )}
            <Link
              to="/"
              className="whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Home
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <DemoNoticeBanner compact />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
