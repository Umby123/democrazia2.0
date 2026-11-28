import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyActsFetch,
  mapCameraActsWithStats,
  mapSenatoActsWithStats,
} from "../server/parliamentarians/act-parse";
import type { SparqlRow } from "../server/parliamentarians/parse";

function row(values: Record<string, string>): SparqlRow {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, { type: "literal", value }]),
  );
}

test("(a) well-formed but partial response is not usable and must not replace cache", () => {
  const mapped = mapCameraActsWithStats([
    row({
      atto: "http://dati.camera.it/ocd/atto.rdf/A1",
      title: "Atto valido",
      action: "proposta",
    }),
    // Riga ben formata ma inutilizzabile: mancano identificativo e titolo.
    row({ atto: "http://dati.camera.it/ocd/atto.rdf/A2", action: "firma" }),
  ]);

  assert.equal(mapped.records.length, 1);
  assert.equal(mapped.dropped, 1);
  const verdict = classifyActsFetch(mapped);
  assert.equal(verdict.usable, false);
  assert.match(
    (verdict as { reason: string }).reason,
    /partial sparql response: 1 row\(s\) dropped, 1 valid/,
  );
});

test("(a) fully dropped response is not a valid empty result", () => {
  const mapped = mapSenatoActsWithStats([row({ ddl: "http://dati.senato.it/ddl/1" })]);
  assert.equal(mapped.records.length, 0);
  assert.equal(mapped.dropped, 1);
  assert.equal(classifyActsFetch(mapped).usable, false);
});

test("(a) complete response with zero drops stays usable (cache refresh allowed)", () => {
  const camera = mapCameraActsWithStats([
    row({
      atto: "http://dati.camera.it/ocd/atto.rdf/A1",
      title: "Atto valido",
      action: "firma",
    }),
  ]);
  assert.equal(camera.dropped, 0);
  assert.equal(classifyActsFetch(camera).usable, true);

  const empty = mapSenatoActsWithStats([]);
  assert.equal(empty.dropped, 0);
  assert.equal(classifyActsFetch(empty).usable, true);
});
