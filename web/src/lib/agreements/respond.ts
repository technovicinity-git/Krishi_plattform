import type { AgreementDoc } from "./content";
import { agreementPdf } from "@/lib/pdf/agreements";

/** The agreement as a downloadable PDF response. Server-only. */
export async function agreementResponse(doc: AgreementDoc, name: string): Promise<Response> {
  try {
    const pdf = await agreementPdf(doc);
    const file = `${name}-${doc.fileName}.pdf`.replace(/[^A-Za-z0-9._-]/g, "-");
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${file}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("[agreements] PDF failed:", err);
    return Response.json({ error: "Could not create the agreement" }, { status: 500 });
  }
}
