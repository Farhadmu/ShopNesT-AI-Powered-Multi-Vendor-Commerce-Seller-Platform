"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      if (user?.role === "ADMIN") router.push("/admin");
      else if (user?.role === "SELLER") router.push("/seller");
      else router.push("/");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto px-4 py-16">
      <h1 className="text-xl font-bold mb-1 text-center">Welcome back</h1>
      <p className="text-sm text-gray-500 text-center mb-6">Login to your ShopNest account</p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input required type="email" placeholder="Email" className="input"
          value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
        <input required type="password" placeholder="Password" className="input"
          value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-50">
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs text-gray-400">
        <div className="flex-1 h-px bg-gray-200" /> OR <div className="flex-1 h-px bg-gray-200" />
      </div>
      <button onClick={loginWithGoogle} className="btn-secondary w-full text-sm">
        Continue with Google
      </button>

      <p className="text-sm text-center mt-4 text-gray-500">
        Don&apos;t have an account? <Link href="/register" className="text-brand-600 font-medium">Register</Link>
      </p>

      <div className="mt-6 text-xs text-gray-400 border-t pt-4">
        Demo accounts (after running <code>npm run seed</code> in the backend, then signing up through the app
        with these emails so better-auth creates a real login):
        <br />admin@shopnest.dev
        <br />seller@shopnest.dev
        <br />customer@shopnest.dev
      </div>
    </div>
  );
}
