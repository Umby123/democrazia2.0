import test from "node:test";
import assert from "node:assert/strict";
import { extractSparqlBindings, type SparqlRow } from "../server/parliamentarians/parse";
import { mapCameraActs, mapSenatoActs } from "../server/parliamentarians/act-parse";

function row(values: Record<string, string>): SparqlRow {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, { type: "literal", value }]),
  );
}

test("SPARQL empty bindings are distinct from malformed responses", () => {
  assert.deepEqual(extractSparqlBindings({ results: { bindings: [] } }), []);
  assert.throws(() => extractSparqlBindings({}), /missing results/);
  assert.throws(() => extractSparqlBindings({ results: {} }), /missing results.bindings/);
  assert.throws(() => extractSparqlBindings({ results: { bindings: {} } }), /not an array/);
  assert.throws(() => extractSparqlBindings("not json"), /JSON object/);
});

test("Camera acts distinguish first signer from co-signers", () => {
  const acts = mapCameraActs([
    row({
      atto: "http://dati.camera.it/ocd/atto.rdf/A123",
      title: "Disposizioni di prova",
      identifier: "123",
      date: "20240115",
      action: "proposta",
    }),
    row({
      atto: "http://dati.camera.it/ocd/atto.rdf/A456",
      title: "Altro atto",
      action: "firma",
      date: "20231201",
    }),
    row({ atto: "http://dati.camera.it/ocd/atto.rdf/A999", title: "Senza azione" }),
  ]);

  assert.equal(acts.length, 2);
  assert.equal(acts[0].externalId, "A123");
  assert.equal(acts[0].action, "proposta");
  assert.equal(acts[0].actCode, "C.123");
  assert.equal(acts[0].presentedAt?.toISOString().slice(0, 10), "2024-01-15");
  assert.equal(acts[1].action, "firma");
});

test("Senato acts use the first-signer flag and keep source attribution", () => {
  const acts = mapSenatoActs([
    row({ ddl: "http://dati.senato.it/ddl/100", title: "DDL primo", primo: "1", code: "100" }),
    row({ ddl: "http://dati.senato.it/ddl/101", title: "DDL firmato", primo: "0", code: "101" }),
  ]);

  assert.deepEqual(acts.map((act) => act.action), ["proposta", "firma"]);
  assert.equal(acts[0].actCode, "S.100");
  assert.equal(acts[0].license, "CC BY 3.0");
  assert.equal(acts[1].source, "SENATO");
});
