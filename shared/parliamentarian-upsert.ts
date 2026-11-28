import type { InsertParliamentarian } from "./schema";

/**
 * SET puro dell'upsert parlamentari (stesso oggetto usato in
 * onConflictDoUpdate di `DatabaseStorage.upsertParliamentarian`): su record
 * esistente aggiorna anche biografia, fonte, licenza, data di aggiornamento
 * e dati anagrafici, non solo i campi base.
 */
export function buildParliamentarianUpsertSet(input: InsertParliamentarian) {
  return {
    chamber: input.chamber,
    legislature: input.legislature,
    firstName: input.firstName,
    lastName: input.lastName,
    fullName: input.fullName,
    politicalGroup: input.politicalGroup,
    constituency: input.constituency,
    role: input.role,
    photoUrl: input.photoUrl,
    officialUrl: input.officialUrl,
    biography: input.biography,
    biographySource: input.biographySource,
    biographyLicense: input.biographyLicense,
    biographyUpdatedAt: input.biographyUpdatedAt,
    birthDate: input.birthDate,
    birthPlace: input.birthPlace,
    residence: input.residence,
    isActive: input.isActive,
    lastSeenAt: input.lastSeenAt ?? new Date(),
    lastSyncedAt: new Date(),
    updatedAt: new Date(),
  };
}
