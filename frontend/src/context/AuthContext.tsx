/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useContext, ReactNode, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import type { User, UserRole } from "@/types";

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, userData: User) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate();
  const location=useLocation();
  const queryClient=useQueryClient();

  const [token, setToken] = useState<string | null>(() => {
    if (typeof window !== "undefined") return localStorage.getItem("token");
    return null;
  });

  const [user, setUser] = useState<User | null>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("user");
      try { return stored ? JSON.parse(stored) : null; } catch { return null; }
    }
    return null;
  });

  const login = useCallback((newToken: string, userData: User) => {
    queryClient.clear();
    localStorage.setItem("token", newToken);
    localStorage.setItem("user", JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);

    const dashboardRoutes: Record<UserRole, string> = {
      landlord: "/landlord/dashboard",
      tenant: "/tenant/dashboard",
      admin: "/admin/dashboard",
    };
    const destination = new URLSearchParams(location.search).get("returnTo");
    // Only permit internal public property paths, never external redirects.
    if (destination && /^\/properties(?:\/[^/?#]+)?(?:\?[^#]*)?$/.test(destination) && !destination.includes("\\")) navigate(destination);
    else navigate(dashboardRoutes[userData.role] || "/");
  }, [navigate,location.search,queryClient]);

  const logout = useCallback(() => {
    queryClient.clear();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
    navigate("/login");
  }, [navigate,queryClient]);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: Boolean(token && user) }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
