import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import NavigationHeader from "@/components/navigation-header";
import MobileNavigation from "@/components/mobile-navigation";
import BillDetail from "@/components/bill-detail";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useAuth } from "@/hooks/useAuth";

type Bill = {
  id: number;
  billType: string;
  title: string;
  billCode?: string | null;
  source?: string | null;
  currentStatus?: string | null;
  presentedAt?: string | null;
  lastActionAt?: string | null;
  officialUrl?: string | null;
  documentUrl?: string | null;
};

type BillProgress = {
  hasCompletedChat?: boolean | null;
  hasPassedQuiz?: boolean | null;
  canVote?: boolean | null;
  hasVoted?: boolean | null;
};

type VoteStats = {
  total: number;
  approve: number;
  reject: number;
  abstain: number;
  approvePercentage: number;
  rejectPercentage: number;
  abstainPercentage: number;
};

export default function BillPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const billId = parseInt(id || "0");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Accesso richiesto",
        description: "Effettua l'accesso per continuare.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: bill, isLoading: billLoading, error } = useQuery<Bill>({
    queryKey: ["/api/bills", billId],
    enabled: !!billId && isAuthenticated,
  });

  const { data: progress, isLoading: progressLoading } = useQuery<BillProgress>({
    queryKey: ["/api/bills", billId, "progress"],
    enabled: !!billId && isAuthenticated,
  });

  const { data: voteStats, isLoading: voteStatsLoading } = useQuery<VoteStats>({
    queryKey: ["/api/bills", billId, "votes", "statistics"],
    enabled: !!billId && isAuthenticated,
  });

  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Accesso richiesto",
        description: "Effettua l'accesso per continuare.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
    }
  }, [error, toast]);

  if (!isAuthenticated || authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-institutional-500 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (billLoading || progressLoading) {
    return (
      <div className="min-h-full bg-slate-50">
        <NavigationHeader />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-8 w-3/4 mb-4" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-2/3 mb-4" />
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="min-h-full bg-slate-50">
        <NavigationHeader />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="p-6">Provvedimento non trovato.</CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-50">
      <NavigationHeader />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 lg:pb-8">
        <BillDetail bill={bill} progress={progress} voteStats={voteStats} isVoteStatsLoading={voteStatsLoading} />
      </main>
      <MobileNavigation />
    </div>
  );
}
