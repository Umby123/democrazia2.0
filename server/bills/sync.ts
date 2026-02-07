import { storage } from "../storage";
import { fetchCameraBills, fetchSenatoBills } from "./sparql";
import { log } from "../vite";

const SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000;

function dedupeByUri(bills: Array<Parameters<typeof storage.upsertBill>[0]>) {
  const map = new Map<string, Parameters<typeof storage.upsertBill>[0]>();
  for (const bill of bills) {
    if (!bill.billUri) {
      continue;
    }

    map.set(bill.billUri, bill);
  }

  return Array.from(map.values());
}

async function upsertAll(
  bills: Array<Parameters<typeof storage.upsertBill>[0]>,
  seenAt: Date,
) {
  const uniqueBills = dedupeByUri(bills);

  for (const bill of uniqueBills) {
    if (!bill.billUri || !bill.title) {
      continue;
    }

    const saved = await storage.upsertBill({
      ...bill,
      archivedAt: null,
      lastSeenAt: seenAt,
      lastSyncedAt: new Date(),
    });

    await storage.recordBillStatusChange(
      saved.id,
      saved.currentStatus,
      saved.lastActionAt,
    );
  }
}

export async function syncBills() {
  try {
    log("syncing bills from Camera and Senato...");
    const runStartedAt = new Date();
    const [cameraBills, senatoBills] = await Promise.all([
      fetchCameraBills(),
      fetchSenatoBills(),
    ]);

    await upsertAll(cameraBills, runStartedAt);
    await upsertAll(senatoBills, runStartedAt);

    const archived = await storage.archiveBillsNotSeenSince(runStartedAt);
    log(`bills synced: ${cameraBills.length + senatoBills.length}`);
    if (archived > 0) {
      log(`bills archived: ${archived}`);
    }
  } catch (error) {
    console.error("Failed to sync bills:", error);
  }
}

export function startBillsSync() {
  void syncBills();
  setInterval(() => {
    void syncBills();
  }, SYNC_INTERVAL_MS);
}
