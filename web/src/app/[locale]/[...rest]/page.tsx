import { notFound } from "next/navigation";

/** Any unknown path in the Bangla/English site shows the localized 404 (../not-found.tsx). */
export default function UnknownPage() {
  notFound();
}
