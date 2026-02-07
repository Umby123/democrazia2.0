export type BillStatusCategoryId =
  | "to_assign"
  | "assigned"
  | "in_commission"
  | "in_relation"
  | "in_aula"
  | "returned";

export type BillSourceFilter = "CAMERA" | "SENATO";
export type BillSortOption = "updated" | "presented";
export type BillDateRange = "7d" | "30d" | "90d";

export const BILL_STATUS_CATEGORIES: Array<{
  id: BillStatusCategoryId;
  label: string;
  patterns: string[];
}> = [
  {
    id: "to_assign",
    label: "Da assegnare",
    patterns: ["da assegn"],
  },
  {
    id: "assigned",
    label: "Assegnato",
    patterns: ["assegnato"],
  },
  {
    id: "in_commission",
    label: "In commissione",
    patterns: ["esame in comm", "in corso di esame in commissione"],
  },
  {
    id: "in_relation",
    label: "In relazione",
    patterns: ["in relazione", "stato di relazione", "concluso l'esame"],
  },
  {
    id: "in_aula",
    label: "In Aula",
    patterns: ["in discussione", "assemblea"],
  },
  {
    id: "returned",
    label: "Rinviato in commissione",
    patterns: ["rinviato", "rinviato ass."],
  },
];

export const BILL_SOURCE_OPTIONS: Array<{ value: BillSourceFilter; label: string }> = [
  { value: "CAMERA", label: "Camera" },
  { value: "SENATO", label: "Senato" },
];

export const BILL_DATE_RANGES: Array<{ value: BillDateRange; label: string; days: number }> = [
  { value: "7d", label: "Ultimi 7 giorni", days: 7 },
  { value: "30d", label: "Ultimi 30 giorni", days: 30 },
  { value: "90d", label: "Ultimi 90 giorni", days: 90 },
];

export const BILL_SORT_OPTIONS: Array<{ value: BillSortOption; label: string }> = [
  { value: "updated", label: "Ultimo aggiornamento" },
  { value: "presented", label: "Data presentazione" },
];
