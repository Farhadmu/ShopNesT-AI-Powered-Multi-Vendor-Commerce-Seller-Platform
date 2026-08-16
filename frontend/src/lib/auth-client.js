import { createAuthClient } from "better-auth/react";

// Talks directly to the backend's better-auth handler (mounted at
// /api/auth/* on the Express server) — this is what replaces the old
// custom login/register/logout calls in AuthContext.
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_AUTH_URL || "http://localhost:5000",
});

export const { useSession, signIn, signUp, signOut } = authClient;
