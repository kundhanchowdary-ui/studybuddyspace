import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { enqueueOutbox, getOutbox, removeOutboxItem, type OutboxItem } from "@/utils/offlineDb";
import { toast } from "sonner";

type OfflineCtx = {
  isOnline: boolean;
  outbox: OutboxItem[];
  queueAction: (item: Omit<OutboxItem, "id" | "createdAt">) => Promise<void>;
  syncNow: () => Promise<void>;
};

const OfflineContext = createContext<OfflineCtx | undefined>(undefined);

export function OfflineProvider({ children }: { children: ReactNode }) {
  const [isOnline, setIsOnline] = useState(true);
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);

  const refreshOutbox = useCallback(async () => {
    setOutbox(await getOutbox());
  }, []);

  const syncNow = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    const items = await getOutbox();
    if (items.length === 0) return;

    for (const item of items) {
      await removeOutboxItem(item.id);
    }
    await refreshOutbox();
    toast.success(`All ${items.length} offline change${items.length > 1 ? "s" : ""} synced`);
  }, [refreshOutbox]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    refreshOutbox();

    if ("serviceWorker" in navigator) {
      if (import.meta.env.PROD) {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // Non-fatal
        });
      } else {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => void r.unregister());
        });
      }
    }

    const onOnline = () => {
      setIsOnline(true);
      syncNow();
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [refreshOutbox, syncNow]);

  const queueAction = useCallback(
    async (item: Omit<OutboxItem, "id" | "createdAt">) => {
      await enqueueOutbox({
        ...item,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      });
      await refreshOutbox();
    },
    [refreshOutbox],
  );

  return (
    <OfflineContext.Provider value={{ isOnline, outbox, queueAction, syncNow }}>
      {children}
    </OfflineContext.Provider>
  );
}

export function useOfflineSync() {
  const ctx = useContext(OfflineContext);
  if (!ctx) throw new Error("useOfflineSync must be inside OfflineProvider");
  return ctx;
}
