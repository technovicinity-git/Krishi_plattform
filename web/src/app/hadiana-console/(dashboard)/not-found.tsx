import { NotFoundView } from "@/components/NotFoundView";

/** 404 inside the admin console (an unknown batch, user, sale…), shown within the console layout. */
export default function ConsoleNotFound() {
  return (
    <NotFoundView
      fullScreen={false}
      title="Not found"
      body="This record or page doesn't exist. It may have been removed, or the link is wrong."
      primary={{ href: "/hadiana-console", label: "Back to dashboard" }}
      secondary={{ href: "/hadiana-console/audit", label: "Audit log" }}
    />
  );
}
