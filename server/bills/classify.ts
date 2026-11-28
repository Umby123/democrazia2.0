export const BILL_STATUS_EXCLUDE_TERMS = [
  "approvato",
  "conclus",
  "decad",
  "ritirat",
  "respint",
  "assorbit",
  "archiviat",
  "inammissibil",
] as const;

export type BillType = "DL" | "DDL";

export function isActiveStatus(status?: string | null): boolean {
  if (!status) {
    return true;
  }

  const normalized = status.toLowerCase();
  return !BILL_STATUS_EXCLUDE_TERMS.some((term) => normalized.includes(term));
}

export function detectCameraBillType(title: string): BillType {
  const titleLower = title.toLowerCase();
  return titleLower.includes("decreto-legge") ||
    titleLower.includes("decreto legge")
    ? "DL"
    : "DDL";
}

export function detectSenatoBillType(nature?: string | null): BillType {
  return nature?.toLowerCase().includes("conversione") ? "DL" : "DDL";
}
