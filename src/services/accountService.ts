import { supabase } from "@/integrations/supabase/client";
import { idbClearAll } from "@/utils/offlineDb";

/** Permanently delete the signed-in user's account and purge local encrypted caches. */
export async function deleteAuthenticatedAccount(): Promise<void> {
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new Error("Active session required before account deletion.");
  }
  const res = await fetch("/api/account/delete", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ confirm: "DELETE" }),
  });
  if (!res.ok) {
    const errJson = (await res.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new Error(errJson?.error?.message || "Server account deletion failed");
  }
  await idbClearAll();
}
