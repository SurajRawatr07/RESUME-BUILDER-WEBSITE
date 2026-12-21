import React, { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  Menu,
  X,
  Home,
  FileText,
  LayoutTemplate,
  User,
  Settings,
  LogOut,
  Plus,
} from "lucide-react";
import BrandWordmark from "@/components/ui/BrandWordmark";
import ThemeToggle from "@/components/ui/ThemeToggle";
import ProfileDropdown from "@/components/ui/ProfileDropdown";
import { useAuth } from "@/hooks/useAuth";

interface AuthenticatedNavbarProps {
  onCreateResume?: () => void;
}

const NAV_ITEMS = [
  { label: "Home", to: "/", icon: Home, end: true },
  { label: "My Resumes", to: "/resumes", icon: FileText, end: false },
  { label: "Templates", to: "/templates", icon: LayoutTemplate, end: false },
];

export default function AuthenticatedNavbar({
  onCreateResume,
}: AuthenticatedNavbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate("/", { replace: true });
  };

  const handleMobileCreate = () => {
    setMobileMenuOpen(false);
    if (onCreateResume) {
      onCreateResume();
    } else {
      navigate("/templates");
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-neutral-800 bg-white/95 dark:bg-[#111111]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand Wordmark */}
        <div className="flex items-center gap-6 min-w-0">
          <BrandWordmark
            size="md"
            onClick={() => navigate("/")}
            ariaLabel="Resume Craft Home"
          />

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? "bg-slate-100 dark:bg-neutral-800 text-slate-900 dark:text-white font-semibold"
                      : "text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-neutral-900"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right: Theme Toggle, Profile Dropdown, Mobile Menu Trigger */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <ThemeToggle />
          <ProfileDropdown />

          <button
            type="button"
            id="auth-mobile-menu-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="auth-mobile-nav-drawer"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="auth-mobile-nav-drawer"
          className="md:hidden border-t border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#111111] px-4 py-4 space-y-4 shadow-lg"
        >
          {user && (
            <div className="pb-3 border-b border-slate-100 dark:border-neutral-800">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {user.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                {user.email}
              </p>
            </div>
          )}

          <nav aria-label="Mobile navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-3 min-h-[44px] rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-slate-100 dark:bg-neutral-800 text-slate-900 dark:text-white font-semibold"
                        : "text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-900"
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-3 min-h-[44px] rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-slate-100 dark:bg-neutral-800 text-slate-900 dark:text-white font-semibold"
                    : "text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-900"
                }`
              }
            >
              <User className="w-4 h-4 shrink-0" />
              <span>My Profile</span>
            </NavLink>

            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-3 min-h-[44px] rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-slate-100 dark:bg-neutral-800 text-slate-900 dark:text-white font-semibold"
                    : "text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-900"
                }`
              }
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Account Settings</span>
            </NavLink>
          </nav>

          <div className="pt-3 border-t border-slate-100 dark:border-neutral-800 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleMobileCreate}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Resume</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-sm font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
