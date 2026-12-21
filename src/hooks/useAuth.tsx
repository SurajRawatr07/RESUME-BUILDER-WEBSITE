/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { api, UserProfile } from "@/lib/api";
import { useResumeStore } from "@/stores/resumeStore";

export type { UserProfile };

export type AuthActionResult = {
  success: boolean;
  message?: string;
};

export type AuthContextType = {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthActionResult>;
  logout: () => Promise<void>;
  signup: (
    name: string,
    email: string,
    password: string,
    confirmPassword?: string
  ) => Promise<AuthActionResult>;
  updateProfile: (updatedData: Partial<UserProfile>) => Promise<AuthActionResult>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<AuthActionResult>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const checkSession = async () => {
    try {
      const res = await api.auth.getMe();
      if (res.success && res.user) {
        setUser(res.user);
        setIsAuthenticated(true);
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch (err) {
      console.error("[Auth] Failed to restore session:", err);
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const login = async (
    email: string,
    password: string
  ): Promise<AuthActionResult> => {
    try {
      const res = await api.auth.login({ email, password });
      if (res.success && res.user) {
        useResumeStore.getState().clearStoreOnLogout();
        setUser(res.user);
        setIsAuthenticated(true);
        return { success: true };
      }
      return {
        success: false,
        message: res.message || "Invalid credentials",
      };
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to sign in. Please check your credentials.";
      return {
        success: false,
        message,
      };
    }
  };

  const signup = async (
    name: string,
    email: string,
    password: string,
    confirmPassword?: string
  ): Promise<AuthActionResult> => {
    try {
      const res = await api.auth.register({
        name,
        email,
        password,
        confirmPassword,
      });
      if (res.success && res.user) {
        useResumeStore.getState().clearStoreOnLogout();
        setUser(res.user);
        setIsAuthenticated(true);
        return { success: true };
      }
      return {
        success: false,
        message: res.message || "Failed to create account.",
      };
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "An account with this email may already exist or input is invalid.";
      return {
        success: false,
        message,
      };
    }
  };

  const logout = async () => {
    try {
      await api.auth.logout();
    } finally {
      useResumeStore.getState().clearStoreOnLogout();
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  const updateProfile = async (
    updatedData: Partial<UserProfile>
  ): Promise<AuthActionResult> => {
    try {
      const res = await api.auth.updateProfile(updatedData);
      if (res.success && res.user) {
        setUser(res.user);
        return { success: true, message: res.message || "Profile updated successfully." };
      }
      return { success: false, message: "Could not update profile." };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update profile.";
      return { success: false, message };
    }
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<AuthActionResult> => {
    try {
      const res = await api.auth.changePassword({
        currentPassword,
        newPassword,
      });
      return {
        success: res.success,
        message: res.message || "Password updated successfully.",
      };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update password.";
      return { success: false, message };
    }
  };

  const refreshUser = async () => {
    try {
      const res = await api.auth.getMe();
      if (res.success && res.user) {
        setUser(res.user);
      }
    } catch (err) {
      console.warn("[Auth] Failed to refresh user profile:", err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        logout,
        signup,
        updateProfile,
        changePassword,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
