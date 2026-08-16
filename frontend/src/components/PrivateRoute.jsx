"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

// Wrap any page's content with <PrivateRoute roles={[...]}> to gate it behind
// login + an optional role check, same as the old react-router PrivateRoute.
const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
    } else if (roles && !roles.includes(user.role)) {
      router.replace("/");
    }
  }, [user, loading, roles, router]);

  if (loading || !user || (roles && !roles.includes(user.role))) {
    return <div className="text-center py-20 text-gray-400">Loading...</div>;
  }

  return children;
};

export default PrivateRoute;
