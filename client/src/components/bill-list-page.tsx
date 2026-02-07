import { useMemo, useState, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import NavigationHeader from "@/components/navigation-header";
import MobileNavigation from "@/components/mobile-navigation";
import BillsList from "@/components/bills-list";
import PaginationControls from "@/components/pagination-controls";
import BillFiltersBar, { type BillFiltersState } from "@/components/bill-filters-bar";

type Bill = {
  id: number;
  source: string;
  billType: string;
  billCode: string | null;
  title: string;
  presentedAt: string | null;
  currentStatus: string | null;
  lastActionAt: string | null;
  officialUrl: string | null;
  documentUrl: string | null;
};

type PaginatedResponse<T> = {
  items: T[];
  total: number;
  limit?: number;
  offset?: number;
};

interface BillListPageProps {
  type: "DL" | "DDL";
  title: string;
  description: string;
  headerTop?: ReactNode;
  extraContent?: ReactNode;
}

const PAGE_SIZE = 10;

export default function BillListPage({
  type,
  title,
  description,
  headerTop,
  extraContent,
}: BillListPageProps) {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<BillFiltersState>({
    sort: "updated",
  });
  const offset = useMemo(() => (page - 1) * PAGE_SIZE, [page]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("type", type);
    params.set("status", "active");
    params.set("limit", PAGE_SIZE.toString());
    params.set("offset", offset.toString());

    if (filters.source) params.set("source", filters.source);
    if (filters.statusCategory) params.set("statusCategory", filters.statusCategory);
    if (filters.dateRange) params.set("date", filters.dateRange);
    if (filters.sort) params.set("sort", filters.sort);
    if (filters.search) params.set("search", filters.search);

    return `/api/bills?${params.toString()}`;
  }, [type, offset, filters]);

  const { data, isLoading } = useQuery<PaginatedResponse<Bill>>({
    queryKey: [queryString],
  });

  const totalPages = data?.total ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  useEffect(() => {
    setPage(1);
  }, [filters.statusCategory, filters.source, filters.dateRange, filters.sort, filters.search]);

  return (
    <div className="min-h-full bg-slate-50">
      <NavigationHeader />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 lg:pb-8">
        <div className="mb-8">
          {headerTop ? <div className="mb-4">{headerTop}</div> : null}
          <h1 className="text-3xl font-bold text-slate-900 mb-2">{title}</h1>
          <p className="text-sm text-slate-600 max-w-3xl">{description}</p>
          {extraContent ? <div className="mt-4">{extraContent}</div> : null}
        </div>

        <BillFiltersBar filters={filters} onFiltersChange={setFilters} />

        <BillsList
          title={title}
          bills={data?.items ?? []}
          total={data?.total ?? 0}
          isLoading={isLoading}
        />

        <PaginationControls
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </main>

      <MobileNavigation />
    </div>
  );
}
