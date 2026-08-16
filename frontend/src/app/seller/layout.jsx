"use client";

import PrivateRoute from "@/components/PrivateRoute";
import DashboardLayout from "@/components/DashboardLayout";

const links = [
  { to: "/seller", label: "Overview" },
  { to: "/seller/store", label: "Store Settings" },
  { to: "/seller/products", label: "Products" },
  { to: "/seller/products/new", label: "Add Product" },
  { to: "/seller/orders", label: "Orders" },
  { to: "/seller/coupons", label: "Coupons" },
  { to: "/seller/analytics", label: "Analytics" },
];

export default function SellerLayout({ children }) {
  return (
    <PrivateRoute roles={["SELLER"]}>
      <DashboardLayout title="Seller Dashboard" links={links}>
        {children}
      </DashboardLayout>
    </PrivateRoute>
  );
}
