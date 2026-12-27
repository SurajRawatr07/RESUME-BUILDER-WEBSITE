import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  FileText,
  Settings,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getInitials } from "@/lib/utils";

interface ProfileDropdownProps {
  onNavigateToProfile?: () => void;
  onNavigateToDashboard?: () => void;
  onNavigateToResumes?: () => void;
  onNavigateToEditor?: () => void;
  onNavigateToSettings?: () => void;
  triggerId?: string;
  className?: string;
}

export default function ProfileDropdown({
  onNavigateToProfile,
  onNavigateToResumes,
  onNavigateToSettings,
  triggerId = "profile-dropdown-trigger",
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
      className={`relative inline-flex items-center text-left select-none ${className}`}
    >
      {/* Icon-Only Circular Profile Avatar Trigger */}
      <button
        type="button"
        id={triggerId}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="relative inline-flex items-center justify-center w-[30px] h-[30px] lg:w-8 lg:h-8 rounded-full overflow-hidden font-semibold text-[11px] tracking-tight bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 ring-1 ring-black/[0.1] dark:ring-white/[0.18] hover:ring-2 hover:ring-neutral-900/25 dark:hover:ring-white/35 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer shrink-0"
      >
        {user.avatar ? (
          <img
            src={user.avatar}
            alt="User profile"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span>{initials}</span>
        )}
      </button>

      {/* Compact Polished Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="menu"
            aria-label="User account options"
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="absolute right-0 top-full mt-2.5 w-52 max-w-[calc(100vw-24px)] rounded-xl bg-white dark:bg-[#171717] border border-slate-200/90 dark:border-neutral-800 shadow-xl shadow-black/[0.08] dark:shadow-black/40 z-50 overflow-hidden"
          >
            {/* Menu Items: My Profile, My Resumes, Account Settings */}
            <div className="p-1.5 space-y-0.5">
              <button
                type="button"
                role="menuitem"
                id="menu-item-profile"
                onClick={() => handleGo("/profile", onNavigateToProfile)}
                className="w-full flex items-center gap-2.5 px-3 py-2 min-h-[40px] text-[13.5px] font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg transition-colors text-left cursor-pointer"
              >
                <User className="w-4 h-4 text-slate-500 dark:text-neutral-400 shrink-0" />
                <span>My Profile</span>
              </button>

              <button
                type="button"
                role="menuitem"
                id="menu-item-my-resumes"
                onClick={() => handleGo("/resumes", onNavigateToResumes)}
                className="w-full flex items-center gap-2.5 px-3 py-2 min-h-[40px] text-[13.5px] font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg transition-colors text-left cursor-pointer"
              >
                <FileText className="w-4 h-4 text-slate-500 dark:text-neutral-400 shrink-0" />
                <span>My Resumes</span>
              </button>

              <button
                type="button"
                role="menuitem"
                id="menu-item-settings"
                onClick={() => handleGo("/settings", onNavigateToSettings)}
                className="w-full flex items-center gap-2.5 px-3 py-2 min-h-[40px] text-[13.5px] font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-lg transition-colors text-left cursor-pointer"
              >
                <Settings className="w-4 h-4 text-slate-500 dark:text-neutral-400 shrink-0" />
                <span>Account Settings</span>
              </button>
            </div>

            {/* Logout */}
            <div className="p-1.5 border-t border-slate-100 dark:border-neutral-800">
              <button
                type="button"
                role="menuitem"
                id="menu-item-logout"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 min-h-[40px] text-[13.5px] font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors text-left cursor-pointer"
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
