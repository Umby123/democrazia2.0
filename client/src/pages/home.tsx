import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, useEffect } from "react";
import NavigationHeader from "@/components/navigation-header";
import StatsOverview from "@/components/stats-overview";
import ProposalsList from "@/components/proposals-list";
import PersonalDashboard from "@/components/personal-dashboard";
import MobileNavigation from "@/components/mobile-navigation";
import BillsIntro from "@/components/bills-intro";
import CitizensWantCard from "@/components/citizens-want-card";
import VotingHistoryCard from "@/components/voting-history-card";
import type { Proposal } from "@shared/schema";

type OverviewStats = {
  activeBills: number;
  totalParticipants: number;
  totalVotes: number;
};

type UserStats = {
  totalVotes: number;
  completionRate: number;
  votingHistory: Array<{
    title: string;
    kind: string;
    voteType: string;
    createdAt: string | Date;
  }>;
};

type PaginatedResponse<T> = {
  items: T[];
  total: number;
  limit?: number;
  offset?: number;
};

const PAGE_SIZE = 10;

export default function Home() {
  const [proposalPage, setProposalPage] = useState(1);
  const proposalOffset = useMemo(() => (proposalPage - 1) * PAGE_SIZE, [proposalPage]);

  const { data: proposalsData, isLoading: proposalsLoading } = useQuery<PaginatedResponse<Proposal>>({
    queryKey: [`/api/proposals/important?limit=${PAGE_SIZE}&offset=${proposalOffset}`],
  });

  const totalProposalPages = proposalsData?.total
    ? Math.max(1, Math.ceil(proposalsData.total / PAGE_SIZE))
    : 1;

  useEffect(() => {
    if (proposalPage > totalProposalPages) {
      setProposalPage(totalProposalPages);
    }
  }, [proposalPage, totalProposalPages]);

  const { data: stats, isLoading: statsLoading } = useQuery<OverviewStats>({
    queryKey: ["/api/statistics/overview"],
  });

  const { data: userStats, isLoading: userStatsLoading } = useQuery<UserStats>({
    queryKey: ["/api/statistics/user"],
  });

  return (
    <div className="min-h-full bg-slate-50">
      <NavigationHeader />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-20 lg:pb-8">
        <StatsOverview
          stats={stats}
          isLoading={statsLoading}
          userStats={userStats}
          afterHeader={<BillsIntro />}
        />

        <CitizensWantCard />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <ProposalsList
            proposals={proposalsData?.items}
            total={proposalsData?.total}
            currentPage={proposalPage}
            totalPages={totalProposalPages}
            onPageChange={setProposalPage}
            isLoading={proposalsLoading}
          />
          <PersonalDashboard userStats={userStats} isLoading={userStatsLoading} />
        </div>

        <VotingHistoryCard userStats={userStats} isLoading={userStatsLoading} />
      </main>

      <MobileNavigation />
    </div>
  );
}
