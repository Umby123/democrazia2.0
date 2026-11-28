import test from "node:test";
import assert from "node:assert/strict";
import {
  mapCameraParliamentarians,
  mapSenatoParliamentarians,
  externalIdFromUri,
  normalizeTextValue,
  type SparqlRow,
} from "../server/parliamentarians/parse";

function row(values: Record<string, string>): SparqlRow {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, { type: "literal", value }]),
  );
}

test("Camera rows are normalized and deduplicated", () => {
  const rows = [
    row({
      deputato: "http://dati.camera.it/ocd/deputato.rdf/d12345_19",
      firstName: "MARIO",
      lastName: "ROSSI",
      groupLabel: "GRUPPO UNO",
      officialUrl: "https://www.camera.it/scheda/12345",
      photoUrl: "https://www.camera.it/foto/12345.jpg",
      start: "20221013",
      end: "20240101",
    }),
    row({
      deputato: "http://dati.camera.it/ocd/deputato.rdf/d12345_19",
      firstName: "MARIO",
      lastName: "ROSSI",
      adesioneLabel: "GRUPPO DUE (01.01.2024-01.01.2025)",
      start: "20221013",
    }),
  ];

  const members = mapCameraParliamentarians(rows);

  assert.equal(members.length, 1);
  assert.equal(members[0].source, "CAMERA");
  assert.equal(members[0].chamber, "camera");
  assert.equal(members[0].externalId, "d12345_19");
  assert.equal(members[0].fullName, "MARIO ROSSI");
  assert.equal(members[0].politicalGroup, "GRUPPO UNO");
  assert.equal(members[0].officialUrl, "https://www.camera.it/scheda/12345");
  assert.equal(members[0].isActive, true);
});

test("Senato rows keep group, role and mandate end", () => {
  const rows = [
    row({
      senatore: "http://dati.senato.it/senatore/98765",
      nome: "ANNA",
      cognome: "BIANCHI",
      tipoMandato: "eletto",
      nomeGruppo: "GRUPPO SENATO",
    }),
    row({
      senatore: "http://dati.senato.it/senatore/98766",
      nome: "LUIGI",
      cognome: "VERDI",
      tipoMandato: "eletto",
      fine: "2025-01-01",
    }),
  ];

  const members = mapSenatoParliamentarians(rows);

  assert.equal(members.length, 2);
  assert.equal(members[0].source, "SENATO");
  assert.equal(members[0].chamber, "senato");
  assert.equal(members[0].externalId, "98765");
  assert.equal(members[0].fullName, "ANNA BIANCHI");
  assert.equal(members[0].politicalGroup, "GRUPPO SENATO");
  assert.equal(members[0].role, "eletto");
  assert.equal(members[0].isActive, true);
  assert.equal(members[1].isActive, false);
});

test("URI and text helpers are deterministic", () => {
  assert.equal(
    externalIdFromUri("http://dati.camera.it/ocd/deputato.rdf/d12345_19?x=1"),
    "d12345_19",
  );
  assert.equal(normalizeTextValue("  ROSSI &amp; FIGLI  "), "ROSSI & FIGLI");
  assert.equal(normalizeTextValue(""), null);
});
