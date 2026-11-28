import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Bookmark, Calendar, User } from "lucide-react";
import { Link } from "wouter";
import type { Proposal } from "@shared/schema";
import PaginationControls from "@/components/pagination-controls";

interface ProposalsListProps {
  proposals?: Proposal[];
  total?: number;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  isLoading: boolean;
}

export default function ProposalsList({
  proposals,
  total = 0,
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  isLoading,
}: ProposalsListProps) {
  if (isLoading) {
    return (
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-6 w-24" />
        </div>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-24 mb-3" />
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full mb-4" />
                <div className="flex items-center justify-between text-sm mb-4">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-20" />
                </div>
                <div className="flex space-x-2">
                  <Skeleton className="h-9 flex-1" />
                  <Skeleton className="h-9 w-12" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Proposte importanti per te</h2>
          <p className="text-sm text-slate-500">Non hai ancora espresso un voto su queste proposte.</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="text-xs">
            {total} da valutare
          </Badge>
          <Button variant="link" className="text-institutional-600 hover:text-institutional-700 font-medium p-0">
            Vedi tutte →
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {proposals && proposals.length > 0 ? (
          (onPageChange ? proposals : proposals.slice(0, 3)).map((proposal) => (
            <Card key={proposal.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <Badge variant="secondary" className="bg-institutional-100 text-institutional-700 mb-3">
                  {proposal.billNumber}
                </Badge>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{proposal.title}</h3>
                <p className="text-slate-600 text-sm mb-4 line-clamp-2">{proposal.description}</p>
                
                <div className="flex items-center justify-between text-sm text-slate-500 mb-4">
                  <div className="flex items-center space-x-4">
                    <span className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      {new Date(proposal.submissionDate!).toLocaleDateString('it-IT')}
                    </span>
                    <span className="flex items-center">
                      <User className="h-4 w-4 mr-1" />
                      {proposal.author}
                    </span>
                  </div>
                  <span>
                    Scadenza: {new Date(proposal.deadline).toLocaleDateString('it-IT')}
                  </span>
                </div>

                <div className="flex space-x-2">
                  <Link href={`/proposal/${proposal.id}`} className="flex-1">
                    <Button className="w-full bg-institutional-500 hover:bg-institutional-600">
                      Partecipa
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="icon"
                    className="text-slate-600 hover:text-slate-700 border-slate-200 hover:border-slate-300"
                  >
                    <Bookmark className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-slate-600">Hai gia' votato tutte le proposte attive</p>
            </CardContent>
          </Card>
        )}
      </div>

      {totalPages > 1 && onPageChange ? (
        <PaginationControls
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
      ) : null}
    </div>
  );
}
