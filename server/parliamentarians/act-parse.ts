import {
  CAMERA_LICENSE,
  SENATO_LICENSE,
  parseCameraDate,
  parseSenatoDate,
  normalizeTextValue,
  externalIdFromUri,
  type SparqlRow,
} from "./parse";

export type ActRecord = {
  source: string;
  externalId: string;
  action: "proposta" | "firma";
  title: string;
  actCode: string | null;
  presentedAt: Date | null;
  officialUrl: string | null;
  license: string | null;
};

function binding(value?: { value: string } | null) {
  return normalizeTextValue(value?.value);
}

export type ActsMappingResult = {
  records: ActRecord[];
  /** Righe SPARQL ben formate ma non utilizzabili (senza externalId/titolo/azione). */
  dropped: number;
};

function dedupeActs(records: ActRecord[]) {
  const map = new Map<string, ActRecord>();
  for (const record of records) {
    map.set(`${record.externalId}:${record.action}`, record);
  }
  return Array.from(map.values()).sort((a, b) => {
    return (b.presentedAt?.getTime() ?? 0) - (a.presentedAt?.getTime() ?? 0);
  });
}

export type ActsFetchVerdict =
  | { usable: true }
  | { usable: false; reason: string };

/**
 * Risposta SPARQL ben formata ma parzialmente inutilizzabile (righe scartate
 * dal mapping, con o senza record validi) non deve mai sostituire una cache
 * valida: si conserva la cache precedente, non si aggiorna actsSyncedAt e si
 * segnala indisponibilita'. Solo dropped === 0 e' un risultato utilizzabile.
 */
export function classifyActsFetch(mapped: ActsMappingResult): ActsFetchVerdict {
  if (mapped.dropped > 0) {
    return {
      usable: false,
      reason: `partial sparql response: ${mapped.dropped} row(s) dropped, ${mapped.records.length} valid`,
    };
  }
  return { usable: true };
}

export function mapCameraActsWithStats(rows: SparqlRow[]): ActsMappingResult {
  let dropped = 0;
  const kept: ActRecord[] = rows.flatMap((row) => {
    const externalId = externalIdFromUri(row.atto?.value);
    const title = binding(row.title);
    const action = binding(row.action);
    if (!externalId || !title || (action !== "proposta" && action !== "firma")) {
      dropped += 1;
      return [];
    }

    return [{
      source: "CAMERA",
      externalId,
      action,
      title,
      actCode: binding(row.identifier) ? `C.${binding(row.identifier)}` : null,
      presentedAt: parseCameraDate(row.date?.value) ?? null,
      officialUrl: binding(row.officialUrl) ?? row.atto?.value ?? null,
      license: CAMERA_LICENSE,
    }];
  });

  return { records: dedupeActs(kept), dropped };
}

export function mapCameraActs(rows: SparqlRow[]): ActRecord[] {
  return mapCameraActsWithStats(rows).records;
}

export function mapSenatoActsWithStats(rows: SparqlRow[]): ActsMappingResult {
  let dropped = 0;
  const kept: ActRecord[] = rows.flatMap((row) => {
    const externalId = externalIdFromUri(row.ddl?.value);
    const title = binding(row.title);
    if (!externalId || !title) {
      dropped += 1;
      return [];
    }

    const first = binding(row.primo);
    const action = first === "1" || first?.toLowerCase() === "true" ? "proposta" : "firma";
    const code = binding(row.code);

    return [{
      source: "SENATO",
      externalId,
      action,
      title,
      actCode: code ? `S.${code}` : null,
      presentedAt: parseSenatoDate(row.date?.value) ?? null,
      officialUrl: row.ddl?.value ?? null,
      license: SENATO_LICENSE,
    }];
  });

  return { records: dedupeActs(kept), dropped };
}

export function mapSenatoActs(rows: SparqlRow[]): ActRecord[] {
  return mapSenatoActsWithStats(rows).records;
}
