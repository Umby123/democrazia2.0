import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import NavigationHeader from "@/components/navigation-header";
import CurrentProposal from "@/components/current-proposal";
import MobileNavigation from "@/components/mobile-navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useAuth } from "@/hooks/useAuth";
import type { Proposal, UserProgress } from "@shared/schema";

type VoteStats = {
  total: number;
  approve: number;
  reject: number;
  abstain: number;
  approvePercentage: number;
  rejectPercentage: number;
  abstainPercentage: number;
};

type RegionalStats = Array<{ region: string; approvePercentage: number }>;
type ProposalProgress = UserProgress & { hasVoted?: boolean | null };

export default function Proposal() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const proposalId = parseInt(id || "0");

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
      return;
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: proposal, isLoading: proposalLoading, error } = useQuery<Proposal>({
    queryKey: ["/api/proposals", proposalId],
    enabled: !!proposalId && isAuthenticated,
  });

  const { data: progress, isLoading: progressLoading } = useQuery<ProposalProgress>({
    queryKey: ["/api/progress", proposalId],
    enabled: !!proposalId && isAuthenticated,
  });

  const { data: voteStats, isLoading: voteStatsLoading } = useQuery<VoteStats>({
    queryKey: ["/api/votes/statistics", proposalId],
    enabled: !!proposalId && isAuthenticated,
  });

  const { data: regionalStats, isLoading: regionalStatsLoading } = useQuery<RegionalStats>({
    queryKey: ["/api/votes/regional", proposalId],
    enabled: !!proposalId && isAuthenticated,
  });

  // Handle unauthorized errors
  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
      return;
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

  if (proposalLoading || progressLoading) {
    return (
      <div className="min-h-full bg-slate-50">
        <NavigationHeader />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <Card>
                <CardContent className="p-6">
                  <Skeleton className="h-8 w-3/4 mb-4" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-2/3 mb-4" />
                  <Skeleton className="h-32 w-full" />
                </CardContent>
              </Card>
            </div>
            <div className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <Skeleton className="h-6 w-1/2 mb-4" />
                  <Skeleton className="h-12 w-full mb-2" />
                  <Skeleton className="h-12 w-full mb-2" />
                  <Skeleton className="h-12 w-full" />
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
        <MobileNavigation />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-full bg-slate-50">
        <NavigationHeader />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-red-600">Error loading proposal: {(error as Error).message}</p>
            </CardContent>
          </Card>
        </main>
        <MobileNavigation />
      </div>
    );
  }

  if (!proposal) {
    return (
      <div className="min-h-full bg-slate-50">
        <NavigationHeader />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-slate-600">Proposal not found</p>
            </CardContent>
          </Card>
        </main>
        <MobileNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-50">
      <NavigationHeader />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 lg:pb-8">
        <CurrentProposal 
          proposal={proposal}
          progress={progress}
          voteStats={voteStats}
          regionalStats={regionalStats}
          isVoteStatsLoading={voteStatsLoading}
          isRegionalStatsLoading={regionalStatsLoading}
        />
      </main>

      <MobileNavigation />
    </div>
  );
}
