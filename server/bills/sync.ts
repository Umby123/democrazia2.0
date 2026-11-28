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
    // Fonti sincronizzate in modo indipendente: un risultato parziale o
    // malformato (fetch che lancia) non deve sostituire dati validi ne'
    // provocare archiviazioni. Si archivia solo se entrambe le fonti
    // restituiscono un risultato utilizzabile e con almeno un record valido
    // (billUri + titolo); il flusso DL/DDL esistente e' preservato.
    const settled = await Promise.allSettled([
      fetchCameraBills(),
      fetchSenatoBills(),
    ]);
    const failures = settled.filter((r) => r.status === "rejected");
    for (const failure of failures) {
      console.error(
        "Failed to fetch bills source; archive skipped for this run:",
        failure.status === "rejected" ? failure.reason : failure,
      );
    }
    if (failures.length > 0) {
      // Almeno una fonte non e' utilizzabile: upsert solo delle fonti
      // riuscite, senza archiviare nulla in questo giro.
      for (const result of settled) {
        if (result.status === "fulfilled") {
          await upsertAll(result.value, runStartedAt);
        }
      }
      log("bills archive skipped: partial or malformed source result");
      return;
    }

    const cameraBills = settled[0].status === "fulfilled" ? settled[0].value : [];
    const senatoBills = settled[1].status === "fulfilled" ? settled[1].value : [];
    const validBills = [...cameraBills, ...senatoBills].filter(
      (bill) => bill.billUri && bill.title,
    );

    await upsertAll(cameraBills, runStartedAt);
    await upsertAll(senatoBills, runStartedAt);

    const totalFetched = validBills.length;
    const archived = totalFetched > 0
      ? await storage.archiveBillsNotSeenSince(runStartedAt)
      : 0;
    log(`bills synced: ${totalFetched}`);
    if (totalFetched === 0) {
      log("bills archive skipped: empty source result");
    }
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
