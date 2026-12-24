import { AGREEMENT_COMPANY } from "./company";

/**
 * The three Hadiana agreements (Investor, Farmer, Supervisor), as supplied
 * by the client in December 2026, filled with a project's or a person's
 * details. Pure: builds blocks that lib/pdf/agreements.ts draws. A value left
 * empty prints as a blank line to complete by hand (and in the blank samples
 * shown before sign-up, everything is blank).
 */

export type AgreementBlock =
  | { k: "h"; t: string }
  | { k: "p"; t: string; strong?: boolean }
  | { k: "ul"; items: string[] }
  | { k: "fields"; rows: Array<[string, string]> }
  | { k: "table"; head: [string, string]; rows: Array<[string, string]>; boldLast?: boolean }
  | { k: "sign"; title: string; rows: Array<[string, string]> };

export interface AgreementDoc {
  title: string;
  /** Short name used in the file name. */
  fileName: string;
  meta: Array<[string, string]>;
  blocks: AgreementBlock[];
}

export interface Person {
  name: string;
  nid: string;
  /** Present / current address. */
  address: string;
  permanentAddress: string;
  phone: string;
  email: string;
  accountId: string;
  /** Bank or mobile wallet details, one line. */
  payout: string;
  fatherOrHusband: string;
}

export interface ProjectSheet {
  projectId: string;
  plan: string;
  animalType: string;
  breed: string;
  age: string;
  gender: string;
  animals: string;
  earTags: string;
  purchaseBudget: string;
  actualPurchase: string;
  careAllowance: string;
  totalDeposited: string;
  unspent: string;
  purchaseDate: string;
  farmLocation: string;
  duration: string;
  commencement: string;
  expectedCompletion: string;
}

export interface ProjectAgreementInput {
  reference: string;
  effectiveDate: string;
  issuedOn: string;
  investor: Person;
  farmer: Person | null;
  supervisorName: string;
  project: ProjectSheet;
}

export const EMPTY_PERSON: Person = {
  name: "",
  nid: "",
  address: "",
  permanentAddress: "",
  phone: "",
  email: "",
  accountId: "",
  payout: "",
  fatherOrHusband: "",
};

export const EMPTY_PROJECT: ProjectSheet = {
  projectId: "",
  plan: "",
  animalType: "",
  breed: "",
  age: "",
  gender: "",
  animals: "",
  earTags: "",
  purchaseBudget: "",
  actualPurchase: "",
  careAllowance: "",
  totalDeposited: "",
  unspent: "",
  purchaseDate: "",
  farmLocation: "",
  duration: "",
  commencement: "",
  expectedCompletion: "",
};

const C = AGREEMENT_COMPANY;

// ─── Shared building blocks ───────────────────────────────────────────────────

const h = (t: string): AgreementBlock => ({ k: "h", t });
const p = (t: string, strong = false): AgreementBlock => ({ k: "p", t, strong });
const ul = (...items: string[]): AgreementBlock => ({ k: "ul", items });
const ps = (...ts: string[]): AgreementBlock[] => ts.map((t) => p(t));

function platformParty(label: string): AgreementBlock[] {
  return [
    p(label, true),
    {
      k: "fields",
      rows: [
        ["Registered Company Name", C.legalName],
        ["Trading Name", C.tradingName],
        ["Registered Address", C.registeredAddress],
        ["Company Registration Number", C.registrationNumber],
        ["Email", C.email],
      ],
    },
    p('Hereinafter referred to as "Hadiana" or "the Platform".'),
  ];
}

const SPLIT_TABLE: AgreementBlock = {
  k: "table",
  head: ["Participant", "Profit share"],
  rows: [
    ["Farmer", "60%"],
    ["Investor", "30%"],
    ["Supervisor", "5%"],
    ["Hadiana Platform", "5%"],
    ["Total", "100%"],
  ],
  boldLast: true,
};

function platformSignature(title: string): AgreementBlock {
  return {
    k: "sign",
    title,
    rows: [
      ["Registered Company Name", C.legalName],
      ["Authorised Representative", ""],
      ["Designation", ""],
      ["Signature", ""],
      ["Date", ""],
      ["Company Seal (if applicable)", ""],
    ],
  };
}

const witness = (n: number): AgreementBlock => ({
  k: "sign",
  title: `WITNESS ${n}`,
  rows: [
    ["Full Name", ""],
    ["National ID Number", ""],
    ["Address", ""],
    ["Signature", ""],
  ],
});

function meta(reference: string, effectiveDate: string, issuedOn: string): Array<[string, string]> {
  return [
    ["Agreement Reference", reference || "____________"],
    ["Effective Date", effectiveDate || "____________"],
    ["Website", C.website],
    ["Platform", "Hadiana Website and Mobile Application"],
    ...(issuedOn ? ([["Generated from Hadiana records on", issuedOn]] as Array<[string, string]>) : []),
  ];
}

// ─── Investor ─────────────────────────────────────────────────────────────────

