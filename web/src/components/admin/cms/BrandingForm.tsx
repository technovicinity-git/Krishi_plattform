"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/components/dashboard/ui";
import { DEFAULT_ICON, DEFAULT_LOGOS } from "@/lib/brand";
import { ImageSlot, type SlotState } from "./ImageSlot";

type SlotKey = "logo_en" | "logo_bn" | "favicon";

interface Props {
  current: Record<SlotKey, { url: string; custom: boolean }>;
}

const SLOTS: { key: SlotKey; title: string; hint: string; accept: string; preview: "wide" | "square"; builtin: string }[] = [
  {
    key: "logo_en",
    title: "English logo",
    hint: "Shown on English pages (/en) and in the app in English. Wide PNG or WebP with a transparent background, about 800 × 260 px.",
    accept: "image/png,image/webp,image/jpeg",
    preview: "wide",
    builtin: DEFAULT_LOGOS.en,
  },
  {
    key: "logo_bn",
    title: "Bangla logo",
    hint: "Shown on Bangla pages and in the app in Bangla. Same size as the English logo.",
    accept: "image/png,image/webp,image/jpeg",
    preview: "wide",
    builtin: DEFAULT_LOGOS.bn,
  },
  {
    key: "favicon",
    title: "Favicon",
    hint: "The small icon in the browser tab. Square PNG (at least 192 × 192 px) or ICO.",
    accept: "image/png,image/x-icon,image/vnd.microsoft.icon,.ico,image/webp",
    preview: "square",
    builtin: DEFAULT_ICON,
  },
];

/** CMS → Branding: upload the two logos and the favicon. */
export function BrandingForm({ current }: Props) {
  const router = useRouter();
  const [state, setState] = useState<Record<SlotKey, SlotState>>({
    logo_en: { file: null, reset: false },
    logo_bn: { file: null, reset: false },
    favicon: { file: null, reset: false },
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = Object.values(state).some((s) => s.file || s.reset);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    const fd = new FormData();
    for (const slot of SLOTS) {
      const s = state[slot.key];
      if (s.file) fd.append(slot.key, s.file);
      else if (s.reset) fd.append(`reset_${slot.key}`, "1");
    }
    try {
      const res = await fetch("/api/admin/branding", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg({ ok: false, text: data.error ?? "Could not save." });
      } else {
        setMsg({ ok: true, text: "Saved. The website and app now use these files." });
        setState({
          logo_en: { file: null, reset: false },
          logo_bn: { file: null, reset: false },
          favicon: { file: null, reset: false },
        });
        router.refresh();
      }
    } catch {
      setMsg({ ok: false, text: "Network error. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-3">
        {SLOTS.map((slot) => (
          <ImageSlot
            key={slot.key}
            title={slot.title}
            hint={slot.hint}
            accept={slot.accept}
            preview={slot.preview}
            currentUrl={current[slot.key].url}
            custom={current[slot.key].custom}
            builtinUrl={slot.builtin}
            state={state[slot.key]}
            onChange={(s) => setState((prev) => ({ ...prev, [slot.key]: s }))}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={!dirty || busy} className={buttonClass("primary", "disabled:opacity-50")}>
          {busy ? "Saving…" : "Save branding"}
        </button>
        {msg && <p className={`text-[12.5px] ${msg.ok ? "text-green-deep" : "text-danger"}`}>{msg.text}</p>}
      </div>
    </div>
  );
}
