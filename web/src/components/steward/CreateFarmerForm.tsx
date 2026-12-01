"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useDialog } from "@/components/ui/dialog-provider";
import { FormInput } from "@/components/auth/FormInput";
import { FormSelect } from "@/components/auth/FormSelect";

type Place = { id: string; name_en: string; name_bn: string | null };
type Thana = { id: string; nameEn: string; nameBn: string };

export function CreateFarmerForm({
  divisions,
  districts,
}: {
  divisions: Place[];
  districts: (Place & { division_id: string })[];
}) {
  const t = useTranslations("app.createFarmer");
  const bn = useLocale() === "bn";
  const name = (p: { name_en: string; name_bn: string | null }) => (bn ? p.name_bn || p.name_en : p.name_en);
  const tc = useTranslations("app.common");
  const router = useRouter();
  const { alert } = useDialog();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [nidNumber, setNidNumber] = useState("");
  const [divisionId, setDivisionId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [thanaId, setThanaId] = useState("");
  const [addressLine, setAddressLine] = useState("");
  // Thanas of the chosen district, keyed by district so a late answer for an
  // earlier choice is ignored.
  const [thanas, setThanas] = useState<{ district: string; list: Thana[] } | null>(null);

  const districtOptions = useMemo(
    () => districts.filter((d) => d.division_id === divisionId),
    [districts, divisionId],
  );
  const thanaList = thanas && thanas.district === districtId ? thanas.list : null;

  useEffect(() => {
    if (!districtId) return;
    let cancelled = false;
    fetch(`/api/locations/thanas?district=${districtId}`)
      .then((r) => (r.ok ? r.json() : { thanas: [] }))
      .then((d: { thanas: Thana[] }) => {
        if (!cancelled) setThanas({ district: districtId, list: d.thanas ?? [] });
      })
      .catch(() => {
        if (!cancelled) setThanas({ district: districtId, list: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [districtId]);

  const changeDivision = (id: string) => {
    setDivisionId(id);
    setDistrictId("");
    setThanaId("");
  };
  const changeDistrict = (id: string) => {
    setDistrictId(id);
    setThanaId("");
  };
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (nidNumber.trim().length < 10) {
      setError(t("invalidNid"));
      return;
    }
    if (!divisionId) return setError(t("chooseDivision"));
    if (!districtId) return setError(t("chooseDistrict"));
    if (!thanaId) return setError(t("chooseThana"));
    if (addressLine.trim().length < 2) return setError(t("invalidAddressLine"));

    setSubmitting(true);

    try {
      const res = await fetch("/api/steward/farmers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          nidNumber,
          divisionId,
          districtId,
          thanaId,
          addressLine: addressLine.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? t("failed"));
        setSubmitting(false);
        return;
      }

      await alert({
        title: t("createdTitle"),
        message: t("createdMessage"),
        variant: "success",
      });

      router.push("/steward/farmers");
      router.refresh();
    } catch {
      setError(t("networkError"));
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-6 rounded-2xl border border-border-light bg-white p-8"
    >
      <div className="flex flex-col gap-3">
        <h2 className="font-serif text-[20px] leading-tight text-ink">
          {t("heading")}
        </h2>
        <p className="text-[13px] leading-[1.6] text-ink-secondary">
          {t("intro")}
        </p>
      </div>

      <div className="flex flex-col gap-5">
        <FormInput
          label={t("fullName")}
          name="fullName"
          value={fullName}
          onChange={setFullName}
          placeholder={t("fullNamePlaceholder")}
          required
          autoComplete="off"
        />
        <FormInput
          label={t("phone")}
          name="phone"
          type="tel"
          prefix="+880"
          value={phone}
          onChange={setPhone}
          placeholder="1XXX XXX XXX"
          helper={t("phoneHelper")}
          required
          autoComplete="off"
        />
        <FormInput
          label={t("nid")}
          name="nidNumber"
          value={nidNumber}
          onChange={setNidNumber}
          placeholder={t("nidPlaceholder")}
          required
          autoComplete="off"
        />
      </div>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 text-[15px] font-semibold text-ink">{t("address")}</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormSelect
            label={t("division")}
            name="division"
            value={divisionId}
            onChange={changeDivision}
            placeholder={t("divisionPlaceholder")}
            required
            options={divisions.map((d) => ({ value: d.id, label: name(d) }))}
          />
          <FormSelect
            label={t("district")}
            name="district"
            value={districtId}
            onChange={changeDistrict}
            placeholder={t("districtPlaceholder")}
            required
            disabled={!divisionId}
            options={districtOptions.map((d) => ({ value: d.id, label: name(d) }))}
          />
          <FormSelect
            label={t("thana")}
            name="thana"
            value={thanaId}
            onChange={setThanaId}
            placeholder={districtId && !thanaList ? t("loadingThanas") : t("thanaPlaceholder")}
            required
            disabled={!districtId || !thanaList}
            options={(thanaList ?? []).map((th) => ({ value: th.id, label: bn ? th.nameBn : th.nameEn }))}
          />
          <FormInput
            label={t("addressLine")}
            name="addressLine"
            value={addressLine}
            onChange={setAddressLine}
            placeholder={t("addressLinePlaceholder")}
            required
            autoComplete="off"
          />
        </div>
      </fieldset>

      {error && (
        <div className="rounded-[8px] border border-[#F0C9C0] bg-[#FAF0ED] px-4 py-3 text-[13px] text-[#A13D2B]">
          {error}
        </div>
      )}

      <div className="flex gap-3 border-t border-border-light pt-5">
        <button
          type="button"
          onClick={() => router.push("/steward/farmers")}
          disabled={submitting}
          className="inline-flex h-[46px] items-center justify-center rounded-[8px] border border-border-light bg-white px-6 text-[13px] font-semibold text-ink-nav hover:bg-stone disabled:opacity-60"
        >
          {tc("cancel")}
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-[46px] items-center justify-center rounded-[8px] bg-brand px-8 text-[13px] font-bold text-white hover:bg-brand-hover disabled:opacity-60"
        >
          {submitting ? t("creating") : t("submit")}
        </button>
      </div>
    </form>
  );
}