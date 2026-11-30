"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fieldClass } from "@/components/dashboard/Modal";
import { buttonClass } from "@/components/dashboard/ui";

/** Admin: edit your own display name (shown in the header and the audit log). */
export function AdminNameForm({ initial }: { initial: string }) {
  const router = useRouter();
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const changed = name.trim() !== initial.trim() && name.trim().length > 0;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to save");
      setMsg({ ok: true, text: "Saved" });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Failed to save" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-2">
      <label htmlFor="admin-name" className="text-[12.5px] font-semibold text-ink-nav">
        Display name
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="admin-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          className={`${fieldClass} mt-0 h-[42px] flex-1`}
        />
        <button type="submit" disabled={!changed || busy} className={buttonClass("primary", "h-[42px] disabled:opacity-50")}>
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
      {msg && <p className={`text-[12.5px] ${msg.ok ? "text-green-deep" : "text-danger"}`}>{msg.text}</p>}
    </form>
  );
}
