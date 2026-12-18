import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { extractApiError, updatePassword, updateProfile } from '../services/api.ts';

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [role, setRole] = useState(user?.role ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNew, setConfirmNew] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [notifications, setNotifications] = useState({
    spoilageAlerts: user?.notifications?.spoilageAlerts ?? true,
    weeklyDigest: user?.notifications?.weeklyDigest ?? true,
    reportReady: user?.notifications?.reportReady ?? true,
  });

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await updateProfile({ name, email, role, notifications });
      setUser(res.user);
      notify('Profile preferences saved.', 'success');
    } catch (err) {
      notify(extractApiError(err, 'Could not update profile.'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleNotification = async (key: keyof typeof notifications) => {
    const next = { ...notifications, [key]: !notifications[key] };
    setNotifications(next);
    try {
      const res = await updateProfile({ notifications: next });
      setUser(res.user);
    } catch (err) {
      notify(extractApiError(err, 'Could not save notification preference.'), 'error');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      notify('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmNew) {
      notify('New passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await updatePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNew('');
      notify('Password updated successfully.', 'success');
    } catch (err) {
      notify(extractApiError(err, 'Could not update password.'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F2937]">
          Account Settings
        </h2>
        <p className="mt-1 text-sm text-[#526058]">
          Manage your inspector profile, notification preferences, and account security.
        </p>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSaveProfile} className="rounded-xl border border-[#E2E8E0] bg-white p-6">
        <h3 className="font-display text-base font-semibold text-[#1F2937]">Profile Information</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-name" className="mb-1.5 block text-xs font-medium text-[#1F2937]">
              Full Name
            </label>
            <input
              id="set-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD1] px-3 py-2 text-sm outline-none focus:border-[#166534]"
            />
          </div>
          <div>
            <label htmlFor="set-email" className="mb-1.5 block text-xs font-medium text-[#1F2937]">
              Email Address
            </label>
            <input
              id="set-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD1] px-3 py-2 text-sm outline-none focus:border-[#166534]"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-role" className="mb-1.5 block text-xs font-medium text-[#1F2937]">
              Role / Title
            </label>
            <input
              id="set-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD1] px-3 py-2 text-sm outline-none focus:border-[#166534]"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>

      {/* Notification Preferences */}
      <div className="rounded-xl border border-[#E2E8E0] bg-white p-6">
        <h3 className="font-display text-base font-semibold text-[#1F2937]">
          Notification Preferences
        </h3>
        <div className="mt-4 divide-y divide-[#EDF2EA]">
          {[
            {
              key: 'spoilageAlerts' as const,
              title: 'Spoilage Alerts',
              desc: 'Flag inspections classified as Rotten for immediate quarantine review.',
            },
            {
              key: 'weeklyDigest' as const,
              title: 'Weekly Quality Digest',
              desc: 'Summary of freshness ratios and most frequently scanned produce.',
            },
            {
              key: 'reportReady' as const,
              title: 'Report Export Confirmation',
              desc: 'Show notifications whenever PDF or CSV reports finish generating.',
            },
          ].map((item) => (
            <label key={item.key} className="flex cursor-pointer items-start justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-medium text-[#1F2937]">{item.title}</p>
                <p className="text-xs text-[#526058]">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={notifications[item.key]}
                onChange={() => void handleToggleNotification(item.key)}
                className="mt-1 h-4 w-4 shrink-0 rounded accent-[#166534]"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Password Form */}
      <form onSubmit={handleChangePassword} className="rounded-xl border border-[#E2E8E0] bg-white p-6">
        <h3 className="font-display text-base font-semibold text-[#1F2937]">Change Password</h3>
        {user?.isDemo ? (
          <p className="mt-2 text-xs text-[#526058]">
            You are currently viewing the shared demo workspace. Create a personal account to configure a custom password.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="pw-curr" className="mb-1.5 block text-xs font-medium text-[#1F2937]">
                Current Password
              </label>
              <input
                id="pw-curr"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD1] px-3 py-2 text-sm outline-none focus:border-[#166534]"
              />
            </div>
            <div>
              <label htmlFor="pw-new" className="mb-1.5 block text-xs font-medium text-[#1F2937]">
                New Password
              </label>
              <input
                id="pw-new"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD1] px-3 py-2 text-sm outline-none focus:border-[#166534]"
              />
            </div>
            <div>
              <label htmlFor="pw-confirm" className="mb-1.5 block text-xs font-medium text-[#1F2937]">
                Confirm New Password
              </label>
              <input
                id="pw-confirm"
                type="password"
                value={confirmNew}
                onChange={(e) => setConfirmNew(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD1] px-3 py-2 text-sm outline-none focus:border-[#166534]"
              />
            </div>
            <div className="flex justify-end sm:col-span-2">
              <button
                type="submit"
                disabled={savingPassword}
                className="rounded-lg border border-[#D4DDD1] bg-[#F8FAF7] px-4 py-2 text-xs font-semibold text-[#1F2937] hover:bg-[#EDF2EA] disabled:opacity-60"
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Sign Out */}
      <div className="flex items-center justify-between rounded-xl border border-[#E2E8E0] bg-white px-6 py-4">
        <div>
          <p className="text-sm font-semibold text-[#1F2937]">Sign Out</p>
          <p className="text-xs text-[#526058]">End your active session on this browser.</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