export function investorAgreement(input: ProjectAgreementInput): AgreementDoc {
  const { investor: inv, project: pr } = input;
  return {
    title: "Investor Participation and Livestock Purchase Agreement",
    fileName: "investor-agreement",
    meta: meta(input.reference, input.effectiveDate, input.issuedOn),
    blocks: [
      h("1. Parties to the Agreement"),
      p("This Agreement is made between:"),
      ...platformParty("PARTY 1 – THE PLATFORM"),
      p("AND"),
      p("PARTY 2 – THE INVESTOR", true),
      {
        k: "fields",
        rows: [
          ["Full Name", inv.name],
          ["National ID / Passport Number", inv.nid],
          ["Address", inv.address],
          ["Mobile Number", inv.phone],
          ["Email", inv.email],
          ["Hadiana Account ID", inv.accountId],
        ],
      },
      p('Hereinafter referred to as "the Investor". Together referred to as "the Parties".'),

      h("2. Purpose of the Agreement"),
      ...ps(
        "2.1. Hadiana operates an agricultural and livestock investment facilitation platform connecting Investors with Farmers undertaking cattle, goat and other approved livestock farming projects in Bangladesh.",
        "2.2. The purpose of this Agreement is to allow the Investor to provide investment funds to Hadiana, authorising Hadiana to purchase a selected animal on the Investor's behalf.",
        "2.3. Following successful purchase and valid transfer of ownership, the animal shall belong to the Investor.",
        "2.4. A registered Farmer shall receive the animal as custodian and undertake its feeding, fattening, healthcare and day-to-day management.",
        "2.5. A Supervisor appointed by Hadiana shall monitor the project, inspect the animal, submit progress reports and coordinate the final sale.",
        "2.6. Hadiana shall administer the investment, maintain project records and coordinate the eventual sale settlement and distribution.",
      ),

      h("3. Investment Process and Authorisation to Purchase"),
      ...ps(
        "3.1. The Investor shall first select an available livestock investment plan through the Hadiana website or mobile application.",
        "3.2. Hadiana shall display the relevant investment requirements, estimated purchase price, approved care budget, expected project duration and applicable investment conditions.",
        "3.3. The Investor shall deposit the required investment funds into the designated Hadiana investment payment arrangement.",
      ),
      p(
        "3.4. Hadiana shall only proceed with purchasing the animal after the Investor's investment funds have been received and cleared through the approved payment arrangement.",
        true,
      ),
      ...ps(
        "3.5. The Investor hereby expressly authorises Hadiana to act as the Investor's limited purchasing agent for the purpose of identifying, negotiating and purchasing the selected animal on their behalf.",
        "3.6. Hadiana shall purchase the animal using the Investor's funds and shall arrange the appropriate purchase documentation.",
        "3.7. The purchase shall be completed within the approved investment budget and in accordance with the selected investment plan.",
        "3.8. Hadiana shall not spend additional funds beyond the authorised investment budget without obtaining the Investor's prior approval.",
        "3.9. The actual purchase price and other approved project expenditure shall be recorded against the Investor's project account.",
        "3.10. If Hadiana cannot complete the purchase within 10 working days after receipt of cleared funds, it shall notify the Investor and either obtain the Investor's agreement to an extension or return the uncommitted funds, subject to applicable payment charges.",
      ),

      h("4. Ownership of the Animal"),
      ...ps(
        "4.1. The animal purchased using the Investor's funds shall legally belong to the Investor following valid purchase and transfer of ownership.",
        "4.2. Hadiana shall arrange for the purchase documentation to identify the Investor as the intended buyer and owner, with Hadiana acting as the Investor's authorised purchasing agent.",
        "4.3. Where a seller's documentation initially names Hadiana or its authorised representative, Hadiana shall arrange the necessary documentation to establish and record the transfer of ownership to the Investor.",
        "4.4. Hadiana shall maintain the following records:",
      ),
      ul(
        "Investor's name and account number.",
        "Project identification number.",
        "Animal photographs.",
        "Animal type, breed and approximate age.",
        "Ear tag or other identification, where available.",
        "Purchase date.",
        "Actual purchase price.",
        "Seller's details and purchase receipt.",
        "Assigned Farmer and Supervisor.",
        "Farming location.",
      ),
      ...ps(
        "4.5. The Farmer shall receive the animal under a separate Farmer Custody and Livestock Management Agreement.",
        "4.6. The Farmer shall not acquire ownership of the animal merely by receiving or managing it.",
        "4.7. The Investor shall retain ownership until the animal is lawfully sold, transferred or otherwise disposed of under the agreed project arrangements.",
      ),

      h("5. Investment Amount and Unused Funds"),
      ...ps(
        "5.1. The Investor shall deposit the total amount specified in the selected investment plan.",
        "5.2. The investment amount may include:",
      ),
      ul(
        "Purchase of livestock.",
        "Transportation.",
        "Feeding and nutrition.",
        "Veterinary care.",
        "Vaccination and medication.",
        "Approved care and emergency allowances.",
        "Other disclosed project expenses.",
      ),
      ...ps(
        "5.3. The actual purchase price may be lower than the estimated purchase price.",
        "5.4. Where the actual purchase price is lower than the allocated amount, the difference shall remain credited to the Investor's Hadiana Platform Account as unspent funds.",
        "5.5. Any unused care, emergency or other project allowance shall be reconciled and credited to the Investor's Platform Account.",
        "5.6. Unspent funds shall remain the Investor's available balance and shall not be treated as money invested in the animal.",
        "5.7. The Investor may withdraw unspent funds or use them towards another approved investment project.",
        "5.8. All expenditure must be properly recorded and supported by appropriate documentation.",
        "5.9. Hadiana shall not retain unspent investment capital as platform profit or deduct an unauthorised charge from it.",
      ),
      p("Example of unused funds", true),
      {
        k: "table",
        head: ["Description", "Amount"],
        rows: [
          ["Total investment deposited", "BDT 60,000"],
          ["Actual animal purchase", "BDT 52,000"],
          ["Approved care expenditure", "BDT 5,000"],
          ["Total expenditure", "BDT 57,000"],
          ["Unspent balance", "BDT 3,000"],
        ],
        boldLast: true,
      },
      p("The BDT 3,000 shall remain available in the Investor's Platform Account."),

      h("6. Hadiana's Responsibilities"),
      p("Hadiana agrees to:"),
      ...ps(
        "6.1. Publish available livestock investment plans.",
        "6.2. Receive and record Investor investment funds through approved payment arrangements.",
        "6.3. Purchase the selected animal on behalf of the Investor after receiving the required funds.",
        "6.4. Record the animal's ownership and purchase details.",
        "6.5. Appoint an appropriate Supervisor.",
        "6.6. Recruit or approve suitable Farmers through the Supervisor.",
        "6.7. Maintain the Investor's project records and digital dashboard.",
        "6.8. Ensure monthly progress reporting is undertaken by the Supervisor.",
        "6.9. Coordinate livestock sale and settlement.",
        "6.10. Maintain appropriate financial and project transaction records.",
        "6.11. Credit the Investor's available capital and profit entitlement to their Platform Account after settlement.",
        "6.12. Provide customer support and a complaints procedure.",
      ),

      h("7. Farmer and Supervisor Arrangements"),
      ...ps(
        "7.1. Hadiana shall appoint a registered Farmer to receive and look after the Investor-owned animal.",
        "7.2. The Farmer shall sign a separate agreement confirming their custody and livestock management responsibilities.",
        "7.3. Hadiana shall appoint a Supervisor to monitor the project.",
        "7.4. The Supervisor shall conduct inspections, collect photographs, review farming progress and submit monthly reports to the Hadiana dashboard.",
        "7.5. The Investor may view relevant project information through their personal account.",
        "7.6. The Investor acknowledges that the Farmer and Supervisor have separate contractual responsibilities under their respective Hadiana agreements.",
      ),

      h("8. Investment Duration and Project Monitoring"),
      ...ps(
        "8.1. Each investment plan shall specify its expected farming period.",
        "8.2. The expected period is an estimate and may change according to animal health, farming requirements and prevailing market conditions.",
        "8.3. Hadiana shall provide a project dashboard showing relevant information, including:",
      ),
      ul(
        "Investment reference number.",
        "Animal photographs and identification.",
        "Purchase details.",
        "Farmer and Supervisor information.",
        "Farm location.",
        "Monthly progress reports.",
        "Veterinary and feeding updates, where available.",
        "Expected sale period.",
        "Actual sale information.",
        "Final settlement statement.",
      ),
      p("8.4. The Supervisor shall normally submit at least one progress report per calendar month for each assigned project."),

      h("9. Profit-Sharing Arrangement"),
      p("The Parties agree to the following standard profit-sharing arrangement:"),
      SPLIT_TABLE,
      ...ps(
        "9.1. Upon sale of the animal, the sale proceeds shall be recorded through Hadiana's approved settlement arrangements.",
        "9.2. Applicable statutory deductions and approved direct sale costs not already included in the project budget shall be accounted for.",
        "9.3. The Investor's available original project capital shall be returned first.",
        "9.4. Any remaining positive net profit shall be distributed according to the percentages stated above.",
        "9.5. Where no positive net profit is generated, no profit-sharing payment shall be due to the Farmer, Supervisor or Hadiana.",
        "9.6. The Investor acknowledges that the original investment capital is not guaranteed.",
      ),
      p("Example: original investment BDT 60,000; net sale proceeds BDT 75,000; original capital returned BDT 60,000; remaining net profit BDT 15,000.", true),
      {
        k: "table",
        head: ["Participant (percentage)", "Amount"],
        rows: [
          ["Farmer (60%)", "BDT 9,000"],
          ["Investor (30%)", "BDT 4,500"],
          ["Supervisor (5%)", "BDT 750"],
          ["Hadiana (5%)", "BDT 750"],
        ],
      },
      p("The Investor receives BDT 64,500 in total."),

      h("10. Failed Project and Liquidation"),
      ...ps(
        "10.1. A project may fail or become commercially impractical before its expected completion date.",
        "10.2. Where the animal remains alive and available for sale, the appointed Supervisor shall arrange and coordinate the sale.",
        "10.3. The full actual sale proceeds shall be deposited through Hadiana's approved settlement arrangement.",
        "10.4. The full actual sale proceeds shall be credited to the Investor's Hadiana Platform Account.",
        "10.5. The normal profit-sharing arrangement shall not apply to the failed project's liquidation proceeds.",
        "10.6. No normal profit share shall be deducted by Hadiana, the Farmer or the Supervisor.",
        "10.7. The Investor acknowledges that the amount recovered may be lower than the original investment.",
        "10.8. Where the Investor agrees, the animal may instead be returned to them.",
        "10.9. The Supervisor and Farmer shall cooperate with the liquidation or return process.",
      ),

      h("11. Animal Death, Disease and Theft"),
      ...ps(
        "11.1. Livestock farming carries unavoidable risks.",
        "11.2. Where an animal dies from genuine disease or natural causes despite reasonable care, the Investor shall bear the resulting financial loss.",
        "11.3. The Farmer shall not automatically be personally required to reimburse the Investor's original investment.",
        "11.4. The Supervisor shall not automatically be personally responsible for genuine unavoidable animal losses.",
        "11.5. Hadiana shall not guarantee recovery of the Investor's capital in such circumstances.",
        "11.6. Where livestock is stolen despite reasonable security and proper care:",
      ),
      ul(
        "The Farmer shall notify the Supervisor immediately.",
        "The Supervisor shall report the incident to the local police on behalf of, or in coordination with, the Investor and Hadiana, as legally permitted.",
        "Appropriate General Diary (GD), First Information Report (FIR) or other police documentation shall be obtained.",
        "The Farmer and Supervisor shall cooperate with the investigation.",
      ),
      ...ps(
        "11.7. Nothing in this section excludes responsibility arising from proven fraud, serious negligence, animal cruelty, misuse of investment funds or deliberate misconduct.",
        "11.8. Where livestock insurance applies, any recovery shall be handled according to the relevant insurance policy and project agreement.",
      ),

      h("12. No Interest on Platform Account Balances"),
      ...ps(
        "12.1. Hadiana shall provide the Investor with a Platform Account to record deposits, investments, unspent funds, returned capital, profit distributions and withdrawals.",
        "12.2. No interest shall be calculated, earned or paid on any amount held in the Investor's Platform Account.",
        "12.3. Uninvested funds shall remain available without earning interest.",
        "12.4. Returned investment capital and settled profits shall also not earn interest while held in the Platform Account.",
        "12.5. The Platform Account is a transaction-recording and administration facility and is not represented as an interest-bearing bank deposit account.",
        "12.6. Funds shall be held and processed through the legally approved banking and payment arrangements applicable to Hadiana.",
      ),

      h("13. Bank and Digital Wallet Charges"),
      ...ps(
        "13.1. Bank transfer fees, mobile financial service charges, digital wallet fees, payment gateway charges and other external transaction costs shall be borne by the respective parties.",
        "13.2. Hadiana shall not bear or subsidise these external charges.",
        "13.3. Applicable payment charges shall be disclosed before the transaction wherever known.",
        "13.4. No undisclosed Hadiana administrative or platform charge shall be imposed.",
      ),

      h("14. Investor Acknowledgements and Risks"),
      p("The Investor confirms that:"),
      ...ps(
        "14.1. They are legally eligible to enter into this Agreement.",
        "14.2. All funds provided originate from lawful sources.",
        "14.3. Hadiana is authorised to purchase the selected animal after receiving cleared investment funds.",
        "14.4. Ownership of the animal transfers to the Investor only upon valid purchase and transfer of title.",
        "14.5. Unspent funds remain available in the Investor's Platform Account.",
        "14.6. The Farmer acts as custodian of the animal.",
        "14.7. The Supervisor monitors the project.",
        "14.8. Livestock investments involve commercial and operational risks.",
        "14.9. Profit and capital recovery are not guaranteed.",
        "14.10. No interest is payable on Platform Account balances.",
        "14.11. They have read and accepted Hadiana's applicable Terms and Conditions and Privacy Policy.",
      ),

      h("15. Limitation of Platform Responsibility"),
      ...ps(
        "15.1. Hadiana operates as an agricultural investment facilitator and project administration platform.",
        "15.2. Hadiana does not guarantee livestock survival, sale prices, investment profitability or return of the full original capital.",
        "15.3. Hadiana shall not be financially responsible for genuine unavoidable animal losses merely because the project was facilitated through its platform.",
        "15.4. Hadiana shall remain responsible for its own contractual duties and any liability that cannot lawfully be excluded, including its own fraud, wilful misconduct, negligence or statutory obligations.",
        "15.5. Nothing in this Agreement shall be interpreted as excluding rights or remedies that cannot legally be excluded.",
      ),

      h("16. Privacy and Personal Information"),
      ...ps(
        "16.1. Hadiana may collect and process Investor information for registration, identity verification, livestock purchase, project administration, payments and legal compliance.",
        "16.2. Personal information shall be handled in accordance with Hadiana's Privacy Policy and applicable Bangladesh law.",
        "16.3. Relevant project information may be shared with the assigned Farmer and Supervisor where necessary for the project.",
        "16.4. Hadiana shall apply reasonable measures to protect personal and financial information.",
      ),

      h("17. Suspension and Termination"),
      ...ps(
        "17.1. Hadiana may suspend an investment where fraud, material non-compliance or regulatory concerns arise.",
        "17.2. Where the animal has not yet been purchased, Hadiana shall return uncommitted funds if the purchase cannot lawfully or reasonably proceed.",
        "17.3. Where the animal has already been purchased, termination shall be handled through an appropriate sale, return or transfer arrangement.",
        "17.4. Termination shall not automatically remove the Investor's established ownership rights or accrued financial entitlements.",
      ),

      h("18. Dispute Resolution"),
      ...ps(
        "18.1. Any dispute should initially be referred to Hadiana's customer support or management.",
        "18.2. The Parties shall attempt to resolve disputes through good-faith discussion.",
        "18.3. Where appropriate, the Parties may agree to mediation.",
        "18.4. Unresolved disputes shall be referred to the competent courts or authorities of Bangladesh.",
        "18.5. Nothing shall prevent a Party from reporting suspected criminal activity or seeking urgent legal relief.",
      ),

      h("19. Governing Law"),
      ...ps(
        "This Agreement shall be governed by the laws of the People's Republic of Bangladesh.",
        "Any legal proceedings shall be subject to the competent courts and authorities of Bangladesh, as applicable.",
      ),

      h("20. Entire Agreement"),
      ...ps(
        "20.1. This Agreement shall be read together with the selected investment plan, Project Confirmation Sheet and Hadiana Terms and Conditions.",
        "20.2. The Project Confirmation Sheet shall identify the specific animal, purchase budget, Investor, Farmer, Supervisor and investment period.",
        "20.3. Any project-specific amendment must be documented and accepted by the relevant Parties.",
        "20.4. If any provision is found legally unenforceable, the remaining provisions shall continue to apply to the extent permitted by law.",
      ),

      h("Signatures"),
      platformSignature("FOR HADIANA – THE PLATFORM"),
      {
        k: "sign",
        title: "THE INVESTOR",
        rows: [
          ["Full Name", inv.name],
          ["National ID / Passport Number", inv.nid],
          ["Hadiana Account ID", inv.accountId],
          ["Signature", ""],
          ["Date", ""],
        ],
      },

      h("Schedule A – Individual Investment Confirmation"),
      p("This Schedule shall be completed separately for each livestock investment."),
      {
        k: "table",
        head: ["Particulars", "Details"],
        rows: [
          ["Investment Plan", pr.plan],
          ["Project ID", pr.projectId],
          ["Investor Name", inv.name],
          ["Hadiana Account ID", inv.accountId],
          ["Animal Type", pr.animalType],
          ["Breed", pr.breed],
          ["Age", pr.age],
          ["Gender", pr.gender],
          ["Number of Animals", pr.animals],
          ["Purchase Budget", pr.purchaseBudget],
          ["Actual Purchase Price", pr.actualPurchase],
          ["Care and Emergency Allowance", pr.careAllowance],
          ["Total Investment Deposited", pr.totalDeposited],
          ["Unspent Balance", pr.unspent],
          ["Purchase Date", pr.purchaseDate],
          ["Farmer Name", input.farmer?.name ?? ""],
          ["Farm Location", pr.farmLocation],
          ["Supervisor Name", input.supervisorName],
          ["Project Duration", pr.duration],
          ["Estimated Sale Period", pr.expectedCompletion],
        ],
      },
      p("Ownership Confirmation", true),
      p(
        "Hadiana confirms that the identified livestock has been purchased on behalf of the Investor and that the relevant purchase and ownership transfer documentation has been completed.",
      ),
      {
        k: "sign",
        title: "",
        rows: [
          ["Animal Identification", pr.earTags],
          ["Purchase Receipt Reference", ""],
          ["Investor's Name", inv.name],
          ["Hadiana Authorised Representative", ""],
          ["Date", ""],
        ],
      },
    ],
  };
}

