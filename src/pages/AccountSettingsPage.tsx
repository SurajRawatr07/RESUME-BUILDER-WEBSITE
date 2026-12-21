import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon,
  LogOut,
  Shield,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/context/ThemeContext";
import { TEMPLATES } from "@/components/templates/registry";
import { userPreferencesStorage } from "@/lib/storage";
import { TemplateType } from "@/types/resume";
import AuthenticatedNavbar from "@/components/layout/AuthenticatedNavbar";

export default function AccountSettingsPage() {
  const { user, changePassword, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [defaultTemplate, setDefaultTemplate] = useState<TemplateType>(
    () => userPreferencesStorage.getLastSelectedTemplate() || "frontend"
  );
  const [prefSaved, setPrefSaved] = useState(false);

  // Change Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  if (!user) return null;

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "Local Workspace";

  const handleDefaultTemplateChange = (templateId: TemplateType) => {
    setDefaultTemplate(templateId);
    userPreferencesStorage.setLastSelectedTemplate(templateId);
    setPrefSaved(true);
    setTimeout(() => setPrefSaved(false), 2500);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordFeedback({
        type: "error",
        message: "Please complete all password fields.",
      });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordFeedback({
        type: "error",
        message: "New password must be at least 6 characters long.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: "error",
        message: "New password and confirmation do not match.",
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await changePassword(currentPassword, newPassword);
      if (res.success) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordFeedback({
          type: "success",
          message: res.message || "Password updated successfully.",
        });
      } else {
        setPasswordFeedback({
          type: "error",
          message: res.message || "Unable to update password.",
        });
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-[#111111] text-slate-900 dark:text-white">
      <AuthenticatedNavbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Account Settings
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-neutral-400 mt-1">
            Manage your account information, password, and workspace preferences.
          </p>
        </div>

        {/* 1. Account Information */}
        <section className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Account Information
              </h2>
              <p className="text-sm text-slate-500 dark:text-neutral-400 mt-0.5">
                Core identity details linked to your Resume Craft account.
              </p>
            </div>
            <Link
              to="/profile"
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
            >
              Edit Profile Details
            </Link>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-neutral-800 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Full Name
              </dt>
              <dd className="text-slate-900 dark:text-white font-medium mt-1">
                {user.name}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Email Address
              </dt>
              <dd
                id="settings-email-display"
                className="text-slate-900 dark:text-white font-medium mt-1 break-all"
              >
                {user.email}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Created On
              </dt>
              <dd className="text-slate-900 dark:text-white font-medium mt-1 tabular-nums">
                {memberSince}
              </dd>
            </div>
          </dl>

          <div className="flex items-start gap-2.5 pt-3 border-t border-slate-100 dark:border-neutral-800 text-xs text-slate-500 dark:text-neutral-400">
            <Shield className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
            <span>
              Your account profile, hashed credentials, and saved resumes are stored locally in this browser&apos;s storage.
            </span>
          </div>
        </section>

        {/* 2. Change Password */}
        <section className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Change Password
            </h2>
            <p className="text-sm text-slate-500 dark:text-neutral-400 mt-0.5">
              Update the password used to sign in to this local account.
            </p>
          </div>

          {passwordFeedback && (
            <div
              role="status"
              className={`p-3.5 rounded-lg border flex items-start gap-2.5 text-sm ${
                passwordFeedback.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300"
                  : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/60 text-red-800 dark:text-red-300"
              }`}
            >
              {passwordFeedback.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{passwordFeedback.message}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
            <div>
              <label
                htmlFor="settings-current-password"
                className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
              >
                Current Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="settings-current-password"
                  type={showCurrent ? "text" : "password"}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full pl-10 pr-10 py-2.5 min-h-[42px] text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={showCurrent ? "Hide current password" : "Show current password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 cursor-pointer"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="settings-new-password"
                  className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
                >
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="settings-new-password"
                    type={showNew ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-10 py-2.5 min-h-[42px] text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((prev) => !prev)}
                    aria-label={showNew ? "Hide new password" : "Show new password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-confirm-password"
                  className="block text-sm font-semibold text-slate-700 dark:text-neutral-200 mb-1.5"
                >
                  Confirm New Password
                </label>
                <input
                  id="settings-confirm-password"
                  type={showNew ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600"
                />
              </div>
            </div>

            <button
              type="submit"
              id="settings-update-password-btn"
              disabled={isUpdatingPassword}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {isUpdatingPassword ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </form>
        </section>

        {/* 3. Workspace Preferences */}
        <section className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Preferences
            </h2>
            <p className="text-sm text-slate-500 dark:text-neutral-400 mt-0.5">
              Customize your appearance and default resume creation settings.
            </p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-neutral-800">
            {/* Theme Preference */}
            <div className="py-4 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Theme Appearance
                </p>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  Switch between light and dark interface themes.
                </p>
              </div>
              <button
                type="button"
                id="settings-theme-toggle-btn"
                onClick={toggleTheme}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[42px] rounded-lg border border-slate-300 dark:border-neutral-700 text-sm font-medium text-slate-800 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
              >
                {isDark ? (
                  <>
                    <Sun className="w-4 h-4" />
                    <span>Switch to Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4" />
                    <span>Switch to Dark Mode</span>
                  </>
                )}
              </button>
            </div>

            {/* Default Template */}
            <div className="py-4 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <label
                  htmlFor="settings-default-template"
                  className="text-sm font-semibold text-slate-900 dark:text-white"
                >
                  Default Resume Template
                </label>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  Pre-selected layout when creating a new resume.
                </p>
              </div>

              <div className="flex items-center gap-3">
                {prefSaved && (
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Saved
                  </span>
                )}
                <select
                  id="settings-default-template"
                  value={defaultTemplate}
                  onChange={(e) =>
                    handleDefaultTemplateChange(e.target.value as TemplateType)
                  }
                  className="px-3.5 py-2.5 min-h-[42px] text-sm rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600 cursor-pointer"
                >
                  {TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Session / Logout */}
        <section className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#171717] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Sign Out
            </h2>
            <p className="text-sm text-slate-500 dark:text-neutral-400 mt-0.5">
              End your active session on this device and return to the sign-in screen.
            </p>
          </div>
          <button
            type="button"
            id="settings-logout-btn"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-sm font-semibold transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </section>
      </main>
    </div>
  );
}
