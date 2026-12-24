import { describe, expect, it } from "vitest";
import {
  EMPTY_PERSON,
  farmerAgreement,
  investorAgreement,
  supervisorAgreement,
  supervisorProjectRecord,
  type AgreementDoc,
  type ProjectAgreementInput,
} from "@/lib/agreements/content";
import { accountId, bdt } from "@/lib/agreements/data";
import { agreementPdf } from "@/lib/pdf/agreements";

const input: ProjectAgreementInput = {
  reference: "HAD-AGR-KR-INV-000042",
  effectiveDate: "24 December 2026",
  issuedOn: "24 December 2026",
  investor: { ...EMPTY_PERSON, name: "Test Investor", phone: "+8801700000000", accountId: "HAD-1A2B3C4D" },
  farmer: { ...EMPTY_PERSON, name: "Test Farmer", phone: "+8801800000000" },
  supervisorName: "Test Supervisor",
  project: {
    projectId: "KR-INV-000042",
    plan: "Bull Calf Fattening",
    animalType: "Cattle",
    breed: "Local",
    age: "4–6 months",
    gender: "Male",
    animals: "1",
    earTags: "BD-001",
    purchaseBudget: bdt(40000),
    actualPurchase: bdt(38000),
    careAllowance: bdt(5000),
    totalDeposited: bdt(45000),
    unspent: "",
    purchaseDate: "1 January 2027",
    farmLocation: "Bogura",
    duration: "12 months",
    commencement: "1 January 2027",
    expectedCompletion: "1 January 2028",
  },
};

/** All text of a document, to check what is printed. */
function text(doc: AgreementDoc): string {
  return doc.blocks
    .map((b) =>
      b.k === "h" || b.k === "p"
        ? b.t
        : b.k === "ul"
          ? b.items.join("\n")
          : b.rows.map((r) => r.join(": ")).join("\n"),
    )
    .join("\n");
}

describe("agreements", () => {
  it("fills the investor agreement and its Schedule A", () => {
    const doc = investorAgreement(input);
    const all = text(doc);
    expect(all).toContain("Full Name: Test Investor");
    expect(all).toContain("Project ID: KR-INV-000042");
    expect(all).toContain("Actual Purchase Price: BDT 38,000");
    expect(all).toContain("Farmer Name: Test Farmer");
    expect(all).toContain("Registered Company Name: Green Aro Bangladesh Ltd");
    expect(doc.meta).toContainEqual(["Agreement Reference", "HAD-AGR-KR-INV-000042"]);
  });

  it("names the farmer and the investor they hold the animals for", () => {
    const all = text(farmerAgreement(input));
    expect(all).toContain("Full Name: Test Farmer");
    expect(all).toContain("Investor's Name: Test Investor");
    expect(all).toContain("Schedule B – Farmer's Receipt and Custody Acknowledgement");
  });

  it("records the project on the supervisor's Schedule B", () => {
    const all = text(supervisorProjectRecord(input));
    expect(all).toContain("Assigned Supervisor: Test Supervisor");
    expect(all).toContain("Animal Identification: BD-001");
  });

  it("uses the 60/30/5/5 split everywhere", () => {
    for (const doc of [investorAgreement(input), farmerAgreement(input)]) {
      const all = text(doc);
      for (const row of ["Farmer: 60%", "Investor: 30%", "Supervisor: 5%", "Hadiana Platform: 5%"]) {
        expect(all).toContain(row);
      }
    }
  });

  it("formats money and account numbers", () => {
    expect(bdt(4500000)).toBe("BDT 45,00,000");
    expect(accountId("1a2b3c4d-0000-4000-8000-000000000000")).toBe("HAD-1A2B3C4D");
  });

  it("renders every agreement as a PDF", async () => {
    const docs = [
      investorAgreement(input),
      farmerAgreement(input),
      supervisorProjectRecord(input),
      supervisorAgreement({
        reference: "HAD-AGR-SUP-1A2B3C4D",
        effectiveDate: "1 December 2026",
        issuedOn: "24 December 2026",
        supervisor: { ...EMPTY_PERSON, name: "Test Supervisor" },
        supervisorId: "HAD-1A2B3C4D",
        area: "Bogura",
        appointmentDate: "1 December 2026",
        farmers: "3",
        projects: "2",
      }),
    ];
    for (const doc of docs) {
      const pdf = await agreementPdf(doc);
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
      expect(pdf.length).toBeGreaterThan(5000);
    }
  }, 60000);
});
