import Link from "next/link";
import { requireAdmin } from "@/lib/admin/current-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { fixedOtp, showOtpOnScreen } from "@/lib/auth/dev-flags";
import { isSslcommerzEnabled, isSslcommerzSandbox } from "@/lib/payments/sslcommerz";
import { formatBDT } from "@/lib/utils";
import { DetailRow, PageHeader, Panel, StatusBadge, type BadgeTone } from "@/components/dashboard/ui";
import { ChangePasswordForm } from "@/components/account/ChangePasswordForm";
import { AdminNameForm } from "@/components/admin/AdminNameForm";

export const dynamic = "force-dynamic";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const PLAN_STATUS: Record<string, string> = {
  draft: "Draft",
  open: "Open",
  coming_soon: "Coming soon",
  fully_funded: "Fully funded",
  closed: "Closed",
};

function SettingLink({ href, title, hint }: { href: string; title: string; hint: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-4 rounded-xl border border-border-light px-4 py-3 transition-colors hover:border-brand hover:bg-cream"
    >
      <span className="flex flex-col gap-0.5">
        <span className="text-[13.5px] font-semibold text-ink">{title}</span>
        <span className="text-[12px] text-ink-muted">{hint}</span>
      </span>
      <span aria-hidden className="text-[16px] text-ink-muted">›</span>
    </Link>
  );
}

function Status({ tone, label, hint }: { tone: BadgeTone; label: string; hint: string }) {
  return (
    <span className="flex flex-col items-end gap-1">
      <StatusBadge tone={tone}>{label}</StatusBadge>
      <span className="max-w-[300px] text-[11.5px] font-normal text-ink-muted">{hint}</span>
    </span>
  );
}

export default async function AdminSettingsPage() {
  const me = await requireAdmin();
  const db = createAdminClient();

  const [{ data: attempts }, { data: plans }] = await Promise.all([
    me.email
      ? db
          .from("admin_login_attempts")
          .select("id, ip_address, succeeded, created_at")
          .eq("email", me.email.toLowerCase())
          .order("created_at", { ascending: false })
          .limit(10)
      : Promise.resolve({ data: [] as { id: string; ip_address: string | null; succeeded: boolean; created_at: string }[] }),
    db.from("investment_plans").select("id, name_en, status, steward_monthly_pay").order("name_en"),
  ]);

  const otp = fixedOtp();
  const otpOnScreen = showOtpOnScreen();
  const payOn = isSslcommerzEnabled();
  const sandbox = isSslcommerzSandbox();
  const siteUrl = process.env.APP_URL?.trim() || null;
  const activePlans = (plans ?? []).filter((p) => p.status !== "closed");
  const unpaidPlans = activePlans.filter((p) => !(Number(p.steward_monthly_pay) > 0)).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="System"
        title="Settings"
        description="Your admin account, and where each platform setting is changed."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <Panel title="Your account">
            <div className="flex flex-col gap-5">
              <AdminNameForm initial={me.fullName ?? ""} />
              <div>
                <DetailRow label="Email (used to sign in)" value={me.email ?? "—"} />
                <DetailRow label="Role" value="Admin" />
              </div>
            </div>
          </Panel>

          <Panel
            title="Change password"
            description="Signs you out on every other browser. This one stays signed in."
          >
            <ChangePasswordForm endpoint="/api/admin/account/password" admin />
          </Panel>

          <Panel title="Recent sign-ins" description="The last 10 sign-in attempts for your email.">
            {attempts && attempts.length > 0 ? (
              <ul className="flex flex-col divide-y divide-border-light">
                {attempts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="flex flex-col">
                      <span className="text-[13px] text-ink">{when(a.created_at)}</span>
                      <span className="font-mono text-[11.5px] text-ink-muted">{a.ip_address ?? "unknown IP"}</span>
                    </span>
                    <StatusBadge tone={a.succeeded ? "success" : "danger"}>
                      {a.succeeded ? "Signed in" : "Wrong password"}
                    </StatusBadge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-ink-muted">No sign-ins recorded yet.</p>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel title="Platform settings" description="Each setting lives on its own page.">
            <div className="flex flex-col gap-2.5">
              <SettingLink
                href="/hadiana-console/plans"
                title="Plans"
                hint="Prices, duration, returns and supervisor monthly pay (open a plan → Edit)"
              />
              <SettingLink href="/hadiana-console/categories" title="Categories" hint="Animal types shown on the plans page" />
              <SettingLink href="/hadiana-console/locations" title="Locations" hint="Divisions and districts for plans and farmers" />
              <SettingLink href="/hadiana-console/cms" title="Website content (CMS)" hint="Logos, favicon, page heroes, Privacy Policy and Terms" />
              <SettingLink href="/hadiana-console/notifications/send" title="Send notification" hint="Message investors, supervisors or farmers" />
              <SettingLink href="/hadiana-console/audit" title="Audit log" hint="Every admin action, with who and when" />
            </div>
          </Panel>

          <Panel
            title="Supervisor monthly pay by plan"
            description={
              unpaidPlans > 0
                ? `${unpaidPlans} active plan${unpaidPlans === 1 ? " has" : "s have"} no monthly pay set, so supervisors earn nothing monthly on ${unpaidPlans === 1 ? "it" : "them"}.`
                : "Set on each plan. Batches copy the rate when their farmer is assigned."
            }
          >
            {plans && plans.length > 0 ? (
              <ul className="flex flex-col divide-y divide-border-light">
                {plans.map((p) => {
                  const rate = Number(p.steward_monthly_pay) || 0;
                  return (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                      <span className="flex min-w-0 flex-col">
                        <Link href={`/hadiana-console/plans/${p.id}`} className="truncate text-[13px] font-semibold text-ink hover:text-brand hover:underline">
                          {p.name_en}
                        </Link>
                        <span className="text-[11.5px] text-ink-muted">{PLAN_STATUS[p.status] ?? p.status}</span>
                      </span>
                      {rate > 0 ? (
                        <span className="shrink-0 text-[13px] font-semibold text-ink">{formatBDT(rate)} / month</span>
                      ) : (
                        <Link href={`/hadiana-console/plans/${p.id}`} className="shrink-0">
                          <StatusBadge tone={p.status === "closed" ? "neutral" : "warning"}>Not set · Edit</StatusBadge>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-[13px] text-ink-muted">No plans yet.</p>
            )}
          </Panel>

          <Panel
            title="Server setup"
            description="Read from the server's .env file. Changing these needs a server update, not this page."
          >
            <DetailRow label="Site address" value={siteUrl ?? <span className="text-ink-muted">Not set (uses the request address)</span>} />
            <DetailRow
              label="Sign-in codes"
              value={
                otp ? (
                  <Status
                    tone="warning"
                    label={`Testing mode · every code is ${otp}`}
                    hint="Anyone who knows a phone number can sign in. Turn off before real users join."
                  />
                ) : otpOnScreen ? (
                  <Status tone="warning" label="Testing mode · code shown on screen" hint="Turn off before real users join." />
                ) : (
                  <Status tone="info" label="Random codes" hint="Codes are not sent by SMS yet." />
                )
              }
            />
            <DetailRow
              label="Online payments (SSLCommerz)"
              value={
                !payOn ? (
                  <Status tone="neutral" label="Off" hint="Investors upload deposit proof for manual approval." />
                ) : sandbox ? (
                  <Status tone="warning" label="Sandbox (test money)" hint="No real money moves. Switch to live when the store is approved." />
                ) : (
                  <Status tone="success" label="Live" hint="Real payments." />
                )
              }
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
