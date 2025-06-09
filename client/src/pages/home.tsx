import { useQuery } from "@tanstack/react-query";
import NavigationHeader from "@/components/navigation-header";
import StatsOverview from "@/components/stats-overview";
import ProposalsList from "@/components/proposals-list";
import PersonalDashboard from "@/components/personal-dashboard";
import MobileNavigation from "@/components/mobile-navigation";

export default function Home() {
  const { data: proposals, isLoading: proposalsLoading } = useQuery({
    queryKey: ["/api/proposals"],
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/statistics/overview"],
  });

  const { data: userStats, isLoading: userStatsLoading } = useQuery({
    queryKey: ["/api/statistics/user"],
  });

  return (
    <div className="min-h-full bg-slate-50">
      <NavigationHeader />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 lg:pb-8">
        <StatsOverview stats={stats} isLoading={statsLoading} userStats={userStats} />
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <ProposalsList proposals={proposals} isLoading={proposalsLoading} />
          <PersonalDashboard userStats={userStats} isLoading={userStatsLoading} />
        </div>
      </main>

      <MobileNavigation />
    </div>
  );
}
