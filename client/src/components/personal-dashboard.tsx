import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Medal, GraduationCap, Users } from "lucide-react";

interface PersonalDashboardProps {
  userStats?: {
    totalVotes: number;
    completionRate: number;
    votingHistory: Array<{
      title: string;
      kind: string;
      voteType: string;
      createdAt: Date | string;
    }>;
  };
  isLoading: boolean;
}

export default function PersonalDashboard({ userStats, isLoading }: PersonalDashboardProps) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-6 w-32 mb-4" />
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="w-full h-2 rounded-full" />
            </div>
            <div>
              <Skeleton className="h-5 w-24 mb-3" />
              <div className="grid grid-cols-3 gap-2">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-16 rounded-lg" />
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">I Tuoi Progressi</h3>

        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-700">Livello Partecipazione</span>
              <span className="text-sm text-institutional-600">
                {(userStats?.totalVotes || 0) >= 10 ? "Cittadino Esperto" :
                 (userStats?.totalVotes || 0) >= 5 ? "Cittadino Attivo" : "Nuovo Cittadino"}
              </span>
            </div>
            <Progress value={Math.min(((userStats?.totalVotes || 0) / 10) * 100, 100)} className="h-2" />
            <p className="text-xs text-slate-500 mt-1">
              {Math.max(0, 10 - (userStats?.totalVotes || 0))} voti per il prossimo livello
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Riconoscimenti</h4>
            <div className="grid grid-cols-3 gap-2">
              <div className={`text-center p-3 rounded-lg border ${
                (userStats?.totalVotes || 0) > 0
                  ? "bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200"
                  : "bg-slate-50 border-slate-200"
              }`}>
                <Medal className={`h-5 w-5 mx-auto mb-1 ${
                  (userStats?.totalVotes || 0) > 0 ? "text-yellow-600" : "text-slate-400"
                }`} />
                <p className={`text-xs font-medium ${
                  (userStats?.totalVotes || 0) > 0 ? "text-yellow-800" : "text-slate-500"
                }`}>
                  Primo Voto
                </p>
              </div>
              <div className={`text-center p-3 rounded-lg border ${
                (userStats?.completionRate || 0) >= 80
                  ? "bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200"
                  : "bg-slate-50 border-slate-200"
              }`}>
                <GraduationCap className={`h-5 w-5 mx-auto mb-1 ${
                  (userStats?.completionRate || 0) >= 80 ? "text-blue-600" : "text-slate-400"
                }`} />
                <p className={`text-xs font-medium ${
                  (userStats?.completionRate || 0) >= 80 ? "text-blue-800" : "text-slate-500"
                }`}>
                  Studioso
                </p>
              </div>
              <div className={`text-center p-3 rounded-lg border ${
                (userStats?.totalVotes || 0) >= 5
                  ? "bg-gradient-to-br from-green-50 to-green-100 border-green-200"
                  : "bg-slate-50 border-slate-200"
              }`}>
                <Users className={`h-5 w-5 mx-auto mb-1 ${
                  (userStats?.totalVotes || 0) >= 5 ? "text-green-600" : "text-slate-400"
                }`} />
                <p className={`text-xs font-medium ${
                  (userStats?.totalVotes || 0) >= 5 ? "text-green-800" : "text-slate-500"
                }`}>
                  Partecipe
                </p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Statistiche Personali</h4>
            <div className="space-y-2 text-sm text-slate-600">
              <div className="flex justify-between">
                <span>Voti totali</span>
                <span className="font-medium text-slate-900">{userStats?.totalVotes || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Tasso completamento</span>
                <span className="font-medium text-slate-900">{userStats?.completionRate?.toFixed(0) || 0}%</span>
              </div>
              <div className="flex justify-between">
                <span>Livello</span>
                <span className="font-medium text-slate-900">
                  {(userStats?.totalVotes || 0) >= 10 ? "Esperto" :
                   (userStats?.totalVotes || 0) >= 5 ? "Attivo" : "Iniziale"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
