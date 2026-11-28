import { storage } from "../storage";
import { log } from "../vite";
import { fetchCameraParliamentarians, fetchSenatoParliamentarians } from "./sparql";
import type { ParliamentarianRecord } from "./parse";

const SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000;

async function upsertAll(records: ParliamentarianRecord[], seenAt: Date) {
  for (const record of records) {
    await storage.upsertParliamentarian({
      ...record,
      lastSeenAt: seenAt,
      lastSyncedAt: new Date(),
    });
  }
}

type SourceSyncResult = {
  source: "CAMERA" | "SENATO";
  fetched: number;
  archived: number;
  skippedArchive: boolean;
};

async function syncSource(
  source: "CAMERA" | "SENATO",
  fetcher: () => Promise<ParliamentarianRecord[]>,
  seenAt: Date,
): Promise<SourceSyncResult | null> {
  try {
    const records = await fetcher();
    await upsertAll(records, seenAt);

    // A well-formed empty result must not archive an entire source, and a
    // malformed response must never be treated as an empty roster either.
    const archived = records.length > 0
      ? await storage.archiveParliamentariansNotSeenSince(source, seenAt)
      : 0;

    log(
      `parliamentarians ${source.toLowerCase()} synced: fetched=${records.length} archived=${archived}`,
    );
    if (records.length === 0) {
      log(`parliamentarians ${source.toLowerCase()} archive skipped: empty source result`);
    }

    return {
      source,
      fetched: records.length,
      archived,
      skippedArchive: records.length === 0,
    };
  } catch (error) {
    // Malformed SPARQL payloads land here: no upsert and no archive for this
    // source, while the other chamber keeps syncing independently.
    console.error(
      `Failed to sync parliamentarians (${source}); archive skipped because the response was not usable:`,
      error,
    );
    return null;
  }
}

export async function syncParliamentarians() {
  log("syncing parliamentarians from Camera and Senato...");
  const runStartedAt = new Date();

  const [camera, senato] = await Promise.all([
    syncSource("CAMERA", fetchCameraParliamentarians, runStartedAt),
    syncSource("SENATO", fetchSenatoParliamentarians, runStartedAt),
  ]);

  const results = [camera, senato].filter((result): result is SourceSyncResult => result !== null);
  if (results.length === 0) {
    console.error("Parliamentarians sync failed for every source; nothing archived.");
    return;
  }

  log(
    `parliamentarians sync completed: ${results
      .map((result) => `${result.source.toLowerCase()}=${result.fetched}/${result.archived}`)
      .join(" ")}`,
  );
}

export function startParliamentariansSync() {
  void syncParliamentarians();
  setInterval(() => {
    void syncParliamentarians();
  }, SYNC_INTERVAL_MS);
}
