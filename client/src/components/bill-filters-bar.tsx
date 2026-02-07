import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BILL_DATE_RANGES,
  BILL_SOURCE_OPTIONS,
  BILL_SORT_OPTIONS,
  BILL_STATUS_CATEGORIES,
  type BillDateRange,
  type BillSourceFilter,
  type BillSortOption,
  type BillStatusCategoryId,
} from "@shared/bill-filters";

export type BillFiltersState = {
  search?: string;
  statusCategory?: BillStatusCategoryId;
  source?: BillSourceFilter;
  dateRange?: BillDateRange;
  sort?: BillSortOption;
};

interface BillFiltersBarProps {
  filters: BillFiltersState;
  onFiltersChange: (next: BillFiltersState) => void;
}

export default function BillFiltersBar({ filters, onFiltersChange }: BillFiltersBarProps) {
  const [searchDraft, setSearchDraft] = useState(filters.search ?? "");

  useEffect(() => {
    setSearchDraft(filters.search ?? "");
  }, [filters.search]);

  useEffect(() => {
    const handle = setTimeout(() => {
      if ((filters.search ?? "") === searchDraft) {
        return;
      }
      onFiltersChange({ ...filters, search: searchDraft || undefined });
    }, 300);

    return () => clearTimeout(handle);
  }, [searchDraft, filters, onFiltersChange]);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 mb-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
        <div className="lg:col-span-2">
          <label className="text-xs font-medium text-slate-600">Cerca</label>
          <Input
            placeholder="Titolo, codice o stato"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
          />
        </div>

        <div>
          <label className="text-xs font-medium text-slate-600">Stato</label>
          <Select
            value={filters.statusCategory ?? "all"}
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                statusCategory: value === "all" ? undefined : (value as BillStatusCategoryId),
              })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Tutti (in corso)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutti (in corso)</SelectItem>
              {BILL_STATUS_CATEGORIES.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-xs font-medium text-slate-600">Fonte</label>
          <Select
            value={filters.source ?? "all"}
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                source: value === "all" ? undefined : (value as BillSourceFilter),
              })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Tutte" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutte</SelectItem>
              {BILL_SOURCE_OPTIONS.map((source) => (
                <SelectItem key={source.value} value={source.value}>
                  {source.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-xs font-medium text-slate-600">Ultimi aggiornamenti</label>
          <Select
            value={filters.dateRange ?? "all"}
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                dateRange: value === "all" ? undefined : (value as BillDateRange),
              })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Tutti" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutti</SelectItem>
              {BILL_DATE_RANGES.map((range) => (
                <SelectItem key={range.value} value={range.value}>
                  {range.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-600">Ordina per</span>
          <Select
            value={filters.sort ?? "updated"}
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                sort: value as BillSortOption,
              })
            }
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Ultimo aggiornamento" />
            </SelectTrigger>
            <SelectContent>
              {BILL_SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => onFiltersChange({
            search: undefined,
            statusCategory: undefined,
            source: undefined,
            dateRange: undefined,
            sort: "updated",
          })}
        >
          Reset filtri
        </Button>
      </div>
    </div>
  );
}
