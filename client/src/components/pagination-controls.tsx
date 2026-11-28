import { Button } from "@/components/ui/button";
import { buildPages } from "@shared/pagination";

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function PaginationControls({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationControlsProps) {
  if (totalPages <= 1) {
    return null;
  }

  const safePage = Math.min(Math.max(currentPage, 1), totalPages);
  const pages = buildPages(safePage, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(Math.max(safePage - 1, 1))}
        disabled={safePage === 1}
      >
        Precedente
      </Button>

      {pages.map((page, index) =>
        page === "ellipsis" ? (
          <span key={`ellipsis-${index}`} className="px-2 text-slate-500">
            ...
          </span>
        ) : (
          <Button
            key={page}
            variant={page === safePage ? "default" : "outline"}
            size="sm"
            onClick={() => onPageChange(page)}
            className={page === safePage ? "bg-institutional-500 hover:bg-institutional-600" : undefined}
          >
            {page}
          </Button>
        ),
      )}

      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(Math.min(safePage + 1, totalPages))}
        disabled={safePage === totalPages}
      >
        Successiva
      </Button>
    </div>
  );
}
