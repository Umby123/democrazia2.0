import { storage } from "../storage";
import type { Parliamentarian } from "@shared/schema";
import { extractSparqlBindings, type SparqlRow } from "./parse";
import {
  classifyActsFetch,
  mapCameraActsWithStats,
  mapSenatoActsWithStats,
  type ActsMappingResult,
} from "./act-parse";

const CAMERA_ENDPOINT = "https://dati.camera.it/sparql";
const SENATO_ENDPOINT = "https://dati.senato.it/sparql";
const ACTS_CACHE_MS = 24 * 60 * 60 * 1000;

async function runSparqlQuery(endpoint: string, query: string): Promise<SparqlRow[]> {
  const url = new URL(endpoint);
  url.searchParams.set("query", query);
  const response = await fetch(url.toString(), {
    headers: { Accept: "application/sparql-results+json" },
  });

  if (!response.ok) {
    throw new Error(`SPARQL query failed: ${response.status} ${response.statusText}`);
  }

  const data: unknown = await response.json();
  return extractSparqlBindings(data);
}

export function memberUri(member: Pick<Parliamentarian, "source" | "externalId">) {
  return member.source === "CAMERA"
    ? `http://dati.camera.it/ocd/deputato.rdf/${member.externalId}`
    : `http://dati.senato.it/senatore/${member.externalId}`;
}

async function fetchCameraActs(member: Parliamentarian) {
  const uri = memberUri(member);
  const query = `
PREFIX ocd: <http://dati.camera.it/ocd/>
PREFIX dc: <http://purl.org/dc/elements/1.1/>
PREFIX dcterms: <http://purl.org/dc/terms/>
SELECT ?atto ?title ?identifier ?date ?officialUrl ?action WHERE {
  ?atto a ocd:atto ;
        dc:title ?title .
  OPTIONAL { ?atto dc:identifier ?identifier . }
  OPTIONAL { ?atto dc:date ?date . }
  OPTIONAL { ?atto dcterms:isReferencedBy ?officialUrl . }
  {
    ?atto ocd:primo_firmatario <${uri}> .
    BIND("proposta" AS ?action)
  } UNION {
    ?atto ocd:altro_firmatario <${uri}> .
    BIND("firma" AS ?action)
  }
} ORDER BY DESC(?date) LIMIT 100
`;
  return mapCameraActsWithStats(await runSparqlQuery(CAMERA_ENDPOINT, query));
}

async function fetchSenatoActs(member: Parliamentarian) {
  const uri = memberUri(member);
  const query = `
PREFIX osr: <http://dati.senato.it/osr/>
SELECT ?ddl ?title ?code ?date ?primo WHERE {
  ?ddl a osr:Ddl ;
       osr:legislatura 19 ;
       osr:iniziativa ?iniziativa .
  ?iniziativa osr:senatore <${uri}> .
  OPTIONAL { ?ddl osr:titolo ?title . }
  OPTIONAL { ?ddl osr:numeroFase ?code . }
  OPTIONAL { ?ddl osr:dataPresentazione ?date . }
  OPTIONAL { ?iniziativa osr:primoFirmatario ?primo . }
} ORDER BY DESC(?date) LIMIT 100
`;
  return mapSenatoActsWithStats(await runSparqlQuery(SENATO_ENDPOINT, query));
}

export type ActsEnsureResult = {
  items: Awaited<ReturnType<typeof storage.getParliamentarianActs>>;
  unavailable: boolean;
  reason?: string;
};

export async function ensureParliamentarianActs(member: Parliamentarian): Promise<ActsEnsureResult> {
  const cachedAt = member.actsSyncedAt?.getTime() ?? 0;
  const isFresh = cachedAt > 0 && Date.now() - cachedAt < ACTS_CACHE_MS;
  if (isFresh) {
    return { items: await storage.getParliamentarianActs(member.id), unavailable: false };
  }

  try {
    const mapped: ActsMappingResult = member.source === "CAMERA"
      ? await fetchCameraActs(member)
      : await fetchSenatoActs(member);
    const verdict = classifyActsFetch(mapped);
    if (!verdict.usable) {
      console.error(`Partial acts response for parliamentarian ${member.id}; keeping previous cache:`, verdict.reason);
      return {
        items: await storage.getParliamentarianActs(member.id),
        unavailable: true,
        reason: verdict.reason,
      };
    }
    await storage.replaceParliamentarianActs(member.id, mapped.records);
    return { items: await storage.getParliamentarianActs(member.id), unavailable: false };
  } catch (error) {
    console.error("Failed to fetch parliamentarian acts:", member.id, error);
    return {
      items: await storage.getParliamentarianActs(member.id),
      unavailable: true,
    };
  }
}
