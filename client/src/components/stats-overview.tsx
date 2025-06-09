import { Card, CardContent } from "@/components/ui/card";
import { FileText, Users, Vote, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface StatsOverviewProps {
  stats?: {
    activeProposals: number;
    totalParticipants: number;
    totalVotes: number;
  };
  userStats?: {
    totalVotes: number;
    completionRate: number;
  };
  isLoading: boolean;
}

export default function StatsOverview({ stats, userStats, isLoading }: StatsOverviewProps) {
  if (isLoading) {
    return (
      <div className="mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <Skeleton className="h-8 w-8 rounded mr-4" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-20 mb-2" />
                    <Skeleton className="h-8 w-16" />
                  </div>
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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <FileText className="text-institutional-500 h-8 w-8" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600">Proposte Attive</p>
                <p className="text-2xl font-bold text-slate-900">
                  {stats?.activeProposals || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="text-approval-500 h-8 w-8" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600">Partecipanti</p>
                <p className="text-2xl font-bold text-slate-900">
                  {stats?.totalParticipants?.toLocaleString() || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Vote className="text-blue-500 h-8 w-8" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600">I Tuoi Voti</p>
                <p className="text-2xl font-bold text-slate-900">
                  {userStats?.totalVotes || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <TrendingUp className="text-yellow-500 h-8 w-8" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600">Tasso Completamento</p>
                <p className="text-2xl font-bold text-slate-900">
                  {userStats?.completionRate?.toFixed(0) || 0}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
