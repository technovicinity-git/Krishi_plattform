"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fieldClass } from "@/components/dashboard/Modal";
import { buttonClass } from "@/components/dashboard/ui";
import { ImageSlot, type SlotState } from "./ImageSlot";

export interface FieldDef {
  key: string;
  label: string;
  hint?: string;
  /** Number of rows for a multi-line field; single line when omitted. */
  rows?: number;
  /** Same value for both languages (e.g. a link): one input, saved to both. */
  shared?: boolean;
}

type Values = Record<"en" | "bn", Record<string, string>>;

interface Props {
  page: string;
  section: "hero" | "body";
  fields: FieldDef[];
  /** What the page shows now, per language (saved text, or the built-in text). */
  initial: Values;
  /** Built-in text, for "Restore built-in text". */
  defaults: Values;
  /** Hero image, when the section has one. */
  image?: { currentUrl: string; custom: boolean; builtinUrl: string };
  publicPath: string;
}

const LANG_LABEL = { en: "English", bn: "বাংলা (Bangla)" } as const;

/** Edits one CMS section in English and Bangla side by side. */
export function SectionEditor({ page, section, fields, initial, defaults, image, publicPath }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(initial);
  const [img, setImg] = useState<SlotState>({ file: null, reset: false });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const set = (lang: "en" | "bn" | "both", key: string, v: string) =>
    setValues((prev) =>
      lang === "both"
        ? { en: { ...prev.en, [key]: v }, bn: { ...prev.bn, [key]: v } }
        : { ...prev, [lang]: { ...prev[lang], [key]: v } },
    );

  const save = async () => {
    setBusy(true);
    setMsg(null);
    const fd = new FormData();
    fd.append("section", section);
    fd.append("content", JSON.stringify(values));
    if (img.file) fd.append("image", img.file);
    else if (img.reset) fd.append("reset_image", "1");
    try {
      const res = await fetch(`/api/admin/cms/${page}`, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg({ ok: false, text: data.error ?? "Could not save." });
      } else {
        setMsg({ ok: true, text: "Saved. The page shows the new content now." });
        setImg({ file: null, reset: false });
        router.refresh();
      }
    } catch {
      setMsg({ ok: false, text: "Network error. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const input = (lang: "en" | "bn" | "both", f: FieldDef) => {
    const value = values[lang === "both" ? "en" : lang][f.key] ?? "";
    const common = {
      value,
      lang: lang === "bn" ? "bn" : "en",
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(lang, f.key, e.target.value),
    };
    return f.rows ? (
      <textarea {...common} rows={f.rows} className={`${fieldClass} py-2.5 leading-[1.6]`} />
    ) : (
      <input {...common} type="text" className={`${fieldClass} h-[42px]`} />
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {image && (
        <div className="max-w-[420px]">
          <ImageSlot
            title="Image"
            hint="Shown beside the text. A landscape or portrait photo, JPG, PNG or WebP, up to 5 MB."
            accept="image/png,image/jpeg,image/webp"
            preview="photo"
            currentUrl={image.currentUrl}
            custom={image.custom}
            builtinUrl={image.builtinUrl}
            state={img}
            onChange={setImg}
          />
        </div>
      )}

      <div className="flex flex-col gap-5 rounded-2xl border border-border-light bg-white p-5">
        {fields.map((f) => (
          <div key={f.key} className="flex flex-col gap-2 border-b border-border-light pb-5 last:border-b-0 last:pb-0">
            <div className="flex flex-col gap-0.5">
              <span className="text-[13px] font-semibold text-ink">{f.label}</span>
              {f.hint && <span className="text-[12px] text-ink-muted">{f.hint}</span>}
            </div>
            {f.shared ? (
              <div className="max-w-[520px]">{input("both", f)}</div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {(["en", "bn"] as const).map((lang) => (
                  <label key={lang} className="flex flex-col">
                    <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-ink-muted">{LANG_LABEL[lang]}</span>
                    {input(lang, f)}
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={busy} className={buttonClass("primary")}>
          {busy ? "Saving…" : "Save"}
        </button>
        <a href={publicPath} target="_blank" rel="noreferrer" className={buttonClass("secondary")}>
          View page ↗
        </a>
        <button
          type="button"
          onClick={() => {
            setValues(defaults);
            setMsg({ ok: true, text: "Built-in text restored in the form. Save to publish it." });
          }}
          className="text-[12.5px] font-semibold text-ink-muted hover:text-ink"
        >
          Restore built-in text
        </button>
        {msg && <p className={`text-[12.5px] ${msg.ok ? "text-green-deep" : "text-danger"}`}>{msg.text}</p>}
      </div>
    </div>
  );
}
