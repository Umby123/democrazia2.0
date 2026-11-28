import test from "node:test";
import assert from "node:assert/strict";
import { buildParliamentarianUpsertSet } from "../shared/parliamentarian-upsert";

const base = {
  source: "CAMERA",
  externalId: "d12345_19",
  chamber: "camera",
  legislature: 19,
  firstName: "Mario",
  lastName: "Rossi",
  fullName: "Mario Rossi",
  politicalGroup: "Gruppo Uno",
  constituency: null,
  role: "Deputato",
  photoUrl: null,
  officialUrl: null,
  biography: null,
  biographySource: null,
  biographyLicense: null,
  biographyUpdatedAt: null,
  birthDate: null,
  birthPlace: null,
  residence: null,
  isActive: true,
} as const;

test("(e) upsert on existing record also refreshes biography and civil data", () => {
  const set = buildParliamentarianUpsertSet({
    ...base,
    biography: "Nato a Roma.",
    biographySource: "https://dati.camera.it/ocd/deputato.rdf/d12345_19",
    biographyLicense: "CC BY-SA 4.0",
    biographyUpdatedAt: new Date("2024-05-01T00:00:00.000Z"),
    birthDate: "1970-01-02",
    birthPlace: "Roma (RM)",
    residence: "Milano (MI)",
    politicalGroup: "Gruppo Due",
  });

  assert.equal(set.biography, "Nato a Roma.");
  assert.equal(set.biographySource, "https://dati.camera.it/ocd/deputato.rdf/d12345_19");
  assert.equal(set.biographyLicense, "CC BY-SA 4.0");
  assert.deepEqual(set.biographyUpdatedAt, new Date("2024-05-01T00:00:00.000Z"));
  assert.equal(set.birthDate, "1970-01-02");
  assert.equal(set.birthPlace, "Roma (RM)");
  assert.equal(set.residence, "Milano (MI)");
  assert.equal(set.politicalGroup, "Gruppo Due");
  assert.equal(set.fullName, "Mario Rossi");
  assert.ok(set.updatedAt instanceof Date);
  assert.ok(set.lastSyncedAt instanceof Date);
});

test("(e) upsert set keeps base fields and nulls without dropping keys", () => {
  const set = buildParliamentarianUpsertSet({ ...base });
  for (const key of [
    "chamber", "legislature", "firstName", "lastName", "fullName",
    "biography", "biographySource", "biographyLicense", "biographyUpdatedAt",
    "birthDate", "birthPlace", "residence", "isActive",
  ] as const) {
    assert.ok(key in set, `upsert set must include ${key}`);
  }
  assert.equal(set.biography, null);
});
