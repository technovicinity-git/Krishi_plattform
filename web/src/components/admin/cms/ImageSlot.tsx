"use client";

import { useEffect, useMemo } from "react";

export interface SlotState {
  file: File | null;
  /** Go back to the built-in file. */
  reset: boolean;
}

interface Props {
  title: string;
  hint: string;
  accept: string;
  preview: "wide" | "square" | "photo";
  /** What is shown now (uploaded or built-in). */
  currentUrl: string;
  /** True when currentUrl is an uploaded file, false for the built-in one. */
  custom: boolean;
  /** Built-in file shown after "Use built-in". */
  builtinUrl?: string;
  state: SlotState;
  onChange: (s: SlotState) => void;
}

const PREVIEW: Record<Props["preview"], string> = {
  wide: "h-[96px] w-full",
  square: "h-[96px] w-[96px]",
  photo: "aspect-[4/3] w-full",
};

/** One image picker with a preview: choose a new file, or go back to the built-in one. */
export function ImageSlot({ title, hint, accept, preview, currentUrl, custom, builtinUrl, state, onChange }: Props) {
  const pickedUrl = useMemo(() => (state.file ? URL.createObjectURL(state.file) : null), [state.file]);
  useEffect(() => () => {
    if (pickedUrl) URL.revokeObjectURL(pickedUrl);
  }, [pickedUrl]);

  const shown = pickedUrl ?? (state.reset ? builtinUrl ?? null : currentUrl);
  const status = state.file
    ? "New file (not saved yet)"
    : state.reset
      ? "Built-in file (after saving)"
      : custom
        ? "Uploaded"
        : "Built-in file";

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border-light bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
          <p className="text-[12px] leading-[1.5] text-ink-muted">{hint}</p>
        </div>
        <span className="shrink-0 rounded-full bg-stone px-2 py-0.5 text-[10.5px] font-semibold text-ink-secondary">{status}</span>
      </div>
      <div className={`flex items-center justify-center overflow-hidden rounded-xl border border-dashed border-border-light bg-cream p-2 ${PREVIEW[preview]}`}>
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin preview of an uploaded file
          <img src={shown} alt={`${title} preview`} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="text-[12px] text-ink-muted">Built-in file</span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex h-[36px] cursor-pointer items-center rounded-[8px] border border-border-light bg-white px-3 text-[12.5px] font-semibold text-ink-nav hover:bg-stone">
          Choose file
          <input
            type="file"
            accept={accept}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              e.target.value = "";
              if (file) onChange({ file, reset: false });
            }}
          />
        </label>
        {state.file && (
          <button type="button" onClick={() => onChange({ file: null, reset: false })} className="text-[12.5px] font-semibold text-ink-muted hover:text-ink">
            Cancel
          </button>
        )}
        {custom && !state.file && (
          <button
            type="button"
            onClick={() => onChange({ file: null, reset: !state.reset })}
            className="text-[12.5px] font-semibold text-ink-muted hover:text-danger"
          >
            {state.reset ? "Keep uploaded file" : "Use built-in file"}
          </button>
        )}
      </div>
    </div>
  );
}
