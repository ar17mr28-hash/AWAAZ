import { useAuth } from '../contexts/AuthContext';

export function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <h1 className="text-2xl font-bold text-[#101B35]">Citizen Profile</h1>
      <p className="mt-1 text-sm text-slate-500">
        Your AWAAZ account details and default reporting preferences.
      </p>

      <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-6 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-semibold text-slate-500">Name</dt>
          <dd className="mt-1 font-semibold text-[#101B35]">{user?.name}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-slate-500">Email</dt>
          <dd className="mt-1 font-medium text-[#101B35]">{user?.email}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-slate-500">Role</dt>
          <dd className="mt-1 font-medium text-[#101B35]">{user?.role}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-slate-500">City</dt>
          <dd className="mt-1 font-medium text-[#101B35]">{user?.city || 'Not set'}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-slate-500">Preferred Language</dt>
          <dd className="mt-1 font-medium uppercase text-[#101B35]">
            {user?.preferredLang}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-slate-500">Account Type</dt>
          <dd className="mt-1 font-medium text-[#101B35]">
            {user?.isGuest ? 'Guest Demo Session' : 'Registered Demo Account'}
          </dd>
        </div>
      </dl>
    </div>
  );
}
