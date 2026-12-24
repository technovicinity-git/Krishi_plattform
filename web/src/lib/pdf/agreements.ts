import { PAGE_MARGIN, PdfReport } from "./doc";
import type { AgreementDoc } from "@/lib/agreements/content";

/** Draws an agreement (lib/agreements/content.ts) as an A4 PDF. Server-only. */

const INK = "#1C1A17";
const MUTED = "#7A746B";
const BLANK = "______________________________";

const orBlank = (v: string) => (v && v.trim() ? v : BLANK);

export async function agreementPdf(agreement: AgreementDoc): Promise<Buffer> {
  const pdf = new PdfReport({
    title: agreement.title,
    meta: agreement.meta,
    footerLeft: `Hadiana · ${agreement.title}`,
    pageLabel: (n, total) => `Page ${n} of ${total}`,
  });
  const d = pdf.doc;
  const M = PAGE_MARGIN;
  const W = pdf.contentWidth;

  /** Label on the left, value (or a blank line) on the right, same row. */
  const labelled = (rows: Array<[string, string]>) => {
    for (const [label, value] of rows) {
      const shown = orBlank(value);
      pdf.ensureSpace(Math.max(pdf.heightOf(shown, W * 0.58, 9.5), 14) + 6);
      const y = d.y;
      pdf.write(label, { x: M, y, size: 9, color: MUTED, width: W * 0.4 });
      const afterLabel = d.y;
      pdf.write(shown, { x: M + W * 0.42, y, size: 9.5, color: INK, width: W * 0.58 });
      d.y = Math.max(afterLabel, d.y) + 3;
    }
    d.x = M;
    d.moveDown(0.3);
  };

  for (const b of agreement.blocks) {
    switch (b.k) {
      case "h":
        pdf.section(b.t);
        break;
      case "p":
        pdf.ensureSpace(pdf.heightOf(b.t, W, 9.5) + 8);
        pdf.write(b.t, { x: M, size: 9.5, weight: b.strong ? "bold" : "regular", color: INK, width: W });
        d.moveDown(0.35);
        break;
      case "ul":
        for (const item of b.items) {
          pdf.ensureSpace(pdf.heightOf(item, W - 18, 9.5) + 4);
          const y = d.y;
          pdf.write("•", { x: M + 6, y, size: 9.5, color: INK });
          pdf.write(item, { x: M + 18, y, size: 9.5, color: INK, width: W - 18 });
          d.y += 1;
        }
        d.x = M;
        d.moveDown(0.35);
        break;
      case "fields":
        labelled(b.rows);
        break;
      case "table":
        pdf.table(
          [
            { header: b.head[0], width: 0.5 },
            { header: b.head[1], width: 0.5 },
          ],
          b.rows.map(([a, v]) => [a, orBlank(v)]),
          "",
        );
        break;
      case "sign":
        pdf.ensureSpace(40 + b.rows.length * 18);
        if (b.title) {
          pdf.write(b.title, { x: M, size: 10, weight: "bold", color: INK, width: W });
          d.moveDown(0.3);
        }
        labelled(b.rows);
        break;
    }
  }

  return pdf.finish();
}
