import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, Mic, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import type { SupportedLanguage } from '../types';

export function PublicLayout() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const portalHref =
    user?.role === 'ADMIN' || user?.role === 'DEPARTMENT_OFFICER'
      ? '/admin'
      : '/dashboard';

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FC] text-[#101B35]">
      {/* Honest Demo System Top Ribbon */}
      <div className="bg-[#101B35] px-4 py-1.5 text-center text-xs text-slate-200">
        {t.demoDisclaimer}
      </div>

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#315EFB] text-white shadow-xs">
              <Mic className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-[#101B35]">
                AWAAZ
              </span>
              <span className="hidden text-xs font-medium text-slate-500 sm:block">
                Civic Grievance Platform
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-[#315EFB]' : 'text-slate-600 hover:text-[#101B35]'
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/how-it-works"
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-[#315EFB]' : 'text-slate-600 hover:text-[#101B35]'
                }`
              }
            >
              How It Works
            </NavLink>
            <NavLink
              to="/about"
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-[#315EFB]' : 'text-slate-600 hover:text-[#101B35]'
                }`
              }
            >
              About & Architecture
            </NavLink>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <select
              aria-label="Interface language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-[#101B35] focus:border-[#315EFB] focus:outline-none"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="mr">मराठी</option>
            </select>

            {user ? (
              <>
                <Link
                  to={portalHref}
                  className="rounded-xl bg-[#315EFB] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#254EE0]"
                >
                  Open {user.role === 'CITIZEN' ? 'Dashboard' : 'Admin Portal'}
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-[#101B35] hover:bg-slate-50"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-[#315EFB] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#254EE0]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label="Toggle navigation menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <Link to="/" onClick={() => setMobileOpen(false)} className="text-sm font-medium">
                Home
              </Link>
              <Link
                to="/how-it-works"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium"
              >
                How It Works
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium"
              >
                About & Architecture
              </Link>
              <div className="pt-1">
                <label htmlFor="mobile-lang-select" className="mb-1 block text-xs text-slate-500">
                  Language
                </label>
                <select
                  id="mobile-lang-select"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-[#101B35]"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी</option>
                  <option value="mr">मराठी</option>
                </select>
              </div>
              <div className="flex items-center gap-2 pt-2">
                {user ? (
                  <Link
                    to={portalHref}
                    onClick={() => setMobileOpen(false)}
                    className="w-full rounded-xl bg-[#315EFB] px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Open Workspace
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-center text-sm font-semibold"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-xl bg-[#315EFB] px-4 py-2 text-center text-sm font-semibold text-white"
                    >
                      Register
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-10 text-sm text-slate-600">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <div className="flex items-center gap-2 font-bold text-[#101B35]">
              <ShieldCheck className="h-4 w-4 text-[#315EFB]" />
              <span>AWAAZ — Your Voice. Your Rights. Your City.</span>
            </div>
            <p className="mt-1 max-w-xl text-xs text-slate-500">
              Hackathon prototype built for multilingual civic grievance drafting, AI-assisted
              triage, and trackable demonstration workflows. Not affiliated with any government
              agency.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-medium">
            <Link to="/how-it-works" className="hover:text-[#315EFB]">
              How It Works
            </Link>
            <Link to="/about" className="hover:text-[#315EFB]">
              Architecture & Ethics
            </Link>
            <Link to="/login" className="hover:text-[#315EFB]">
              Demo Credentials
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
