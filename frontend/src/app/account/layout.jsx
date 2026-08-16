"use client";

import PrivateRoute from "@/components/PrivateRoute";
import DashboardLayout from "@/components/DashboardLayout";

const links = [
  { to: "/account/orders", label: "My Orders" },
  { to: "/account/wishlist", label: "Wishlist" },
];

export default function AccountLayout({ children }) {
  return (
    <PrivateRoute roles={["CUSTOMER"]}>
      <DashboardLayout title="My Account" links={links}>
        {children}
      </DashboardLayout>
    </PrivateRoute>
  );
}
