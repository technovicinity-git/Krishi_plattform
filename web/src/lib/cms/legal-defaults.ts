import type { Lang, LegalPage, LegalText } from "./content";

/**
 * Starter text for the Privacy Policy and Terms and Conditions pages, shown
 * until an admin saves their own in CMS → Privacy / Terms. Written from how
 * the platform works; have it reviewed by a lawyer before relying on it.
 *
 * Format of body: "## " starts a heading, "- " a bullet, a blank line a new
 * paragraph.
 */
export const LEGAL_DEFAULTS: Record<LegalPage, Record<Lang, LegalText>> = {
  privacy: {
    en: {
      title: "Privacy Policy",
      intro:
        "How Green Aro Bangladesh Ltd, trading as Hadiana.com (\"Hadiana\", \"we\"), collects, uses and protects your personal information.",
      body: `## Who we are
Hadiana is a livestock investment platform operated by Green Aro Bangladesh Ltd, trading as Hadiana.com. It connects investors with supervisors and partner farmers in Bangladesh. This policy applies to our website and mobile app.

## What we collect
- Account details: your name, phone number, email address (optional) and password (stored only in encrypted, hashed form).
- Identity (KYC) details: your National ID (NID) number and photos, profile photo, date of birth and address.
- Payment details: deposit proofs, transaction IDs, online payment records, and the bank or mobile banking account where you want to receive money.
- Investment and farm records: your interests, investments, wallet transactions, and the updates, photos, expenses and sale records linked to your batches.
- Technical details: your IP address, device and browser type, and sign-in times, used for security.

## How we use it
- To create and secure your account and verify your phone number.
- To check your identity before you invest, supervise or farm on Hadiana, as required for a financial platform.
- To process deposits, investments, settlements and withdrawals, and keep accurate records.
- To show you updates about the animals and batches you are part of.
- To send you service messages about your account, payments and investments.
- To send promotional messages and new investment-plan announcements, only if you agreed to receive them.
- To prevent fraud and misuse, and to meet our legal obligations.

## Who can see your information
- The supervisor who handles your interest or batch sees the details needed to do that work (for example your name and phone number).
- Farmers see the details needed to raise the animals, not your identity documents.
- Our staff see what they need to review KYC, payments and withdrawals.
- Service providers who host our systems or process payments (for example SSLCommerz) receive only what they need to provide their service.
- Government or regulatory authorities, when the law requires it.
We do not sell your personal information.

## How we protect it
Identity documents and payment proofs are kept in private storage and shown only through short-lived links. Passwords are stored as one-way hashes. Access to our systems is limited to authorised staff and every admin action is logged.

## How long we keep it
We keep your account and transaction records for as long as your account is open and afterwards for as long as the law requires for financial records. Promotional preferences are kept until you change them.

## Your choices and rights
- You can see and update your profile details in your account.
- You can stop promotional messages at any time by contacting us. Service messages about your account and money cannot be turned off while your account is active.
- You can ask us for a copy of your personal information, or ask us to correct it.
- You can ask us to close your account. Records we must keep by law are kept even after closing.

## Changes to this policy
We may update this policy. When we make important changes we will tell you on the website or in the app. The date at the top shows when it last changed.

## Contact
For any question about your privacy, contact Green Aro Bangladesh Ltd (Hadiana.com) through the contact details on our website or app.`,
    },
    bn: {
      title: "গোপনীয়তা নীতি",
      intro:
        "Green Aro Bangladesh Ltd, ট্রেডিং অ্যাজ Hadiana.com (\"হাদিয়ানা\", \"আমরা\") কীভাবে আপনার ব্যক্তিগত তথ্য সংগ্রহ, ব্যবহার ও সুরক্ষা করে।",
      body: `## আমরা কারা
হাদিয়ানা একটি পশুসম্পদ বিনিয়োগ প্ল্যাটফর্ম, যা Green Aro Bangladesh Ltd (ট্রেডিং অ্যাজ Hadiana.com) পরিচালনা করে। এটি বাংলাদেশে বিনিয়োগকারীদের পরিদর্শক ও অংশীদার কৃষকদের সাথে যুক্ত করে। এই নীতি আমাদের ওয়েবসাইট ও মোবাইল অ্যাপের জন্য প্রযোজ্য।

## আমরা কী তথ্য সংগ্রহ করি
- অ্যাকাউন্টের তথ্য: আপনার নাম, ফোন নম্বর, ইমেইল (ঐচ্ছিক) এবং পাসওয়ার্ড (শুধু এনক্রিপ্ট করা হ্যাশ আকারে সংরক্ষিত)।
- পরিচয় (কেওয়াইসি) তথ্য: জাতীয় পরিচয়পত্র (এনআইডি) নম্বর ও ছবি, প্রোফাইল ছবি, জন্মতারিখ ও ঠিকানা।
- পেমেন্টের তথ্য: জমার প্রমাণ, লেনদেন আইডি, অনলাইন পেমেন্টের রেকর্ড এবং যে ব্যাংক বা মোবাইল ব্যাংকিং অ্যাকাউন্টে আপনি টাকা নিতে চান।
- বিনিয়োগ ও খামারের রেকর্ড: আপনার আগ্রহ, বিনিয়োগ, ওয়ালেট লেনদেন এবং আপনার ব্যাচের আপডেট, ছবি, খরচ ও বিক্রয়ের রেকর্ড।
- প্রযুক্তিগত তথ্য: নিরাপত্তার জন্য আপনার আইপি ঠিকানা, ডিভাইস ও ব্রাউজারের ধরন এবং লগইনের সময়।

## আমরা তথ্য কীভাবে ব্যবহার করি
- আপনার অ্যাকাউন্ট তৈরি ও সুরক্ষিত রাখতে এবং ফোন নম্বর যাচাই করতে।
- হাদিয়ানায় বিনিয়োগ, পরিদর্শন বা খামার পরিচালনার আগে আপনার পরিচয় যাচাই করতে।
- জমা, বিনিয়োগ, নিষ্পত্তি ও উত্তোলন সম্পন্ন করতে এবং সঠিক রেকর্ড রাখতে।
- আপনি যে পশু ও ব্যাচের অংশ, তার আপডেট দেখাতে।
- আপনার অ্যাকাউন্ট, পেমেন্ট ও বিনিয়োগ সম্পর্কে সেবা-বার্তা পাঠাতে।
- আপনি সম্মতি দিলে তবেই প্রচারমূলক বার্তা ও নতুন বিনিয়োগ পরিকল্পনার ঘোষণা পাঠাতে।
- প্রতারণা ও অপব্যবহার রোধ করতে এবং আইনি বাধ্যবাধকতা পূরণ করতে।

## কারা আপনার তথ্য দেখতে পায়
- যে পরিদর্শক আপনার আগ্রহ বা ব্যাচ দেখাশোনা করেন, তিনি সেই কাজের জন্য প্রয়োজনীয় তথ্য দেখেন (যেমন আপনার নাম ও ফোন নম্বর)।
- কৃষকরা পশু পালনের জন্য প্রয়োজনীয় তথ্য দেখেন, আপনার পরিচয়পত্র নয়।
- আমাদের কর্মীরা কেওয়াইসি, পেমেন্ট ও উত্তোলন যাচাইয়ের জন্য প্রয়োজনীয় তথ্য দেখেন।
- যেসব সেবাদাতা আমাদের সিস্টেম হোস্ট করে বা পেমেন্ট প্রক্রিয়া করে (যেমন SSLCommerz), তারা শুধু তাদের সেবার জন্য প্রয়োজনীয় তথ্য পায়।
- আইন অনুযায়ী প্রয়োজন হলে সরকারি বা নিয়ন্ত্রক কর্তৃপক্ষ।
আমরা আপনার ব্যক্তিগত তথ্য বিক্রি করি না।

## আমরা তথ্য কীভাবে সুরক্ষিত রাখি
পরিচয়পত্র ও পেমেন্টের প্রমাণ ব্যক্তিগত স্টোরেজে রাখা হয় এবং শুধু স্বল্পমেয়াদি লিংকের মাধ্যমে দেখানো হয়। পাসওয়ার্ড একমুখী হ্যাশ হিসেবে সংরক্ষিত। আমাদের সিস্টেমে শুধু অনুমোদিত কর্মীদের প্রবেশাধিকার আছে এবং প্রতিটি অ্যাডমিন কাজ লগ করা হয়।

## আমরা তথ্য কতদিন রাখি
আপনার অ্যাকাউন্ট চালু থাকা পর্যন্ত এবং তারপর আর্থিক রেকর্ডের জন্য আইনে যতদিন প্রয়োজন, ততদিন আমরা অ্যাকাউন্ট ও লেনদেনের রেকর্ড রাখি। প্রচারমূলক বার্তার পছন্দ আপনি পরিবর্তন না করা পর্যন্ত রাখা হয়।

## আপনার পছন্দ ও অধিকার
- আপনার অ্যাকাউন্টে প্রোফাইলের তথ্য দেখতে ও হালনাগাদ করতে পারেন।
- আমাদের সাথে যোগাযোগ করে যেকোনো সময় প্রচারমূলক বার্তা বন্ধ করতে পারেন। অ্যাকাউন্ট চালু থাকা অবস্থায় অ্যাকাউন্ট ও টাকা সংক্রান্ত সেবা-বার্তা বন্ধ করা যায় না।
- আপনার ব্যক্তিগত তথ্যের একটি কপি চাইতে বা তা সংশোধন করতে বলতে পারেন।
- অ্যাকাউন্ট বন্ধ করতে বলতে পারেন। আইন অনুযায়ী যে রেকর্ড রাখতে হয়, তা বন্ধের পরও রাখা হবে।

## এই নীতির পরিবর্তন
আমরা এই নীতি হালনাগাদ করতে পারি। গুরুত্বপূর্ণ পরিবর্তন হলে ওয়েবসাইট বা অ্যাপে জানানো হবে। উপরের তারিখ দেখায় শেষ কবে পরিবর্তন হয়েছে।

## যোগাযোগ
আপনার গোপনীয়তা নিয়ে যেকোনো প্রশ্নে আমাদের ওয়েবসাইট বা অ্যাপে দেওয়া যোগাযোগের তথ্যের মাধ্যমে Green Aro Bangladesh Ltd (Hadiana.com)-এর সাথে যোগাযোগ করুন।`,
    },
  },
  terms: {
    en: {
      title: "Terms and Conditions",
      intro:
        "The terms for using Hadiana, operated by Green Aro Bangladesh Ltd, trading as Hadiana.com. Please read them before creating an account or investing.",
      body: `## About these terms
These terms are an agreement between you and Green Aro Bangladesh Ltd, trading as Hadiana.com ("Hadiana", "we"). By creating an account or using the website or app, you accept them. If you do not accept them, please do not use Hadiana.

## What Hadiana does
Hadiana lets investors fund livestock rearing and fattening batches (cattle, goats, sheep and buffalo) in Bangladesh. Each batch is run by a supervisor and the animals are raised by a partner farmer. Hadiana keeps the records of money in and out, and shares updates from the farm.

## Your account
- You must be at least 18 years old and give true, complete information.
- One person may have one account. Keep your password secret; you are responsible for what happens under your account.
- You must complete identity verification (KYC) before investing, and supervisors before running batches.
- We may suspend or close an account that gives false information, breaks these terms or the law, or puts others at risk.

## Investing
- Each investment plan shows the unit price, the expected duration and an estimated return range. Estimates are not promises.
- Livestock investment carries real risk: animals can fall ill or die, costs can rise and sale prices can fall. You may get back less than you invested, or nothing.
- Your money is recorded against a specific batch. Interest you express is confirmed only when your deposit is approved and units are allocated.
- Money is used for buying the animals and their care, as recorded in the batch's expenses.

## Sale, profit and loss
- When a batch's animals are sold, the sale money is settled by Hadiana. You get your capital back first, as far as the sale allows.
- Any profit is shared as shown on the plan: 60% to the farmer, 30% to the investor, 5% to the supervisor and 5% to Hadiana.
- If a batch makes a loss, the investor bears the loss; no profit share is paid.
- Your share is credited to your Hadiana wallet. You can ask to withdraw it to your own bank or mobile banking account.

## Supervisors and farmers
Supervisors and farmers must follow the care, record-keeping and reporting rules Hadiana gives them, record expenses and sales honestly, and send sale money to Hadiana as required. Hadiana reviews their records before settlement.

## Payments and withdrawals
- Deposits are made by online payment or by bank or mobile banking transfer with proof. Hadiana confirms each deposit before it counts.
- Withdrawals go only to an account in your own name. Hadiana may ask for checks before paying.
- Fees, minimum amounts and timings are shown in the app or website when they apply.

## What you must not do
- Use someone else's identity or account, or give false documents.
- Try to get into parts of Hadiana you are not allowed to use, or disrupt the service.
- Use Hadiana for money laundering, fraud or any other unlawful purpose.

## Our responsibility
We work to keep records accurate and the service available, but Hadiana is provided as it is. We are not responsible for losses caused by livestock risks described above, events beyond our reasonable control, or your own failure to keep your account safe. Nothing in these terms removes rights you have by law.

## Messages from us
We send service messages about your account, payments and investments. Promotional messages and new investment-plan announcements are sent only if you agreed to receive them.

## Changes to these terms
We may update these terms. Important changes will be shown on the website or in the app before they apply. If you keep using Hadiana after that, you accept the new terms.

## Law
These terms are governed by the laws of Bangladesh, and disputes are handled by the courts of Bangladesh.

## Contact
For questions about these terms, contact Green Aro Bangladesh Ltd (Hadiana.com) through the contact details on our website or app.`,
    },
    bn: {
      title: "শর্তাবলী",
      intro:
        "Green Aro Bangladesh Ltd, ট্রেডিং অ্যাজ Hadiana.com পরিচালিত হাদিয়ানা ব্যবহারের শর্তাবলী। অ্যাকাউন্ট খোলা বা বিনিয়োগের আগে অনুগ্রহ করে পড়ুন।",
      body: `## এই শর্তাবলী সম্পর্কে
এই শর্তাবলী আপনার এবং Green Aro Bangladesh Ltd, ট্রেডিং অ্যাজ Hadiana.com ("হাদিয়ানা", "আমরা")-এর মধ্যে একটি চুক্তি। অ্যাকাউন্ট খুলে বা ওয়েবসাইট ও অ্যাপ ব্যবহার করে আপনি এগুলো মেনে নিচ্ছেন। মেনে না নিলে অনুগ্রহ করে হাদিয়ানা ব্যবহার করবেন না।

## হাদিয়ানা কী করে
হাদিয়ানার মাধ্যমে বিনিয়োগকারীরা বাংলাদেশে পশু পালন ও মোটাতাজাকরণের ব্যাচে (গরু, ছাগল, ভেড়া ও মহিষ) অর্থায়ন করতে পারেন। প্রতিটি ব্যাচ একজন পরিদর্শক পরিচালনা করেন এবং একজন অংশীদার কৃষক পশু পালন করেন। হাদিয়ানা টাকা আসা-যাওয়ার রেকর্ড রাখে এবং খামারের আপডেট জানায়।

## আপনার অ্যাকাউন্ট
- আপনার বয়স কমপক্ষে ১৮ বছর হতে হবে এবং সত্য ও সম্পূর্ণ তথ্য দিতে হবে।
- একজন ব্যক্তি একটি অ্যাকাউন্ট রাখতে পারবেন। পাসওয়ার্ড গোপন রাখুন; আপনার অ্যাকাউন্টে যা ঘটে তার দায় আপনার।
- বিনিয়োগের আগে পরিচয় যাচাই (কেওয়াইসি) সম্পন্ন করতে হবে; পরিদর্শকদের ব্যাচ পরিচালনার আগে।
- ভুল তথ্য দিলে, এই শর্তাবলী বা আইন ভাঙলে, বা অন্যদের ঝুঁকিতে ফেললে আমরা অ্যাকাউন্ট স্থগিত বা বন্ধ করতে পারি।

## বিনিয়োগ
- প্রতিটি বিনিয়োগ পরিকল্পনায় ইউনিটের দাম, আনুমানিক মেয়াদ এবং আনুমানিক রিটার্নের সীমা দেখানো থাকে। আনুমানিক হিসাব কোনো প্রতিশ্রুতি নয়।
- পশুসম্পদ বিনিয়োগে প্রকৃত ঝুঁকি আছে: পশু অসুস্থ হতে বা মারা যেতে পারে, খরচ বাড়তে পারে এবং বিক্রয়মূল্য কমতে পারে। আপনি বিনিয়োগের চেয়ে কম, বা কিছুই ফেরত না পেতে পারেন।
- আপনার টাকা একটি নির্দিষ্ট ব্যাচের বিপরীতে রেকর্ড হয়। আপনার জমা অনুমোদিত হয়ে ইউনিট বরাদ্দ হলে তবেই আগ্রহ নিশ্চিত হয়।
- টাকা পশু কেনা ও তাদের পরিচর্যায় ব্যবহৃত হয়, যা ব্যাচের খরচে রেকর্ড থাকে।

## বিক্রয়, লাভ ও ক্ষতি
- ব্যাচের পশু বিক্রি হলে হাদিয়ানা বিক্রয়ের টাকা নিষ্পত্তি করে। বিক্রয়ে যতটা সম্ভব, আগে আপনার মূলধন ফেরত দেওয়া হয়।
- লাভ হলে পরিকল্পনায় দেখানো হারে ভাগ হয়: কৃষক ৬০%, বিনিয়োগকারী ৩০%, পরিদর্শক ৫% এবং হাদিয়ানা ৫%।
- কোনো ব্যাচে ক্ষতি হলে বিনিয়োগকারী সেই ক্ষতি বহন করেন; কোনো লাভের ভাগ দেওয়া হয় না।
- আপনার ভাগ আপনার হাদিয়ানা ওয়ালেটে জমা হয়। আপনি নিজের ব্যাংক বা মোবাইল ব্যাংকিং অ্যাকাউন্টে তা তুলে নিতে আবেদন করতে পারেন।

## পরিদর্শক ও কৃষক
পরিদর্শক ও কৃষকদের হাদিয়ানার দেওয়া পরিচর্যা, রেকর্ড রাখা ও রিপোর্ট করার নিয়ম মানতে হবে, সততার সাথে খরচ ও বিক্রয় লিখতে হবে এবং নিয়ম অনুযায়ী বিক্রয়ের টাকা হাদিয়ানায় পাঠাতে হবে। নিষ্পত্তির আগে হাদিয়ানা তাদের রেকর্ড যাচাই করে।

## পেমেন্ট ও উত্তোলন
- জমা দেওয়া যায় অনলাইন পেমেন্টে, অথবা প্রমাণসহ ব্যাংক বা মোবাইল ব্যাংকিং ট্রান্সফারে। প্রতিটি জমা গণনার আগে হাদিয়ানা নিশ্চিত করে।
- উত্তোলন শুধু আপনার নিজের নামের অ্যাকাউন্টে যায়। পরিশোধের আগে হাদিয়ানা যাচাই চাইতে পারে।
- প্রযোজ্য হলে ফি, ন্যূনতম পরিমাণ ও সময় অ্যাপ বা ওয়েবসাইটে দেখানো হয়।

## যা করা যাবে না
- অন্যের পরিচয় বা অ্যাকাউন্ট ব্যবহার করা, বা ভুয়া কাগজপত্র দেওয়া।
- হাদিয়ানার যে অংশে আপনার অনুমতি নেই সেখানে ঢোকার চেষ্টা করা, বা সেবায় বিঘ্ন ঘটানো।
- মানি লন্ডারিং, প্রতারণা বা অন্য কোনো বেআইনি কাজে হাদিয়ানা ব্যবহার করা।

## আমাদের দায়
আমরা রেকর্ড সঠিক ও সেবা চালু রাখতে কাজ করি, তবে হাদিয়ানা যেমন আছে তেমনভাবে দেওয়া হয়। উপরে বর্ণিত পশুসম্পদের ঝুঁকি, আমাদের যুক্তিসঙ্গত নিয়ন্ত্রণের বাইরের ঘটনা, বা আপনার অ্যাকাউন্ট নিরাপদ না রাখার কারণে হওয়া ক্ষতির দায় আমাদের নয়। আইনে আপনার যে অধিকার আছে, এই শর্তাবলী তা বাতিল করে না।

## আমাদের বার্তা
আমরা আপনার অ্যাকাউন্ট, পেমেন্ট ও বিনিয়োগ সম্পর্কে সেবা-বার্তা পাঠাই। প্রচারমূলক বার্তা ও নতুন বিনিয়োগ পরিকল্পনার ঘোষণা শুধু আপনি সম্মতি দিলে পাঠানো হয়।

## শর্তাবলীর পরিবর্তন
আমরা এই শর্তাবলী হালনাগাদ করতে পারি। গুরুত্বপূর্ণ পরিবর্তন কার্যকর হওয়ার আগে ওয়েবসাইট বা অ্যাপে দেখানো হবে। এরপরও হাদিয়ানা ব্যবহার করলে আপনি নতুন শর্তাবলী মেনে নিচ্ছেন।

## আইন
এই শর্তাবলী বাংলাদেশের আইন অনুযায়ী পরিচালিত হবে এবং বিরোধ বাংলাদেশের আদালতে নিষ্পত্তি হবে।

## যোগাযোগ
এই শর্তাবলী নিয়ে প্রশ্ন থাকলে আমাদের ওয়েবসাইট বা অ্যাপে দেওয়া যোগাযোগের তথ্যের মাধ্যমে Green Aro Bangladesh Ltd (Hadiana.com)-এর সাথে যোগাযোগ করুন।`,
    },
  },
};
