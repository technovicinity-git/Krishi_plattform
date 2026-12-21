import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/current-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { getUnreadCount } from "@/lib/notifications/read";

export const metadata: Metadata = {
  title: "Hadiana Console",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  const db = createAdminClient();

  const [{ count: kyc }, { count: deposits }, { count: stewards }, { count: sales }, { count: withdrawals }, unread, { count: orphanPayments }, { count: payDue }] = await Promise.all([
    db.from("kyc_profiles").select("*", { count: "exact", head: true }).eq("status", "pending"),
    db.from("deposits").select("*", { count: "exact", head: true }).eq("status", "pending"),
    db
      .from("users")
      .select("*", { count: "exact", head: true })
      .eq("role", "steward")
      .eq("steward_approval_status", "pending"),
    db
      .from("investment_sales")
      .select("*", { count: "exact", head: true })
      .eq("status", "remittance_submitted"),
    db
      .from("withdrawal_requests")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    getUnreadCount(admin.id),
    // Paid online but no deposit was recorded: only visible under Deposits → Online payments.
    db.from("online_payments").select("*", { count: "exact", head: true }).eq("status", "paid").is("deposit_id", null),
    // Steward monthly pay months that have ended and are not sent yet.
    db.from("steward_monthly_pay_due").select("*", { count: "exact", head: true }),
  ]);

  return (
    <DashboardShell
      roleLabel="Admin"
      title="Hadiana Console"
      subtitle="Internal operations"
      user={{ fullName: admin.fullName ?? "Admin", phone: admin.email }}
      menuItems={[
        { label: "View public site", href: "/" },
        { label: "KYC Queue", href: "/hadiana-console/kyc" },
        { label: "Audit Log", href: "/hadiana-console/audit" },
        { label: "Settings", href: "/hadiana-console/settings" },
      ]}
      headerActions={
        <NotificationBell initialUnread={unread} allHref="/hadiana-console/notifications" localized={false} />
      }
      logoutEndpoint="/api/admin/auth/logout"
      logoutRedirect="/hadiana-console/login"
      labels={{
        signOut: "Sign out",
        signingOut: "Signing out...",
        home: "Hadiana Console",
        brand: "Hadiana",
      }}
      sections={[
        {
          label: "Overview",
          items: [{ label: "Dashboard", href: "/hadiana-console", icon: "home", exact: true }],
        },
        {
          label: "Review",
          items: [
            { label: "KYC Queue", href: "/hadiana-console/kyc", icon: "shield", badge: kyc ?? 0 },
            { label: "Deposits", href: "/hadiana-console/deposits", icon: "coins", badge: (deposits ?? 0) + (orphanPayments ?? 0) },
            { label: "Batches", href: "/hadiana-console/investments", icon: "briefcase" },
            { label: "Sales", href: "/hadiana-console/sales", icon: "tag", badge: sales ?? 0 },
            { label: "Withdrawals", href: "/hadiana-console/withdrawals", icon: "wallet", badge: withdrawals ?? 0 },
            { label: "Supervisor pay", href: "/hadiana-console/steward-pay", icon: "coins", badge: payDue ?? 0 },
            { label: "Transactions", href: "/hadiana-console/transactions", icon: "coins" },
          ],
        },
        {
          label: "People",
          items: [
            { label: "Investors", href: "/hadiana-console/investors", icon: "briefcase" },
            { label: "Supervisors", href: "/hadiana-console/stewards", icon: "users", badge: stewards ?? 0 },
            { label: "Farmers", href: "/hadiana-console/farmers", icon: "leaf" },
            { label: "Reviews", href: "/hadiana-console/reviews", icon: "inbox" },
          ],
        },
        {
          label: "Catalogue",
          items: [
            { label: "Plans", href: "/hadiana-console/plans", icon: "clipboard" },
            { label: "Categories", href: "/hadiana-console/categories", icon: "tag" },
            { label: "Locations", href: "/hadiana-console/locations", icon: "map" },
          ],
        },
        {
          label: "CMS",
          items: [
            { label: "Branding", href: "/hadiana-console/cms/branding", icon: "edit" },
            { label: "Home", href: "/hadiana-console/cms/home", icon: "home" },
            { label: "How it works", href: "/hadiana-console/cms/how-it-works", icon: "clipboard" },
            { label: "Supervisors page", href: "/hadiana-console/cms/stewards", icon: "users" },
            { label: "About", href: "/hadiana-console/cms/about", icon: "inbox" },
            { label: "Privacy Policy", href: "/hadiana-console/cms/privacy", icon: "shield" },
            { label: "Terms", href: "/hadiana-console/cms/terms", icon: "shield" },
          ],
        },
        {
          label: "System",
          items: [
            { label: "Notifications", href: "/hadiana-console/notifications", icon: "bell", badge: unread, exact: true },
            { label: "Send notification", href: "/hadiana-console/notifications/send", icon: "inbox" },
            { label: "Audit Log", href: "/hadiana-console/audit", icon: "history" },
            { label: "Settings", href: "/hadiana-console/settings", icon: "settings" },
          ],
        },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
