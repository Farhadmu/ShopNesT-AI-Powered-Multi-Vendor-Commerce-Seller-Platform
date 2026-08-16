"use client";

import { createContext, useContext, useMemo } from "react";
import { useSession, signIn, signUp, signOut, authClient } from "@/lib/auth-client";
import api from "@/lib/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const { data: session, isPending, refetch } = useSession();

  const user = session?.user || null;
  const loading = isPending;

  const login = async (email, password) => {
    const { data, error } = await signIn.email({ email, password });
    if (error) throw { response: { data: { message: error.message } } };
    await refetch();
    return data?.user;
  };

  const register = async (name, email, password, role) => {
    const { data, error } = await signUp.email({ name, email, password, role });
    if (error) throw { response: { data: { message: error.message } } };
    await refetch();
    return data?.user;
  };

  const loginWithGoogle = async () => {
    await authClient.signIn.social({ provider: "google", callbackURL: "/" });
  };

  const logout = async () => {
    await signOut();
    await refetch();
  };

  // Update ShopNest-specific profile fields (phone, addresses) that
  // better-auth doesn't manage itself — see backend routes/authRoutes.js.
  const updateProfile = async (payload) => {
    const { data } = await api.patch("/auth/me", payload);
    await refetch();
    return data.data;
  };

  const value = useMemo(
    () => ({ user, loading, login, register, loginWithGoogle, logout, updateProfile }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
