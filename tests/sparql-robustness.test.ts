import test from "node:test";
import assert from "node:assert/strict";
import { extractSparqlBindings } from "../server/parliamentarians/parse";

test("extractSparqlBindings rejects rows with malformed cells", () => {
  // cella non-oggetto
  assert.throws(
    () => extractSparqlBindings({ results: { bindings: [{ a: "oops" }] } }),
    /invalid binding cell/,
  );
  // cella senza value stringa
  assert.throws(
    () => extractSparqlBindings({ results: { bindings: [{ a: { type: "literal" } }] } }),
    /invalid binding cell/,
  );
  // cella con value non-stringa
  assert.throws(
    () => extractSparqlBindings({ results: { bindings: [{ a: { type: "literal", value: 42 } }] } }),
    /invalid binding cell/,
  );
  // riga non-oggetto
  assert.throws(
    () => extractSparqlBindings({ results: { bindings: ["row"] } }),
    /invalid binding row/,
  );
});

test("extractSparqlBindings keeps valid rows and empty results usable", () => {
  const rows = extractSparqlBindings({
    results: {
      bindings: [
        { title: { type: "literal", value: "DDL prova" } },
        { title: { type: "uri", value: "http://example.test/1" } },
      ],
    },
  });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].title.value, "DDL prova");
  assert.deepEqual(extractSparqlBindings({ results: { bindings: [] } }), []);
});

test("partial payloads never silently become empty valid results", () => {
  // bindings mancante -> errore, non []
  assert.throws(() => extractSparqlBindings({ results: {} }), /missing results.bindings/);
  // contenitore non-oggetto -> errore, non cache sostituibile
  assert.throws(() => extractSparqlBindings(null), /JSON object/);
});
