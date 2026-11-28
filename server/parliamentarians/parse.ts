import he from "he";

const { decode } = he;

export const CAMERA_LEGISLATURE_URI =
  "http://dati.camera.it/ocd/legislatura.rdf/repubblica_19";
export const SENATO_LEGISLATURE = 19;
export const CURRENT_LEGISLATURE = 19;
export const CAMERA_LICENSE = "CC BY-SA 4.0";
export const SENATO_LICENSE = "CC BY 3.0";

/**
 * Fonti e licenze dei dataset parlamentari (XIX legislatura).
 *
 * - Camera dei deputati (anagrafica deputati + atti: primo firmatario / altri
 *   firmatari, via https://dati.camera.it/sparql): licenza CC BY-SA 4.0.
 *   Attribuzione obbligatoria, condividi allo stesso modo.
 * - Senato della Repubblica (anagrafica senatori + DDL/iniziative, via
 *   https://dati.senato.it/sparql): licenza CC BY 3.0. Attribuzione obbligatoria.
 *
 * Limiti di aggiornamento: anagrafiche sincronizzate al massimo una volta ogni
 * 24 ore (sync giornaliera; nessun archivio in caso di risposta vuota o
 * malformata); dettaglio atti per parlamentare memorizzato in cache per 24 ore
 * (ACTS_CACHE_MS) e mai sostituito da un risultato parziale/malformato: in caso
 * di errore resta visibile l'ultima cache valida con avviso di indisponibilita'.
 */

export type SparqlBinding = {
  type: string;
  value: string;
};

export type SparqlRow = Record<string, SparqlBinding>;

/**
 * Distinguish a malformed SPARQL JSON response from a legitimately empty result.
 * Only an explicit, well-formed empty bindings array is treated as "no rows".
 */
export function extractSparqlBindings(payload: unknown): SparqlRow[] {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Malformed SPARQL response: body is not a JSON object");
  }

  const results = (payload as { results?: unknown }).results;
  if (!results || typeof results !== "object" || Array.isArray(results)) {
    throw new Error("Malformed SPARQL response: missing results object");
  }

  const bindings = (results as { bindings?: unknown }).bindings;
  if (bindings === undefined) {
    throw new Error("Malformed SPARQL response: missing results.bindings");
  }
  if (!Array.isArray(bindings)) {
    throw new Error("Malformed SPARQL response: results.bindings is not an array");
  }

  for (const row of bindings) {
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      throw new Error("Malformed SPARQL response: invalid binding row");
    }
    for (const [key, cell] of Object.entries(row as Record<string, unknown>)) {
      if (!cell || typeof cell !== "object" || Array.isArray(cell)) {
        throw new Error(`Malformed SPARQL response: invalid binding cell "${key}"`);
      }
      const binding = cell as { type?: unknown; value?: unknown };
      if (typeof binding.type !== "string" || typeof binding.value !== "string") {
        throw new Error(`Malformed SPARQL response: invalid binding cell "${key}"`);
      }
    }
  }

  return bindings as SparqlRow[];
}

export type ParliamentarianRecord = {
  source: "CAMERA" | "SENATO";
  externalId: string;
  chamber: "camera" | "senato";
  legislature: number;
  firstName: string | null;
  lastName: string | null;
  fullName: string;
  politicalGroup: string | null;
  constituency: string | null;
  role: string | null;
  photoUrl: string | null;
  officialUrl: string | null;
  biography: string | null;
  biographySource: string | null;
  biographyLicense: string | null;
  biographyUpdatedAt: Date | null;
  birthDate: string | null;
  birthPlace: string | null;
  residence: string | null;
  isActive: boolean;
};

export function normalizeTextValue(value?: string | null) {
  if (!value) {
    return null;
  }

  const decoded = decode(value).replace(/^"|"$/g, "").replace(/\s+/g, " ").trim();
  return decoded || null;
}