// ─── Farmer ───────────────────────────────────────────────────────────────────

export function farmerAgreement(input: ProjectAgreementInput): AgreementDoc {
  const f = input.farmer ?? EMPTY_PERSON;
  const pr = input.project;
  return {
    title: "Farmer Registration, Livestock Custody and Profit-Sharing Agreement",
    fileName: "farmer-agreement",
    meta: meta(input.reference, input.effectiveDate, input.issuedOn),
    blocks: [
      h("1. Parties to the Agreement"),
      p("This Agreement is made between:"),
      ...platformParty("PARTY 1 – THE PLATFORM OWNER"),
      p("AND"),
      p("PARTY 2 – THE FARMER", true),
      {
        k: "fields",
        rows: [
          ["Full Name", f.name],
          ["National ID Number", f.nid],
          ["Father's / Husband's Name", f.fatherOrHusband],
          ["Permanent Address", f.permanentAddress],
          ["Current Address", f.address],
          ["Mobile Number", f.phone],
          ["Farm Location", pr.farmLocation],
          ["Bank / Digital Wallet Details", f.payout],
        ],
      },
      p('Hereinafter referred to as "the Farmer". Hadiana and the Farmer shall collectively be referred to as "the Parties".'),

      h("2. Purpose of the Agreement"),
      ...ps(
        "2.1. Hadiana operates an agricultural and livestock investment facilitation platform connecting Investors with Farmers undertaking cattle, goat and other approved livestock fattening projects.",
        "2.2. Hadiana registers and appoints suitable Farmers to look after livestock purchased using Investor funds.",
        "2.3. The Farmer agrees to receive, feed, rear and manage the Investor-owned livestock for the agreed project period.",
        "2.4. The Farmer shall receive 60% of the realised net profit from a successfully completed and profitable project.",
        "2.5. A Supervisor appointed by Hadiana shall monitor the project and report its progress.",
        "2.6. This Agreement establishes the Farmer's responsibilities, livestock custody arrangements, profit-sharing entitlement and obligations towards Hadiana.",
        "2.7. A separate Project Confirmation Sheet shall be completed for every animal or group of animals allocated to the Farmer.",
      ),

      h("3. Ownership of Livestock"),
      ...ps(
        "3.1. The livestock purchased using Investor funds shall legally belong to the respective Investor following valid purchase and transfer of ownership.",
        "3.2. The Farmer acknowledges that they are receiving the livestock as a custodian and livestock manager, not as its owner.",
        "3.3. The Farmer shall not claim any ownership rights over the Investor's livestock.",
        "3.4. Hadiana shall maintain records identifying:",
      ),
      ul(
        "Investor's name.",
        "Project identification number.",
        "Animal photographs.",
        "Animal type, breed and age, where known.",
        "Ear tag or other identification number.",
        "Purchase price and date.",
        "Farmer's name.",
        "Farm location.",
      ),
      ...ps(
        "3.5. The Farmer shall not sell, transfer, pledge, mortgage, slaughter or otherwise dispose of the livestock without proper authorisation.",
        "3.6. Any offspring or natural increase shall belong to the Investor unless a different written arrangement has been agreed.",
        "3.7. The Farmer must return or surrender the livestock as directed when the farming arrangement ends.",
      ),

      h("4. Farmer's Responsibilities"),
      p("The Farmer agrees to:"),
      ...ps(
        "4.1. Receive and properly look after the Investor's livestock.",
        "4.2. Provide adequate food, green fodder, nutrition and clean drinking water.",
        "4.3. Provide suitable accommodation, shelter and hygiene.",
        "4.4. Arrange appropriate veterinary examinations, vaccination and treatment.",
        "4.5. Follow the approved feeding and fattening plan.",
        "4.6. Protect livestock against avoidable injury, illness and theft.",
        "4.7. Maintain reasonable daily supervision of the animals.",
        "4.8. Keep proper feeding, healthcare and veterinary records.",
        "4.9. Maintain the livestock at the registered farm location unless otherwise approved.",
        "4.10. Provide photographs, videos and project updates when requested.",
        "4.11. Cooperate with the appointed Supervisor during inspections.",
        "4.12. Inform the Supervisor immediately of illness, injury, animal death, theft or other unusual incidents.",
        "4.13. Cooperate with the final sale or return of the livestock.",
        "4.14. Comply with applicable Bangladesh animal welfare laws and reasonable veterinary advice.",
      ),

      h("5. Farmer's Registration and Verification"),
      ...ps(
        "5.1. The Farmer shall provide accurate personal and farm information during registration.",
        "5.2. Hadiana or its appointed Supervisor may verify:",
      ),
      ul(
        "National ID and residential address.",
        "Farm location.",
        "Farming experience.",
        "Available livestock accommodation.",
        "Feeding and water arrangements.",
        "Veterinary access.",
        "General suitability for livestock management.",
      ),
      ...ps(
        "5.3. Hadiana reserves the right to approve or reject a Farmer.",
        "5.4. The Farmer must notify Hadiana of any significant changes to personal details or farm location.",
        "5.5. Registration alone does not guarantee an allocation of livestock or a farming project.",
        "5.6. The Farmer may receive an animal only after the relevant Project Confirmation Sheet and custody documentation have been completed.",
      ),

      h("6. Investment Capital and Farming Expenses"),
      ...ps(
        "6.1. The Investor shall provide the capital for the approved livestock project through Hadiana's authorised payment arrangements.",
        "6.2. The Farmer shall use the resources allocated to the project only for approved livestock-related expenses.",
        "6.3. Approved expenses may include:",
      ),
      ul(
        "Feeding and fodder.",
        "Veterinary treatment.",
        "Vaccination and medicine.",
        "Transportation.",
        "Farm maintenance.",
        "Other expenses approved under the investment plan.",
      ),
      ...ps(
        "6.4. The Farmer shall maintain appropriate expenditure records and provide supporting evidence when requested.",
        "6.5. The Farmer shall not incur additional substantial expenditure without prior approval from Hadiana or its authorised Supervisor, except where emergency expenditure is reasonably necessary to protect the animal.",
        "6.6. Any unspent investment allowance shall remain the Investor's property and shall be credited to their Hadiana Platform Account following reconciliation.",
        "6.7. The Farmer shall not use Investor funds for personal or unrelated business purposes.",
      ),

      h("7. Supervisor and Project Monitoring"),
      ...ps("7.1. Hadiana shall appoint a Supervisor for the relevant livestock project.", "7.2. The Supervisor shall:"),
      ul(
        "Monitor the Farmer's activities.",
        "Conduct at least one physical inspection per project each month, unless an alternative arrangement is approved.",
        "Check animal health and condition.",
        "Review feeding and veterinary records.",
        "Collect photographs and videos.",
        "Submit monthly progress reports.",
        "Update the Hadiana dashboard.",
        "Report irregularities or concerns to Hadiana.",
        "Assist with the final sale of livestock.",
      ),
      ...ps(
        "7.3. The Farmer shall cooperate with the Supervisor and provide reasonable access to the farm and livestock.",
        "7.4. The Farmer must not provide false information, fabricated photographs or misleading reports.",
        "7.5. Any serious incident must be reported immediately rather than waiting for the next monthly report.",
      ),

      h("8. Monthly Reporting"),
      ...ps(
        "8.1. The Farmer agrees to provide regular project information to the Supervisor.",
        "8.2. Information may include:",
      ),
      ul(
        "General animal condition.",
        "Feeding and nutrition.",
        "Veterinary treatment.",
        "Vaccination.",
        "Estimated weight and growth.",
        "Recent photographs.",
        "Any unusual incidents.",
        "Expected sale readiness.",
      ),
      ...ps(
        "8.3. The Supervisor shall submit monthly progress reports through the Hadiana dashboard.",
        "8.4. The Farmer may access the relevant project information through their Hadiana account.",
        "8.5. Reports shall be accurate and truthful.",
      ),

      h("9. Farmer's Profit-Sharing Entitlement"),
      p("The Parties agree to the following standard profit-sharing arrangement:"),
      SPLIT_TABLE,
      ...ps(
        "9.1. The Investor's available original investment capital shall be returned first from the available net sale proceeds.",
        "9.2. Any remaining positive net profit shall be distributed according to the percentages above.",
        "9.3. The Farmer shall receive 60% of the remaining net profit.",
        "9.4. The Farmer shall not receive a guaranteed salary, fixed return or guaranteed profit under this arrangement, unless separately agreed in writing or required by law.",
      ),
      p("Example: original investment BDT 100,000; net sale proceeds BDT 130,000; Investor's original capital returned BDT 100,000; remaining net profit BDT 30,000.", true),
      {
        k: "table",
        head: ["Participant (share)", "Amount"],
        rows: [
          ["Farmer (60%)", "BDT 18,000"],
          ["Investor (30%)", "BDT 9,000"],
          ["Supervisor (5%)", "BDT 1,500"],
          ["Hadiana (5%)", "BDT 1,500"],
        ],
      },
      ...ps(
        "The Farmer receives BDT 18,000.",
        "9.5. Where no positive net profit is generated, no profit-sharing payment shall be due to the Farmer.",
        "9.6. The Farmer shall not be personally required to repay the Investor's capital in the event of a genuine commercial loss, provided the Farmer has complied with this Agreement and no negligence or misconduct is established.",
      ),

      h("10. Final Sale of Livestock"),
      ...ps(
        "10.1. At the end of the agreed farming period, the Farmer shall cooperate with the Supervisor to arrange the final sale.",
        "10.2. The sale shall be conducted at a reasonable prevailing market price, taking account of the animal's condition and market circumstances.",
        "10.3. The Supervisor shall coordinate the sale and obtain the required authorisation.",
        "10.4. The Farmer shall not independently sell or dispose of the animal.",
        "10.5. The actual sale price and relevant buyer information shall be recorded.",
        "10.6. The full sale proceeds shall be deposited through Hadiana's approved payment and settlement arrangements.",
        "10.7. The Farmer shall not personally retain or divert the Investor's sale proceeds.",
        "10.8. Hadiana shall administer the final capital recovery and profit distribution.",
      ),

      h("11. Failed Project and Early Termination"),
      ...ps(
        "11.1. A farming project may fail or become commercially impractical before its expected completion date.",
        "11.2. Where the animal remains alive and available for sale, the Supervisor shall arrange and coordinate its sale.",
        "11.3. The full actual sale proceeds shall be deposited through Hadiana's approved settlement arrangement.",
        "11.4. The full actual sale proceeds shall be credited to the Investor's Hadiana Platform Account, subject to applicable statutory deductions and separately allocated external payment charges.",
        "11.5. In the case of a failed project:",
      ),
      ul(
        "The Farmer shall not receive the normal 60% profit share.",
        "The Supervisor shall not receive the normal 5% profit share.",
        "Hadiana shall not receive its normal 5% platform share.",
        "The standard profit-sharing arrangement shall not apply.",
      ),
      ...ps(
        "11.6. The Investor shall receive the actual amount recovered, which may be less than the original investment.",
        "11.7. Where the Investor agrees to receive the animal instead of selling it, the Farmer shall cooperate with the return.",
        "11.8. The Farmer shall not withhold the animal or obstruct the liquidation process.",
      ),

      h("12. Animal Death and Disease"),
      ...ps(
        "12.1. The Farmer acknowledges that livestock farming involves natural and unavoidable risks, including disease, illness and unexpected animal death.",
        "12.2. Where the animal dies from genuine disease or natural causes despite reasonable care, proper management and appropriate veterinary attention:",
      ),
      ul(
        "The Investor shall bear the resulting investment loss.",
        "The Farmer shall not be personally required to repay the original investment capital.",
        "The Supervisor shall not automatically be personally responsible for the loss.",
        "Hadiana shall not be financially responsible merely because it facilitated the project.",
      ),
      ...ps(
        "12.3. The Farmer must immediately report any serious illness or animal death to the Supervisor.",
        "12.4. Where an animal dies, the Farmer shall:",
      ),
      ul(
        "Inform the Supervisor immediately.",
        "Obtain veterinary confirmation where reasonably available.",
        "Provide relevant photographs or other supporting evidence where appropriate.",
        "Cooperate with inspections and investigations.",
        "Follow lawful animal disposal and disease-control requirements.",
      ),
      ...ps(
        "12.5. The Farmer must not conceal animal illness or death or provide false information.",
        "12.6. These protections shall not apply where the loss results from proven fraud, serious negligence, deliberate animal cruelty, intentional failure to provide reasonable care or other misconduct.",
      ),

      h("13. Theft of Livestock"),
      ...ps(
        "13.1. In the event of theft, the Farmer must immediately inform the Supervisor and Hadiana.",
        "13.2. The Supervisor shall report the incident to the local police on behalf of, or in coordination with, the Investor and Hadiana, as legally permitted.",
        "13.3. Appropriate General Diary (GD), First Information Report (FIR) or other police documentation shall be obtained where applicable.",
        "13.4. The Farmer shall cooperate with the police investigation and provide available information.",
        "13.5. Where theft occurs despite reasonable security and proper care, the Farmer shall not automatically be required to reimburse the Investor's capital.",
        "13.6. Where theft results from proven negligence, deliberate assistance or misconduct by the Farmer, the Farmer may be held legally responsible for the resulting loss.",
      ),

      h("14. Act of God and Force Majeure"),
      p("14.1. The Farmer shall not be financially responsible for genuine unavoidable animal losses caused by events beyond reasonable control, including:"),
      ul("Floods.", "Cyclones.", "Earthquakes.", "Severe storms.", "Natural disasters.", "Other qualifying force majeure events."),
      ...ps(
        "14.2. The Farmer shall notify the Supervisor as soon as reasonably possible.",
        "14.3. The Farmer shall take reasonable measures to protect the animals where practicable.",
        "14.4. This protection shall not apply to losses caused by fraud, serious negligence or deliberate misconduct.",
      ),

      h("15. Farmer's Conduct and Prohibited Activities"),
      p("The Farmer shall not:"),
      ...ps(
        "15.1. Use the Investor's livestock as security for personal borrowing.",
        "15.2. Sell, transfer or pledge livestock without proper authorisation.",
        "15.3. Hide or relocate the animal to avoid inspection.",
        "15.4. Misuse project funds.",
        "15.5. Submit false feeding or veterinary records.",
        "15.6. Conceal animal illness, injury or death.",
        "15.7. Collect or divert livestock sale proceeds into personal accounts.",
        "15.8. Collude with buyers, suppliers or Supervisors to manipulate purchase or sale prices.",
        "15.9. Engage in animal cruelty or unlawful activities.",
      ),

      h("16. Fraud, Misconduct and Blacklisting"),
      ...ps(
        "16.1. Hadiana maintains a zero-tolerance policy towards fraud, theft, corruption, misuse of Investor funds and deliberate animal mistreatment.",
        "16.2. Where serious misconduct is suspected, Hadiana may temporarily suspend the Farmer's participation pending investigation.",
        "16.3. Where sufficient evidence establishes serious misconduct, Hadiana may:",
      ),
      ul(
        "Terminate the Farmer's participation.",
        "Remove the Farmer's access to the platform.",
        "Blacklist the Farmer from future projects.",
        "Preserve relevant project records.",
        "Report suspected criminal activity to the appropriate police or regulatory authorities.",
        "Pursue lawful recovery of proven losses.",
      ),
      ...ps(
        "16.4. The Farmer shall be given a reasonable opportunity to respond to allegations, except where immediate protective action is necessary.",
        "16.5. Blacklisting shall not replace any criminal or civil legal proceedings.",
      ),

      h("17. Payment and Platform Account"),
      ...ps(
        "17.1. The Farmer's earned profit share shall be credited to their designated Hadiana Platform Account or paid through an approved payment channel following project settlement.",
        "17.2. No interest shall be paid or earned on amounts held in the Farmer's Platform Account.",
        "17.3. The Farmer may withdraw settled available funds or reinvest them where permitted.",
        "17.4. Bank transfer charges, mobile financial service charges, digital wallet fees and other external transaction costs shall be borne by the respective parties.",
        "17.5. Hadiana shall not bear or subsidise the Farmer's banking or digital wallet transaction costs.",
        "17.6. No undisclosed deduction shall be made from the Farmer's agreed profit entitlement.",
      ),

      h("18. Confidentiality and Data Protection"),
      ...ps(
        "18.1. The Farmer shall keep confidential all Investor and project information obtained through Hadiana.",
        "18.2. The Farmer shall not disclose Investor personal details, financial information or project records to unauthorised persons.",
        "18.3. Relevant information may be shared with Hadiana, the Supervisor and the Investor for legitimate project management purposes.",
        "18.4. Hadiana shall process the Farmer's personal information in accordance with its Privacy Policy and applicable Bangladesh law.",
        "18.5. These confidentiality obligations shall continue after termination of this Agreement.",
      ),

      h("19. Term and Termination"),
      ...ps(
        "19.1. This Agreement shall commence on the date of signing and remain effective until terminated.",
        "19.2. Either Party may terminate this Agreement by providing 30 days' written notice.",
        "19.3. Hadiana may terminate the Agreement immediately where serious misconduct, fraud, misuse of funds or other material breach is established or urgent protective action is required.",
        "19.4. The Farmer shall not abandon the animal or terminate custody without arranging an orderly handover.",
        "19.5. Upon termination, the Farmer shall cooperate with Hadiana and the Supervisor to return or transfer the animal to another approved custodian.",
        "19.6. Termination shall not automatically remove any accrued financial entitlement or responsibility arising from an established breach.",
        "19.7. Any ongoing livestock project shall be transferred, sold or otherwise settled in accordance with the relevant Investor agreement.",
      ),

      h("20. Liability and Responsibility"),
      ...ps(
        "20.1. The Farmer shall take reasonable care of the livestock in accordance with applicable law and this Agreement.",
        "20.2. The Farmer shall be responsible for direct losses arising from proven fraud, wilful misconduct, serious negligence, misuse of funds or material breach of this Agreement, subject to applicable law.",
        "20.3. The Farmer shall not automatically be liable for genuine unavoidable livestock losses where reasonable care has been exercised.",
        "20.4. Hadiana shall not be financially responsible for genuine unavoidable livestock losses merely because it facilitated the project.",
        "20.5. Nothing in this Agreement excludes any liability that cannot legally be excluded.",
      ),

      h("21. Dispute Resolution"),
      ...ps(
        "21.1. Any dispute arising from this Agreement shall initially be referred to Hadiana's management.",
        "21.2. The Parties shall attempt to resolve disputes through good-faith discussion.",
        "21.3. Where appropriate, the Parties may agree to mediation.",
        "21.4. Unresolved disputes may be referred to the competent courts or authorities of Bangladesh.",
        "21.5. Nothing prevents either Party from reporting suspected criminal activity or seeking urgent legal relief.",
      ),

      h("22. Governing Law"),
      ...ps(
        "This Agreement shall be governed by and interpreted in accordance with the laws of the People's Republic of Bangladesh.",
        "Any proceedings shall be subject to the competent courts and authorities of Bangladesh, as applicable.",
      ),

      h("23. General Provisions"),
      ...ps(
        "23.1. This Agreement establishes the general contractual relationship between Hadiana and the Farmer.",
        "23.2. Each livestock project shall be recorded in a separate Project Confirmation Sheet.",
        "23.3. The Project Confirmation Sheet shall identify the Investor, animal, investment amount, Farmer, Supervisor, farm location and project period.",
        "23.4. Any additional project-specific arrangements must be documented and accepted by the relevant Parties.",
        "23.5. If any provision is held invalid or unenforceable, the remaining provisions shall continue to apply to the extent permitted by law.",
        "23.6. Electronic records and digital acceptance may be used as evidence of agreement, subject to applicable law.",
      ),

      h("Signatures"),
      platformSignature("FOR HADIANA – THE PLATFORM OWNER"),
      {
        k: "sign",
        title: "THE FARMER",
        rows: [
          ["Full Name", f.name],
          ["National ID Number", f.nid],
          ["Permanent Address", f.permanentAddress],
          ["Mobile Number", f.phone],
          ["Signature / Thumb Impression", ""],
          ["Date", ""],
        ],
      },
      witness(1),
      witness(2),

      h("Schedule A – Individual Farmer and Livestock Project Confirmation"),
      p("This Schedule shall be completed for every livestock project allocated to the Farmer."),
      {
        k: "table",
        head: ["Particulars", "Details"],
        rows: [
          ["Project ID", pr.projectId],
          ["Investment Plan", pr.plan],
          ["Investor's Name", input.investor.name],
          ["Investor's Account ID", input.investor.accountId],
          ["Animal Type", pr.animalType],
          ["Breed", pr.breed],
          ["Age", pr.age],
          ["Gender", pr.gender],
          ["Number of Animals", pr.animals],
          ["Ear Tag / Identification", pr.earTags],
          ["Purchase Price", pr.actualPurchase],
          ["Care and Emergency Budget", pr.careAllowance],
          ["Total Project Investment", pr.totalDeposited],
          ["Purchase Date", pr.purchaseDate],
          ["Farmer's Name", f.name],
          ["Farm Location", pr.farmLocation],
          ["Supervisor's Name", input.supervisorName],
          ["Project Commencement Date", pr.commencement],
          ["Expected Completion Date", pr.expectedCompletion],
          ["Approved Feeding Plan", ""],
        ],
      },
      p("Ownership and Custody Confirmation", true),
      ...ps(
        "The Farmer confirms receipt of the livestock identified above and acknowledges that it belongs to the Investor following valid purchase and transfer of ownership.",
        "The Farmer agrees to hold the animal as custodian and fulfil all responsibilities under this Agreement.",
      ),
      {
        k: "sign",
        title: "",
        rows: [
          ["Farmer's Signature", ""],
          ["Hadiana Authorised Representative", ""],
          ["Date", ""],
        ],
      },

      h("Schedule B – Farmer's Receipt and Custody Acknowledgement"),
      p("I, the undersigned Farmer, confirm that:"),
      ...ps(
        "1. I have received the livestock identified in Schedule A.",
        "2. I acknowledge that the animal belongs to the named Investor.",
        "3. I understand that I am holding the animal as custodian, not as its owner.",
        "4. I agree to provide proper feeding, water, shelter and veterinary care.",
        "5. I agree not to sell, transfer or pledge the animal without authorisation.",
        "6. I agree to cooperate with Hadiana and the appointed Supervisor.",
        "7. I agree to provide accurate project reports and updates.",
        "8. I understand that I am entitled to 60% of realised net profit only where a positive net profit exists and the Investor's available original capital has been returned first.",
        "9. I understand that I am not automatically required to reimburse the Investor for genuine unavoidable animal losses where I have fulfilled my responsibilities.",
        "10. I understand that fraud, serious negligence, animal cruelty or deliberate misconduct may result in termination and legal action.",
      ),
      {
        k: "sign",
        title: "",
        rows: [
          ["Farmer's Name", f.name],
          ["Investor's Name", input.investor.name],
          ["Project ID", pr.projectId],
          ["Animal Identification", pr.earTags],
          ["Farmer's Signature / Thumb Impression", ""],
          ["Supervisor's Name", input.supervisorName],
          ["Supervisor's Signature", ""],
          ["Date", ""],
        ],
      },
    ],
  };
}

