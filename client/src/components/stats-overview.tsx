import { Card, CardContent } from "@/components/ui/card";
import type { ReactNode } from "react";
import { FileText, Users, Vote, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import logoCompleto from "@/assets/loghi/logo_completo_nosfondo_democrazia.png";

interface StatsOverviewProps {
  stats?: {
    activeBills: number;
    totalParticipants: number;
    totalVotes: number;
  };
  userStats?: {
    totalVotes: number;
    completionRate: number;
  };
  afterHeader?: ReactNode;
  isLoading: boolean;
}

export default function StatsOverview({ stats, userStats, afterHeader, isLoading }: StatsOverviewProps) {
  if (isLoading) {
    return (
      <div className="mb-8">
        <div className="text-center mb-8">
          <Skeleton className="h-8 w-80 mx-auto mb-3" />
          <Skeleton className="h-4 w-96 mx-auto mb-2" />
          <Skeleton className="h-4 w-[560px] mx-auto" />
        </div>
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
      <div className="text-center mb-5">
        <img
          src={logoCompleto}
          alt="Democrazia 2.0"
          className="h-150 w-auto mx-auto"
        />
        <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mt-0">
          Il vero consenso
        </h1>
        <p className="text-base md:text-lg text-slate-700 mt-1 max-w-3xl mx-auto leading-relaxed">
          Democrazia 2.0 ti permette di esprimere un'opinione che prima non potevi esprimere.
        </p>
        <p className="text-base md:text-lg text-slate-700 mt-1 max-w-3xl mx-auto leading-relaxed">
          Con strumenti moderni <strong>impari</strong>, <strong>comprendi</strong> e poi <strong>esprimi sostegno o dissenso</strong>.
          Votare e' per tutti, ma il voto di chi <strong>si informa</strong> conta di piu'.
        </p>
      </div>
      {afterHeader ? <div className="mb-6">{afterHeader}</div> : null}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <FileText className="text-institutional-500 h-8 w-8" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600">Provvedimenti attivi</p>
                <p className="text-2xl font-bold text-slate-900">
                  {stats?.activeBills || 0}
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
