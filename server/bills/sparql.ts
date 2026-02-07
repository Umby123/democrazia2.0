import he from "he";

const { decode } = he;

const CAMERA_ENDPOINT = "https://dati.camera.it/sparql";
const SENATO_ENDPOINT = "https://dati.senato.it/sparql";

const CAMERA_LEGISLATURE = "http://dati.camera.it/ocd/legislatura.rdf/repubblica_19";
const SENATO_LEGISLATURE = 19;

type SparqlBinding = {
  type: string;
  value: string;
};

type SparqlRow = Record<string, SparqlBinding>;

async function runSparqlQuery(endpoint: string, query: string): Promise<SparqlRow[]> {
  const url = new URL(endpoint);
  url.searchParams.set("query", query);

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/sparql-results+json",
    },
  });

  if (!response.ok) {
    throw new Error(`SPARQL query failed: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as {
    results?: { bindings?: SparqlRow[] };
  };

  return data.results?.bindings ?? [];
}

function parseCameraDate(value?: string) {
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

function parseSenatoDate(value?: string) {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  return date;
}

const STATUS_EXCLUDE_TERMS = [
  "approvato",
  "conclus",
  "decad",
  "ritirat",
  "respint",
  "assorbit",
  "archiviat",
  "inammissibil",
];

function isActiveStatus(status?: string) {
  if (!status) {
    return true;
  }

  const normalized = status.toLowerCase();
  return !STATUS_EXCLUDE_TERMS.some((term) => normalized.includes(term));
}

function normalizeTextValue(value: string) {
  const decoded = decode(value);
  return decoded.replace(/^"|"$/g, "").replace(/\s+/g, " ").trim();
}

export async function fetchCameraBills() {
  const query = `
PREFIX ocd: <http://dati.camera.it/ocd/>
PREFIX dc: <http://purl.org/dc/elements/1.1/>
PREFIX dcterms: <http://purl.org/dc/terms/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
SELECT ?atto ?title ?identifier ?presentedAt ?officialUrl ?pdfUrl ?statusLabel ?statusDate WHERE {
  ?atto a ocd:atto .
  ?atto ocd:rif_leg <${CAMERA_LEGISLATURE}> .
  ?atto dc:title ?title .
  OPTIONAL { ?atto dc:identifier ?identifier . }
  OPTIONAL { ?atto dc:date ?presentedAt . }
  OPTIONAL { ?atto dcterms:isReferencedBy ?officialUrl . }
  OPTIONAL { ?atto dc:relation ?pdfUrl . }
  ?atto ocd:rif_statoIter ?status .
  ?status rdfs:label ?statusLabel .
  ?status dc:date ?statusDate .
  {
    SELECT ?atto (MAX(?sd) AS ?maxDate) WHERE {
      ?atto a ocd:atto .
      ?atto ocd:rif_leg <${CAMERA_LEGISLATURE}> .
      ?atto ocd:rif_statoIter ?s .
      ?s dc:date ?sd .
    } GROUP BY ?atto
  }
  FILTER (?statusDate = ?maxDate)
}
`;

  const rows = await runSparqlQuery(CAMERA_ENDPOINT, query);
  return rows.map((row) => {
    const title = normalizeTextValue(row.title?.value ?? "");
    const identifier = row.identifier?.value;
    const billCode = identifier ? `C.${identifier}` : undefined;
    const statusLabel = row.statusLabel?.value
      ? normalizeTextValue(row.statusLabel.value)
      : undefined;
    const lastActionAt = parseCameraDate(row.statusDate?.value);
    const presentedAt = parseCameraDate(row.presentedAt?.value);
    const titleLower = title.toLowerCase();
    const billType = titleLower.includes("decreto-legge") || titleLower.includes("decreto legge")
      ? "DL"
      : "DDL";

    return {
      source: "CAMERA",
      billType,
      billUri: row.atto?.value,
      billCode,
      title,
      presentedAt,
      currentStatus: statusLabel,
      lastActionAt,
      officialUrl: row.officialUrl?.value,
      documentUrl: row.pdfUrl?.value,
      isActive: isActiveStatus(statusLabel),
    };
  });
}

export async function fetchSenatoBills() {
  const query = `
PREFIX osr: <http://dati.senato.it/osr/>
SELECT ?ddl ?title ?code ?fase ?presentedAt ?status ?statusDate ?nature ?textUrn WHERE {
  ?ddl a osr:Ddl .
  ?ddl osr:legislatura ${SENATO_LEGISLATURE} .
  ?ddl osr:titolo ?title .
  OPTIONAL { ?ddl osr:numeroFase ?code . }
  OPTIONAL { ?ddl osr:fase ?fase . }
  OPTIONAL { ?ddl osr:dataPresentazione ?presentedAt . }
  OPTIONAL { ?ddl osr:statoDdl ?status . }
  OPTIONAL { ?ddl osr:dataStatoDdl ?statusDate . }
  OPTIONAL { ?ddl osr:natura ?nature . }
  OPTIONAL { ?ddl osr:testoPresentato ?textUrn . }
}
`;

  const rows = await runSparqlQuery(SENATO_ENDPOINT, query);
  return rows.map((row) => {
    const title = normalizeTextValue(row.title?.value ?? "");
    const status = row.status?.value ? normalizeTextValue(row.status.value) : undefined;
    const presentedAt = parseSenatoDate(row.presentedAt?.value);
    const lastActionAt = parseSenatoDate(row.statusDate?.value);
    const nature = row.nature?.value;
    const billType = nature?.toLowerCase().includes("conversione") ? "DL" : "DDL";
    const billCode = row.fase?.value || (row.code?.value ? `S.${row.code.value}` : undefined);

    return {
      source: "SENATO",
      billType,
      billUri: row.ddl?.value,
      billCode,
      title,
      presentedAt,
      currentStatus: status,
      lastActionAt,
      officialUrl: row.ddl?.value,
      documentUrl: row.textUrn?.value,
      isActive: isActiveStatus(status),
    };
  });
}