// ─── Supervisor ───────────────────────────────────────────────────────────────

export interface SupervisorAgreementInput {
  reference: string;
  effectiveDate: string;
  issuedOn: string;
  supervisor: Person;
  supervisorId: string;
  area: string;
  appointmentDate: string;
  farmers: string;
  projects: string;
}

export function supervisorAgreement(input: SupervisorAgreementInput): AgreementDoc {
  const s = input.supervisor;
  return {
    title: "Supervisor Appointment and Service Agreement",
    fileName: "supervisor-agreement",
    meta: meta(input.reference, input.effectiveDate, input.issuedOn),
    blocks: [
      h("1. Parties to the Agreement"),
      p("This Agreement is made between:"),
      ...platformParty("PARTY 1 – THE PLATFORM OWNER"),
      p("AND"),
      p("PARTY 2 – THE SUPERVISOR", true),
      {
        k: "fields",
        rows: [
          ["Full Name", s.name],
          ["National ID Number", s.nid],
          ["Address", s.address],
          ["Mobile Number", s.phone],
          ["Email", s.email],
          ["Bank / Digital Wallet Details", s.payout],
        ],
      },
      p('Hereinafter referred to as "the Supervisor". Hadiana and the Supervisor shall collectively be referred to as "the Parties".'),

      h("2. Purpose of the Agreement"),
      ...ps(
        "2.1. Hadiana operates an agricultural and livestock investment facilitation platform connecting Investors with Farmers undertaking cattle, goat and other approved livestock fattening projects in Bangladesh.",
        "2.2. Hadiana appoints the Supervisor to recruit suitable Farmers, monitor livestock projects, provide monthly progress reports and coordinate the final sale of livestock.",
        "2.3. The Supervisor shall act as Hadiana's appointed project representative within the authority granted under this Agreement.",
        "2.4. The Supervisor shall receive 5% of the realised net profit from each successfully completed and profitable project assigned to them.",
        "2.5. This Agreement establishes the Supervisor's responsibilities, authority, remuneration and obligations towards Hadiana.",
      ),

      h("3. Supervisor's Main Responsibilities"),
      p("The Supervisor shall be responsible for:"),
      ul(
        "Recruiting suitable Farmers for Hadiana livestock projects.",
        "Verifying Farmer identity and farm locations.",
        "Assisting with project registration.",
        "Coordinating livestock purchase and allocation.",
        "Monitoring Farmers and livestock.",
        "Conducting farm inspections.",
        "Reviewing feeding and veterinary records.",
        "Collecting photographs and videos.",
        "Preparing monthly progress reports.",
        "Updating the Hadiana project dashboard.",
        "Reporting problems, incidents and irregularities.",
        "Assisting Farmers with livestock sales.",
        "Ensuring sale proceeds are deposited through Hadiana's approved payment arrangements.",
      ),
      p("The Supervisor shall carry out these duties honestly, carefully and professionally."),

      h("4. Farmer Recruitment and Registration"),
      ...ps(
        "4.1. The Supervisor shall identify and recruit suitable Farmers.",
        "4.2. Before recommending a Farmer, the Supervisor shall conduct reasonable checks, including:",
      ),
      ul(
        "National ID and personal details.",
        "Residential address.",
        "Farm location.",
        "Livestock farming experience.",
        "Farm accommodation and facilities.",
        "Feeding arrangements.",
        "Access to veterinary services.",
        "General suitability for livestock management.",
      ),
      ...ps(
        "4.3. The Supervisor shall submit the Farmer's details to Hadiana for approval.",
        "4.4. The Supervisor shall ensure that each approved Farmer signs the relevant Hadiana Farmer Agreement before receiving investor-owned livestock.",
        "4.5. The Supervisor must not knowingly recommend unsuitable Farmers or provide false information about their background or farming facilities.",
        "4.6. Hadiana retains the final authority to approve or reject any Farmer.",
      ),

      h("5. Investor and Livestock Ownership"),
      ...ps(
        "5.1. The Supervisor acknowledges that livestock purchased using Investor funds belongs to the respective Investor following valid purchase and transfer of ownership.",
        "5.2. The Supervisor shall ensure that each animal is correctly identified and recorded against the relevant Investor's project.",
        "5.3. The Supervisor shall assist in maintaining:",
      ),
      ul(
        "Investor's name.",
        "Project identification number.",
        "Animal photographs.",
        "Ear tag or identification number, where available.",
        "Animal type and breed.",
        "Purchase price and date.",
        "Farmer's name.",
        "Farm location.",
        "Purchase receipt and ownership documentation.",
      ),
      ...ps(
        "5.4. The Farmer shall receive the animal as custodian and livestock manager.",
        "5.5. The Supervisor shall not claim any ownership interest in investor-funded livestock.",
        "5.6. The Supervisor shall ensure that the Farmer does not sell, transfer, pledge or dispose of the animal without proper authorisation.",
      ),

      h("6. Farm Inspection and Monitoring"),
      ...ps(
        "6.1. The Supervisor shall monitor all livestock projects assigned to them.",
        "6.2. The Supervisor shall conduct at least one physical inspection per project every calendar month, unless Hadiana approves an alternative arrangement.",
        "6.3. During inspections, the Supervisor shall check:",
      ),
      ul(
        "General animal health.",
        "Feeding and nutrition.",
        "Availability of clean water.",
        "Accommodation and shelter.",
        "Farm cleanliness and hygiene.",
        "Veterinary treatment and vaccination.",
        "General animal development.",
        "Farmer compliance with the project agreement.",
      ),
      ...ps(
        "6.4. The Supervisor shall maintain inspection records.",
        "6.5. Photographs and videos should be collected during farm inspections.",
        "6.6. Any serious concern must be reported to Hadiana immediately.",
        "6.7. The Supervisor shall recommend corrective measures where necessary.",
      ),

      h("7. Monthly Progress Reporting"),
      ...ps(
        "7.1. The Supervisor shall prepare a monthly progress report for every assigned livestock project.",
        "7.2. Monthly reports shall normally be submitted no later than the fifth working day after the end of each calendar month.",
        "7.3. Reports shall include:",
      ),
      ul(
        "Project reference number.",
        "Investor's name.",
        "Farmer's name.",
        "Animal identification.",
        "Current animal condition.",
        "Feeding arrangements.",
        "Veterinary and vaccination updates.",
        "Estimated weight and growth.",
        "Recent photographs.",
        "Farm inspection details.",
        "Any problems or incidents.",
        "Expected sale period.",
        "Supervisor's comments.",
      ),
      ...ps(
        "7.4. The Supervisor shall upload reports to the Hadiana dashboard.",
        "7.5. Relevant information shall be available to the Investor, Farmer and Supervisor through their authorised accounts.",
        "7.6. All reports must be accurate and honest.",
        "7.7. Fabricated photographs, false records and misleading progress reports are strictly prohibited.",
      ),

      h("8. Incident Reporting"),
      ...ps(
        "8.1. The Supervisor must immediately inform Hadiana of any serious incident affecting an assigned livestock project.",
        "8.2. Incidents include:",
      ),
      ul(
        "Animal illness or serious injury.",
        "Animal death.",
        "Theft or disappearance.",
        "Farmer negligence or misconduct.",
        "Misuse of investment funds.",
        "Unauthorised livestock sale.",
        "Animal cruelty.",
        "Major operational difficulties.",
      ),
      ...ps(
        "8.3. The Supervisor shall provide available photographs, supporting documents and other relevant evidence.",
        "8.4. The Supervisor shall assist Hadiana in investigating incidents.",
      ),

      h("9. Animal Death, Disease and Theft"),
      p("9.1. Animal death", true),
      p("Where an animal dies from genuine disease or natural causes despite reasonable care:"),
      ul(
        "The Investor shall bear the financial investment loss.",
        "The Farmer shall not automatically be required to repay the investment capital.",
        "The Supervisor shall not be personally responsible for the loss merely because the project was assigned to them.",
        "Hadiana shall not be financially responsible merely because it facilitated the project.",
      ),
      p("The Supervisor must ensure that the Farmer reports the death immediately and provides available veterinary or other supporting evidence."),
      p("9.2. Theft", true),
      p("In the event of livestock theft, the Supervisor shall:"),
      ul(
        "Inform Hadiana immediately.",
        "Assist the Farmer in reporting the theft.",
        "Report the incident to the local police on behalf of, or in coordination with, the Investor and Hadiana, where legally authorised.",
        "Assist in obtaining the appropriate General Diary (GD), First Information Report (FIR) or other police documentation.",
        "Cooperate with the police investigation.",
        "Update Hadiana and the relevant Investor.",
      ),
      p("Where theft occurs despite reasonable security and proper care, the Supervisor shall not automatically be personally liable for the Investor's financial loss."),
      p("9.3. Negligence and misconduct", true),
      p("These protections do not apply where the loss results from the Supervisor's proven fraud, serious negligence, wilful misconduct or deliberate breach of this Agreement."),

      h("10. Act of God and Force Majeure"),
      p("The Supervisor shall not be financially responsible for genuine unavoidable animal losses caused by events beyond reasonable control, including:"),
      ul("Floods.", "Cyclones.", "Earthquakes.", "Severe storms.", "Natural disasters.", "Other qualifying force majeure events."),
      ...ps(
        "The Supervisor must promptly report such incidents to Hadiana and assist in obtaining relevant information and evidence.",
        "This protection does not apply to fraud, serious negligence or deliberate misconduct.",
      ),

      h("11. Livestock Sale and Settlement"),
      ...ps(
        "11.1. At the end of the agreed farming period, the Supervisor shall assist the Farmer in arranging the sale of the livestock.",
        "11.2. The Supervisor shall seek a reasonable market price and obtain suitable buyer offers where practicable.",
        "11.3. The Supervisor must obtain the required sale authorisation from Hadiana and comply with any investor-specific sale instructions.",
        "11.4. The Supervisor shall record:",
      ),
      ul(
        "Animal identification.",
        "Sale date.",
        "Buyer's details, where appropriate.",
        "Final sale price.",
        "Payment confirmation.",
        "Sale receipt or transaction evidence.",
      ),
      ...ps(
        "11.5. The full sale proceeds shall be deposited through Hadiana's approved payment and settlement arrangements.",
        "11.6. The Supervisor shall not retain, divert or distribute sale proceeds through a personal bank or digital wallet account.",
        "11.7. Hadiana shall administer the return of investment capital and profit distribution.",
        "11.8. The Supervisor shall not make unauthorised deductions from the sale proceeds.",
      ),

      h("12. Failed Project and Early Liquidation"),
      ...ps(
        "12.1. A project may fail or become commercially impractical before the planned completion date.",
        "12.2. Where the animal remains alive and available for sale, the Supervisor shall arrange and coordinate its sale.",
        "12.3. The full actual sale proceeds shall be deposited through Hadiana's approved settlement arrangement.",
        "12.4. The full actual sale proceeds shall be credited to the Investor's Hadiana Platform Account, subject to applicable statutory deductions and separately allocated payment-provider charges.",
        "12.5. In the case of a failed project:",
      ),
      ul(
        "The Farmer shall not receive the normal 60% profit share.",
        "The Supervisor shall not receive the normal 5% profit share.",
        "Hadiana shall not receive its normal 5% platform share.",
        "The normal profit-sharing arrangement shall not apply.",
      ),
      ...ps(
        "12.6. The Investor shall receive the amount actually recovered through the sale, which may be less than the original investment.",
        "12.7. Where the Investor agrees to receive the animal instead of selling it, the Supervisor shall coordinate and document its return.",
      ),

      h("13. Supervisor's Profit-Sharing Entitlement"),
      ...ps(
        "13.1. In consideration of the Supervisor's services, Hadiana agrees to pay the Supervisor 5% of the realised net profit from each successfully completed and profitable project assigned to them.",
        "13.2. The standard profit-sharing arrangement is:",
      ),
      SPLIT_TABLE,
      ...ps(
        "13.3. The Investor's available original investment capital must be returned first before any profit distribution.",
        "13.4. The Supervisor's 5% share shall be calculated only on the remaining positive net profit.",
        "13.5. No standard profit-sharing payment is due to the Supervisor where no positive net profit is generated.",
        "13.6. No standard profit-sharing payment is due for a failed-project liquidation.",
        "13.7. The Supervisor's earned profit share shall be credited to their designated Hadiana Platform Account or paid through an approved payment channel following project settlement.",
        "13.8. Any separately approved operational expenses shall be reimbursed only in accordance with Hadiana's written expense approval procedure.",
      ),

      h("14. Bank and Digital Wallet Charges"),
      ...ps(
        "14.1. Bank transfer fees, digital wallet charges, mobile financial service fees and external payment processing charges shall be borne by the respective parties.",
        "14.2. Hadiana shall not bear or subsidise the Supervisor's external transaction charges.",
        "14.3. Any applicable withdrawal charges on the Supervisor's earnings shall be the Supervisor's responsibility.",
        "14.4. No undisclosed deduction shall be made from the Supervisor's agreed profit entitlement.",
        "14.5. Amounts held in the Supervisor's Hadiana Platform Account shall not earn interest.",
      ),

      h("15. Authority and Restrictions"),
      ...ps(
        "15.1. The Supervisor may perform only the duties expressly authorised by Hadiana.",
        "15.2. The Supervisor may coordinate livestock purchases, farmer inspections and livestock sales within the approved project instructions.",
        "15.3. The Supervisor shall not:",
      ),
      ul(
        "Change investment or profit-sharing percentages.",
        "Guarantee investment returns.",
        "Guarantee the return of investor capital.",
        "Borrow money in Hadiana's name.",
        "Enter into unauthorised financial agreements.",
        "Collect investor funds into personal accounts.",
        "Retain or divert livestock sale proceeds.",
        "Change livestock ownership records without proper authority.",
        "Appoint another Supervisor without Hadiana's written approval.",
        "Receive unauthorised commissions from Farmers, suppliers or buyers.",
      ),
      ...ps(
        "15.4. Any authority to execute a livestock sale must be provided in writing for the relevant project.",
        "15.5. The Supervisor shall promptly follow Hadiana's lawful operational instructions.",
      ),

      h("16. Professional Conduct and Conflict of Interest"),
      ...ps(
        "16.1. The Supervisor shall act honestly, fairly and professionally.",
        "16.2. Any personal or business relationship with a Farmer, livestock supplier or buyer must be disclosed to Hadiana.",
        "16.3. The Supervisor shall not secretly accept commissions, gifts, personal payments or benefits from Farmers or buyers.",
        "16.4. The Supervisor shall not manipulate livestock purchase or sale prices.",
        "16.5. The Supervisor shall not provide preferential treatment to a participant for personal gain.",
        "16.6. Hadiana may remove a Supervisor from a project where an undisclosed conflict of interest exists.",
      ),

      h("17. Confidentiality and Data Protection"),
      ...ps(
        "17.1. The Supervisor shall keep Investor, Farmer and project information confidential.",
        "17.2. Confidential information includes personal details, financial information, investment amounts, animal ownership records, project reports and internal Hadiana business information.",
        "17.3. The Supervisor shall not disclose or use confidential information for personal purposes.",
        "17.4. The Supervisor shall protect login credentials and avoid unauthorised access to the Hadiana dashboard.",
        "17.5. Any suspected data breach or unauthorised disclosure must be reported immediately.",
        "17.6. These obligations shall continue after termination of this Agreement.",
      ),

      h("18. Fraud, Misconduct and Blacklisting"),
      ...ps(
        "18.1. Hadiana maintains a zero-tolerance policy towards fraud, theft, corruption, animal cruelty, misuse of investment funds and deliberate false reporting.",
        "18.2. Where serious misconduct is suspected, Hadiana may temporarily suspend the Supervisor's appointment while an investigation is conducted.",
        "18.3. Where sufficient evidence establishes serious misconduct, Hadiana may:",
      ),
      ul(
        "Terminate the Supervisor's appointment.",
        "Remove the Supervisor's access to the dashboard.",
        "Withhold disputed remuneration where legally justified.",
        "Blacklist the Supervisor from future projects.",
        "Preserve relevant records.",
        "Report suspected criminal activity to the appropriate authorities.",
        "Pursue lawful recovery of proven financial losses.",
      ),
      p("18.4. The Supervisor shall be given a reasonable opportunity to respond to allegations, except where immediate protective action is necessary."),

      h("19. Term and Termination"),
      ...ps(
        "19.1. This Agreement shall commence on the date of signing and remain effective until terminated.",
        "19.2. Either Party may terminate the Agreement by providing 30 days' written notice.",
        "19.3. Hadiana may terminate the appointment immediately in cases involving established serious misconduct, fraud, misuse of funds or a material breach requiring urgent action.",
        "19.4. The Supervisor may request termination where they are unable to continue their responsibilities, subject to an orderly handover.",
        "19.5. The Supervisor shall transfer all outstanding projects, records and relevant information to another Supervisor appointed by Hadiana.",
        "19.6. The Supervisor shall return Hadiana documents, equipment and access credentials upon termination.",
        "19.7. Accrued and properly earned profit-sharing entitlements shall remain payable following termination, subject to final project settlement and any lawful deductions.",
        "19.8. Termination shall not remove existing Investor ownership rights or other accrued contractual obligations.",
      ),

      h("20. Liability and Indemnity"),
      ...ps(
        "20.1. The Supervisor shall be responsible for direct losses caused by their proven fraud, wilful misconduct, serious negligence or material breach of this Agreement, subject to applicable law.",
        "20.2. Hadiana shall not hold the Supervisor personally liable for genuine unavoidable livestock losses where the Supervisor has properly performed their duties.",
        "20.3. The Supervisor shall not be responsible merely because an investment project fails to generate profit.",
        "20.4. Hadiana shall reasonably support the Supervisor in relation to lawful activities undertaken in good faith and within their authorised duties.",
        "20.5. Nothing in this Agreement excludes liability that cannot legally be excluded.",
      ),

      h("21. Independent Service and Employment Status"),
      ...ps(
        "21.1. This Agreement establishes the Supervisor's appointment and service responsibilities.",
        "21.2. The Parties intend the arrangement to operate as a project-based supervisory service relationship rather than an employment arrangement, subject always to the actual working relationship and applicable Bangladesh law.",
        "21.3. The Supervisor shall not represent themselves as an owner, director or general legal representative of Hadiana.",
        "21.4. The Supervisor shall not have authority to bind Hadiana except where expressly authorised in writing.",
        "21.5. Any applicable statutory rights shall remain unaffected.",
      ),

      h("22. Dispute Resolution"),
      ...ps(
        "22.1. Any dispute shall initially be referred to Hadiana's management.",
        "22.2. Both Parties shall attempt to resolve disputes through good-faith discussion.",
        "22.3. Where appropriate, the Parties may agree to mediation.",
        "22.4. Unresolved disputes may be referred to the competent courts or authorities of Bangladesh.",
      ),

      h("23. Governing Law"),
      ...ps(
        "This Agreement shall be governed by the laws of the People's Republic of Bangladesh.",
        "Any proceedings shall be subject to the jurisdiction of the competent courts and authorities of Bangladesh, where applicable.",
      ),

      h("24. General Provisions"),
      ...ps(
        "24.1. This Agreement constitutes the main contractual arrangement between Hadiana and the Supervisor.",
        "24.2. Individual project allocations shall be recorded in a separate Project Assignment Sheet.",
        "24.3. Any additional authority granted to the Supervisor must be documented in writing.",
        "24.4. If any provision is found invalid or unenforceable, the remaining provisions shall continue to apply to the extent permitted by law.",
        "24.5. Electronic records and digital acceptance may be used as evidence of agreement, subject to applicable law.",
      ),

      h("Signatures"),
      platformSignature("FOR HADIANA – THE PLATFORM OWNER"),
      {
        k: "sign",
        title: "THE SUPERVISOR",
        rows: [
          ["Full Name", s.name],
          ["National ID Number", s.nid],
          ["Address", s.address],
          ["Mobile Number", s.phone],
          ["Signature", ""],
          ["Date", ""],
        ],
      },
      witness(1),
      witness(2),

      h("Schedule A – Supervisor Appointment"),
      {
        k: "table",
        head: ["Particulars", "Details"],
        rows: [
          ["Supervisor ID", input.supervisorId],
          ["Supervisor's Name", s.name],
          ["National ID Number", s.nid],
          ["Assigned District / Area", input.area],
          ["Appointment Date", input.appointmentDate],
          ["Number of Farmers Assigned", input.farmers],
          ["Number of Livestock Projects", input.projects],
          ["Reporting Manager", ""],
          ["Monthly Inspection Requirement", "At least once per project"],
          ["Monthly Reporting Deadline", "Fifth working day of following month"],
          ["Supervisor Profit Share", "5% of realised net profit"],
        ],
      },
      p("The Supervisor confirms acceptance of the appointment and agrees to perform the duties described in this Agreement."),
      {
        k: "sign",
        title: "",
        rows: [
          ["Supervisor's Signature", ""],
          ["Hadiana Representative", ""],
          ["Date", ""],
        ],
      },
    ],
  };
}

