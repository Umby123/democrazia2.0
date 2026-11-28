import {
  CAMERA_LEGISLATURE_URI,
  SENATO_LEGISLATURE,
  mapCameraParliamentarians,
  mapSenatoParliamentarians,
  extractSparqlBindings,
  type SparqlRow,
} from "./parse";

const CAMERA_ENDPOINT = "https://dati.camera.it/sparql";
const SENATO_ENDPOINT = "https://dati.senato.it/sparql";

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

export async function fetchCameraParliamentarians() {
  const query = `
PREFIX ocd: <http://dati.camera.it/ocd/>
PREFIX foaf: <http://xmlns.com/foaf/0.1/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX dcterms: <http://purl.org/dc/terms/>
PREFIX ods: <http://lod.xdams.org/ontologies/ods/>
SELECT ?deputato ?firstName ?lastName ?groupLabel ?adesioneLabel ?start ?end ?photoUrl ?officialUrl ?bio ?modified WHERE {
  ?deputato a ocd:deputato .
  ?deputato ocd:rif_leg <${CAMERA_LEGISLATURE_URI}> .
  ?deputato foaf:firstName ?firstName .
  ?deputato foaf:surname ?lastName .
  OPTIONAL { ?deputato foaf:depiction ?photoUrl . }
  OPTIONAL { ?deputato dcterms:isReferencedBy ?officialUrl . }
  OPTIONAL { ?deputato <http://purl.org/dc/elements/1.1/description> ?bio . }
  OPTIONAL { ?deputato ods:modified ?modified . }
  OPTIONAL {
    ?deputato ocd:rif_mandatoCamera ?mandato .
    OPTIONAL { ?mandato ocd:startDate ?start . }
    OPTIONAL { ?mandato ocd:endDate ?end . }
  }
  OPTIONAL {
    ?deputato ocd:aderisce ?adesione .
    OPTIONAL { ?adesione rdfs:label ?adesioneLabel . }
    OPTIONAL {
      ?adesione ocd:rif_gruppoParlamentare ?gruppo .
      ?gruppo rdfs:label ?groupLabel .
    }
    FILTER NOT EXISTS { ?adesione ocd:endDate ?groupEnd . }
  }
}
`;

  const rows = await runSparqlQuery(CAMERA_ENDPOINT, query);
  return mapCameraParliamentarians(rows);
}

export async function fetchSenatoParliamentarians() {
  const query = `
PREFIX osr: <http://dati.senato.it/osr/>
PREFIX foaf: <http://xmlns.com/foaf/0.1/>
PREFIX ocd: <http://dati.camera.it/ocd/>
PREFIX ods: <http://lod.xdams.org/ontologies/ods/>
SELECT ?senatore ?nome ?cognome ?inizio ?fine ?tipoMandato ?nomeGruppo ?photoUrl ?birthDate ?birthCity ?birthProvince ?residenceCity ?residenceProvince ?modified WHERE {
  ?senatore a osr:Senatore .
  ?senatore osr:mandato ?mandato .
  ?mandato osr:legislatura ${SENATO_LEGISLATURE} .
  ?senatore foaf:firstName ?nome .
  ?senatore foaf:lastName ?cognome .
  OPTIONAL { ?mandato osr:inizio ?inizio . }
  OPTIONAL { ?mandato osr:fine ?fine . }
  OPTIONAL { ?mandato osr:tipoMandato ?tipoMandato . }
  OPTIONAL { ?senatore foaf:depiction ?photoUrl . }
  OPTIONAL { ?senatore osr:dataNascita ?birthDate . }
  OPTIONAL { ?senatore osr:cittaNascita ?birthCity . }
  OPTIONAL { ?senatore osr:provinciaNascita ?birthProvince . }
  OPTIONAL { ?senatore osr:cittaResidenza ?residenceCity . }
  OPTIONAL { ?senatore osr:provinciaResidenza ?residenceProvince . }
  OPTIONAL { ?senatore ods:modified ?modified . }
  OPTIONAL {
    ?senatore ocd:aderisce ?adesione .
    ?adesione osr:gruppo ?gruppo .
    ?gruppo osr:denominazione ?denominazione .
    ?denominazione osr:titolo ?nomeGruppo .
    FILTER NOT EXISTS { ?adesione osr:fine ?adesioneFine . }
    FILTER NOT EXISTS { ?denominazione osr:fine ?denominazioneFine . }
  }
}
`;

  const rows = await runSparqlQuery(SENATO_ENDPOINT, query);
  return mapSenatoParliamentarians(rows);
}

