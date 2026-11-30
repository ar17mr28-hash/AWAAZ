import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, KeyRound, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const { login, enterGuestDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate(user.role === 'CITIZEN' ? '/dashboard' : '/admin', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const quickFillAndLogin = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(demoEmail, demoPassword);
      navigate(user.role === 'CITIZEN' ? '/dashboard' : '/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuestDemo = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await enterGuestDemo('en');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start guest demo');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-7">
        <h1 className="text-2xl font-extrabold text-[#101B35]">Sign in to AWAAZ</h1>
        <p className="mt-1 text-sm text-slate-600">
          Access the Citizen Grievance Portal or Civic Administrator Console.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1 block text-xs font-semibold">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="citizen@awaaz.demo"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#315EFB] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1 block text-xs font-semibold">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#315EFB] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#315EFB] py-3 text-sm font-bold text-white hover:bg-[#254EE0] disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-4 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGuestDemo}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 text-sm font-semibold text-[#101B35] hover:bg-slate-100"
          >
            Continue as Guest Citizen (Instant Demo)
          </button>
        </div>

        <p className="mt-5 text-center text-xs text-slate-600">
          Don’t have an account?{' '}
          <Link to="/register" className="font-semibold text-[#315EFB] hover:underline">
            Register as Citizen
          </Link>
        </p>
      </div>

      {/* Seeded Hackathon Demo Accounts */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-[#101B35] p-6 text-white sm:p-8 lg:col-span-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-300">
          <KeyRound className="h-4 w-4" />
          Hackathon Demo Credentials
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          Use one-click demo sign-in below to test the full Citizen → Admin → Citizen timeline
          journey immediately.
        </p>

        <div className="space-y-3 pt-2">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-bold">
                <UserCheck className="h-4 w-4 text-blue-300" />
                Seeded Citizen
              </span>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void quickFillAndLogin('citizen@awaaz.demo', 'Citizen@123')}
                className="rounded-lg bg-[#315EFB] px-3 py-1 text-xs font-semibold hover:bg-[#254EE0]"
              >
                One-Click Login
              </button>
            </div>
            <p className="mt-1.5 font-mono text-xs text-slate-300">
              citizen@awaaz.demo / Citizen@123
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-bold">
                <Shield className="h-4 w-4 text-emerald-300" />
                Civic Administrator
              </span>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void quickFillAndLogin('admin@awaaz.demo', 'Admin@123')}
                className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold hover:bg-emerald-700"
              >
                One-Click Login
              </button>
            </div>
            <p className="mt-1.5 font-mono text-xs text-slate-300">
              admin@awaaz.demo / Admin@123
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-bold">
                <Shield className="h-4 w-4 text-amber-300" />
                Department Officer
              </span>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void quickFillAndLogin('officer@awaaz.demo', 'Officer@123')}
                className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-semibold hover:bg-amber-700"
              >
                One-Click Login
              </button>
            </div>
            <p className="mt-1.5 font-mono text-xs text-slate-300">
              officer@awaaz.demo / Officer@123
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