export function externalIdFromUri(uri?: string | null) {
  if (!uri) {
    return null;
  }

  const withoutQuery = uri.split(/[?#]/, 1)[0];
  const parts = withoutQuery.split(/[/#]/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : null;
}

export function parseCameraDate(value?: string | null) {
  if (!value || value.length !== 8) {
    return undefined;
  }

  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(4, 6)) - 1;
  const day = Number(value.slice(6, 8));

  if (!year || Number.isNaN(month) || Number.isNaN(day)) {
    return undefined;
  }

  return new Date(Date.UTC(year, month, day));
}

export function parseDateTime(value?: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function cleanBirthDate(value?: string | null) {
  const normalized = normalizeTextValue(value);
  return normalized && /^\d{4}-\d{2}-\d{2}$/.test(normalized) ? normalized : null;
}

function composeSenatoBiography(input: {
  birthDate: string | null;
  birthCity: string | null;
  birthProvince: string | null;
  residenceCity: string | null;
  residenceProvince: string | null;
}) {
  const parts: string[] = [];
  const birthPlace = [input.birthCity, input.birthProvince ? `(${input.birthProvince})` : null]
    .filter(Boolean)
    .join(" ");
  const residence = [input.residenceCity, input.residenceProvince ? `(${input.residenceProvince})` : null]
    .filter(Boolean)
    .join(" ");

  if (birthPlace || input.birthDate) {
    parts.push(
      `Nato/a${birthPlace ? ` a ${birthPlace}` : ""}${input.birthDate ? ` il ${input.birthDate}` : ""}.`,
    );
  }
  if (residence) {
    parts.push(`Residenza dichiarata: ${residence}.`);
  }

  return parts.join(" ") || null;
}

export function parseSenatoDate(value?: string | null) {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function fullName(firstName: string | null, lastName: string | null) {
  return [firstName, lastName].filter(Boolean).join(" ").trim();
}

function dedupe(records: ParliamentarianRecord[]) {
  const map = new Map<string, ParliamentarianRecord>();

  for (const record of records) {
    const key = `${record.source}:${record.externalId}`;
    const existing = map.get(key);

    if (!existing) {
      map.set(key, record);
      continue;
    }

    map.set(key, {
      ...existing,
      firstName: existing.firstName ?? record.firstName,
      lastName: existing.lastName ?? record.lastName,
      fullName: existing.fullName || record.fullName,
      politicalGroup: existing.politicalGroup ?? record.politicalGroup,
      constituency: existing.constituency ?? record.constituency,
      role: existing.role ?? record.role,
      photoUrl: existing.photoUrl ?? record.photoUrl,
      officialUrl: existing.officialUrl ?? record.officialUrl,
      biography: existing.biography ?? record.biography,
      biographySource: existing.biographySource ?? record.biographySource,
      biographyLicense: existing.biographyLicense ?? record.biographyLicense,
      biographyUpdatedAt: existing.biographyUpdatedAt ?? record.biographyUpdatedAt,
      birthDate: existing.birthDate ?? record.birthDate,
      birthPlace: existing.birthPlace ?? record.birthPlace,
      residence: existing.residence ?? record.residence,
      isActive: existing.isActive || record.isActive,
    });
  }

  return Array.from(map.values());
}

function cleanGroupLabel(value?: string | null) {
  const normalized = normalizeTextValue(value);
  if (!normalized) {
    return null;
  }

  return normalized
    .replace(/\s*\([^)]*\d{2}\.\d{2}\.\d{4}[^)]*\)\s*$/, "")
    .trim() || null;
}

export function mapCameraParliamentarians(rows: SparqlRow[]): ParliamentarianRecord[] {
  const records = rows.flatMap((row) => {
    const externalId = externalIdFromUri(row.deputato?.value);
    if (!externalId) {
      return [];
    }

    const firstName = normalizeTextValue(row.firstName?.value);
    const lastName = normalizeTextValue(row.lastName?.value);
    const group = cleanGroupLabel(row.groupLabel?.value) ?? cleanGroupLabel(row.adesioneLabel?.value);
    const biography = normalizeTextValue(row.bio?.value);

    return [{
      source: "CAMERA" as const,
      externalId,
      chamber: "camera" as const,
      legislature: CURRENT_LEGISLATURE,
      firstName,
      lastName,
      fullName: fullName(firstName, lastName) || externalId,
      politicalGroup: group,
      constituency: null,
      role: "Deputato",
      photoUrl: row.photoUrl?.value ?? null,
      officialUrl: row.officialUrl?.value ?? row.deputato?.value ?? null,
      biography,
      biographySource: row.deputato?.value ?? null,
      biographyLicense: biography ? CAMERA_LICENSE : null,
      biographyUpdatedAt: parseDateTime(row.modified?.value),
      birthDate: null,
      birthPlace: null,
      residence: null,
      isActive: !row.end?.value,
    }];
  });

  return dedupe(records);
}

export function mapSenatoParliamentarians(rows: SparqlRow[]): ParliamentarianRecord[] {
  const records = rows.flatMap((row) => {
    const externalId = externalIdFromUri(row.senatore?.value);
    if (!externalId) {
      return [];
    }

    const firstName = normalizeTextValue(row.nome?.value);
    const lastName = normalizeTextValue(row.cognome?.value);
    const birthDate = cleanBirthDate(row.birthDate?.value);
    const birthCity = normalizeTextValue(row.birthCity?.value);
    const birthProvince = normalizeTextValue(row.birthProvince?.value);
    const residenceCity = normalizeTextValue(row.residenceCity?.value);
    const residenceProvince = normalizeTextValue(row.residenceProvince?.value);
    const biography = composeSenatoBiography({
      birthDate,
      birthCity,
      birthProvince,
      residenceCity,
      residenceProvince,
    });

    return [{
      source: "SENATO" as const,
      externalId,
      chamber: "senato" as const,
      legislature: CURRENT_LEGISLATURE,
      firstName,
      lastName,
      fullName: fullName(firstName, lastName) || externalId,
      politicalGroup: normalizeTextValue(row.nomeGruppo?.value),
      constituency: null,
      role: normalizeTextValue(row.tipoMandato?.value) ?? "Senatore",
      photoUrl: row.photoUrl?.value ?? null,
      officialUrl: row.senatore?.value ?? null,
      biography,
      biographySource: row.senatore?.value ?? null,
      biographyLicense: biography ? SENATO_LICENSE : null,
      biographyUpdatedAt: parseDateTime(row.modified?.value),
      birthDate,
      birthPlace: birthCity
        ? [birthCity, birthProvince ? `(${birthProvince})` : null].filter(Boolean).join(" ")
        : null,
      residence: residenceCity
        ? [residenceCity, residenceProvince ? `(${residenceProvince})` : null].filter(Boolean).join(" ")
        : null,
      isActive: !row.fine?.value,
    }];
  });

  return dedupe(records);
}
