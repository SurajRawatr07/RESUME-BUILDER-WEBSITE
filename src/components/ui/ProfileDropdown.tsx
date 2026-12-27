import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  FileText,
  Settings,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getInitials } from "@/lib/utils";

interface ProfileDropdownProps {
  onNavigateToProfile?: () => void;
  onNavigateToDashboard?: () => void;
  onNavigateToResumes?: () => void;
  onNavigateToEditor?: () => void;
  onNavigateToSettings?: () => void;
  className?: string;
}

export default function ProfileDropdown({
  onNavigateToProfile,
  onNavigateToResumes,
  onNavigateToSettings,
  className = "",
}: ProfileDropdownProps) {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!isAuthenticated || !user) {
    return null;
  }

  const initials = getInitials(user.name);

  const handleGo = (fallbackPath: string, callback?: () => void) => {
    setIsOpen(false);
    if (callback) {
      callback();
    } else {
      navigate(fallbackPath);
    }
  };

  const handleLogout = async () => {
    setIsOpen(false);
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div
      ref={dropdownRef}
      className={`relative inline-block text-left select-none ${className}`}
    >
      {/* Profile Trigger Button */}
      <button
        type="button"
        id="profile-dropdown-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={`Account menu for ${user.name}`}
        className="inline-flex items-center gap-1.5 pl-1 pr-2 py-1 h-[38px] sm:h-[40px] rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white/80 dark:bg-neutral-900/80 hover:bg-slate-50 dark:hover:bg-neutral-800/90 hover:border-black/[0.14] dark:hover:border-white/[0.18] shadow-2xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer shrink-0"
      >
        <div className="w-7 h-7 sm:w-[30px] sm:h-[30px] rounded-full overflow-hidden flex items-center justify-center font-semibold text-[11px] tracking-tight bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 ring-1 ring-black/[0.06] dark:ring-white/[0.12] shrink-0">
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span>{initials}</span>
          )}
        </div>

        <span className="hidden sm:inline-block text-[13.5px] font-medium leading-none text-slate-800 dark:text-neutral-100 max-w-[104px] truncate whitespace-nowrap">
          {user.name}
        </span>

        <ChevronDown
          className={`w-3 h-3 text-slate-400 dark:text-neutral-500 transition-transform duration-200 shrink-0 ${
            isOpen ? "rotate-180" : "rotate-0"
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="menu"
            aria-label="User account options"
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-24px)] rounded-xl bg-white dark:bg-[#171717] border border-slate-200/90 dark:border-neutral-800 shadow-xl shadow-black/[0.08] dark:shadow-black/40 z-50 overflow-hidden"
          >
            {/* User Header */}
            <div className="px-3.5 py-3 border-b border-slate-100 dark:border-neutral-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center font-semibold text-xs bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 ring-1 ring-black/[0.06] dark:ring-white/[0.12] shrink-0">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold text-slate-900 dark:text-white truncate leading-snug">
                    {user.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                    {user.email}
                  </p>
                </div>
              </div>
            </div>

            {/* Menu Items: 1. My Profile, 2. My Resumes, 3. Account Settings */}
            <div className="p-1.5 space-y-0.5">
              <button
                type="button"
                role="menuitem"
                id="menu-item-profile"
                onClick={() => handleGo("/profile", onNavigateToProfile)}
                className="w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg transition-colors text-left cursor-pointer"
              >
                <User className="w-4 h-4 text-slate-500 dark:text-neutral-400 shrink-0" />
                <span>My Profile</span>
              </button>

              <button
                type="button"
                role="menuitem"
                id="menu-item-my-resumes"
                onClick={() => handleGo("/resumes", onNavigateToResumes)}
                className="w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg transition-colors text-left cursor-pointer"
              >
                <FileText className="w-4 h-4 text-slate-500 dark:text-neutral-400 shrink-0" />
                <span>My Resumes</span>
              </button>

              <button
                type="button"
                role="menuitem"
                id="menu-item-settings"
                onClick={() => handleGo("/settings", onNavigateToSettings)}
                className="w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg transition-colors text-left cursor-pointer"
              >
                <Settings className="w-4 h-4 text-slate-500 dark:text-neutral-400 shrink-0" />
                <span>Account Settings</span>
              </button>
            </div>

            {/* 4. Logout */}
            <div className="p-1.5 border-t border-slate-100 dark:border-neutral-800">
              <button
                type="button"
                role="menuitem"
                id="menu-item-logout"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors text-left cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