/** Schedule B of the Supervisor agreement: one project assigned to the supervisor. */
export function supervisorProjectRecord(input: ProjectAgreementInput): AgreementDoc {
  const pr = input.project;
  return {
    title: "Project Assignment Record",
    fileName: "project-assignment",
    meta: [
      ["Schedule B to the", "Supervisor Appointment and Service Agreement"],
      ["Project ID", pr.projectId || "____________"],
      ["Website", C.website],
      ...(input.issuedOn ? ([["Generated from Hadiana records on", input.issuedOn]] as Array<[string, string]>) : []),
    ],
    blocks: [
      h("Schedule B – Project Assignment Record"),
      p("A separate record should be completed for every livestock project assigned to the Supervisor."),
      {
        k: "table",
        head: ["Particulars", "Details"],
        rows: [
          ["Project ID", pr.projectId],
          ["Investment Plan", pr.plan],
          ["Investor Name", input.investor.name],
          ["Animal Type", pr.animalType],
          ["Animal Identification", pr.earTags],
          ["Farmer Name", input.farmer?.name ?? ""],
          ["Farm Location", pr.farmLocation],
          ["Purchase Price", pr.actualPurchase],
          ["Project Commencement Date", pr.commencement],
          ["Expected Completion Date", pr.expectedCompletion],
          ["Assigned Supervisor", input.supervisorName],
          ["Inspection Frequency", "Monthly"],
          ["Reporting Status", ""],
        ],
      },
      {
        k: "sign",
        title: "",
        rows: [
          ["Hadiana Authorisation", ""],
          ["Supervisor Acknowledgement", ""],
          ["Date", ""],
        ],
      },
    ],
  };
}
