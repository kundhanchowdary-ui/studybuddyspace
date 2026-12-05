import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/pdfs")({
  component: PdfsRedirect,
  head: () => ({
    meta: [
      { title: "Notes & PDFs Workspace — Study Buddy" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function PdfsRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: "/notes", search: { tab: "pdfs" }, replace: true });
  }, [navigate]);
  return null;
}
