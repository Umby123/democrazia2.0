import test from "node:test";
import assert from "node:assert/strict";
import {
  detectCameraBillType,
  detectSenatoBillType,
  isActiveStatus,
} from "../server/bills/classify";

test("Camera titles keep DL/DDL classification", () => {
  assert.equal(
    detectCameraBillType("Conversione in legge del decreto-legge 12 marzo 2026, n. 30"),
    "DL",
  );
  assert.equal(
    detectCameraBillType("Conversione in legge del decreto legge 1 gennaio 2026, n. 1"),
    "DL",
  );
  assert.equal(
    detectCameraBillType("Disposizioni in materia di procedimento amministrativo"),
    "DDL",
  );
});

test("Senato nature keeps DL/DDL classification", () => {
  assert.equal(detectSenatoBillType("Conversione in legge di decreto-legge"), "DL");
  assert.equal(detectSenatoBillType("Disegno di legge ordinario"), "DDL");
  assert.equal(detectSenatoBillType(undefined), "DDL");
});

test("active status exclusion rules are unchanged", () => {
  assert.equal(isActiveStatus(undefined), true);
  assert.equal(isActiveStatus("In esame in commissione"), true);
  assert.equal(isActiveStatus("Approvato definitivamente"), false);
  assert.equal(isActiveStatus("Decaduto"), false);
  assert.equal(isActiveStatus("Ritirato"), false);
  assert.equal(isActiveStatus("Assegnato"), true);
  assert.equal(isActiveStatus("Archiviato"), false);
});
