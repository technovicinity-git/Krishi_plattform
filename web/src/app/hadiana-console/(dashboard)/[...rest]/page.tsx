import { notFound } from "next/navigation";

/** Any unknown /hadiana-console/... path shows the console 404 (../not-found.tsx), inside the console layout. */
export default function UnknownConsolePage() {
  notFound();
}
