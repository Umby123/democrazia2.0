import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, X, Minus, Medal, GraduationCap, Users, Circle } from "lucide-react";

interface PersonalDashboardProps {
  userStats?: {
    totalVotes: number;
    completionRate: number;
    votingHistory: Array<{
      proposalTitle: string;
      voteType: string;
      createdAt: Date;
    }>;
  };
  isLoading: boolean;
}

export default function PersonalDashboard({ userStats, isLoading }: PersonalDashboardProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Voting History Skeleton */}
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-6 w-32 mb-4" />
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-4 bg-slate-50 rounded-lg">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-5 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Progress Skeleton */}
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
      </div>
    );
  }

  const getVoteIcon = (voteType: string) => {
    switch (voteType) {
      case 'approve':
        return <Check className="text-white h-4 w-4" />;
      case 'reject':
        return <X className="text-white h-4 w-4" />;
      case 'abstain':
        return <Minus className="text-white h-4 w-4" />;
      default:
        return <Circle className="text-white h-4 w-4" />;
    }
  };

  const getVoteColor = (voteType: string) => {
    switch (voteType) {
      case 'approve':
        return 'bg-approval-500';
      case 'reject':
        return 'bg-rejection-500';
      case 'abstain':
        return 'bg-yellow-500';
      default:
        return 'bg-slate-500';
    }
  };

  const getVoteLabel = (voteType: string) => {
    switch (voteType) {
      case 'approve':
        return 'Favorevole';
      case 'reject':
        return 'Contrario';
      case 'abstain':
        return 'Astensione';
      default:
        return 'Sconosciuto';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Voting History */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">La Tua Cronologia</h3>
          
          <div className="space-y-4">
            {userStats?.votingHistory && userStats.votingHistory.length > 0 ? (
              userStats.votingHistory.slice(0, 3).map((vote, index) => (
                <div key={index} className="flex items-center space-x-4 p-4 bg-slate-50 rounded-lg">
                  <div className="flex-shrink-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${getVoteColor(vote.voteType)}`}>
                      {getVoteIcon(vote.voteType)}
                    </div>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-slate-900">{vote.proposalTitle}</h4>
                    <p className="text-sm text-slate-600">
                      Votato: {getVoteLabel(vote.voteType)} • {new Date(vote.createdAt).toLocaleDateString('it-IT')}
                    </p>
                  </div>
                  <div className="text-xs text-slate-500">Registrato</div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-slate-500">Nessun voto registrato ancora</p>
                <p className="text-sm text-slate-400 mt-1">I tuoi voti appariranno qui</p>
              </div>
            )}
          </div>

          <Button variant="link" className="w-full mt-4 text-institutional-600 hover:text-institutional-700 font-medium text-sm p-0">
            Vedi cronologia completa →
          </Button>
        </CardContent>
      </Card>

      {/* Achievement & Progress */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">I Tuoi Progressi</h3>
          
          <div className="space-y-6">
            {/* Participation Level */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">Livello Partecipazione</span>
                <span className="text-sm text-institutional-600">
                  {(userStats?.totalVotes || 0) >= 10 ? 'Cittadino Esperto' : 
                   (userStats?.totalVotes || 0) >= 5 ? 'Cittadino Attivo' : 'Nuovo Cittadino'}
                </span>
              </div>
              <Progress value={Math.min(((userStats?.totalVotes || 0) / 10) * 100, 100)} className="h-2" />
              <p className="text-xs text-slate-500 mt-1">
                {Math.max(0, 10 - (userStats?.totalVotes || 0))} voti per il prossimo livello
              </p>
            </div>

            {/* Achievements */}
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-3">Riconoscimenti</h4>
              <div className="grid grid-cols-3 gap-2">
                <div className={`text-center p-3 rounded-lg border ${
                  (userStats?.totalVotes || 0) > 0 
                    ? 'bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200' 
                    : 'bg-slate-50 border-slate-200'
                }`}>
                  <Medal className={`h-5 w-5 mx-auto mb-1 ${
                    (userStats?.totalVotes || 0) > 0 ? 'text-yellow-600' : 'text-slate-400'
                  }`} />
                  <p className={`text-xs font-medium ${
                    (userStats?.totalVotes || 0) > 0 ? 'text-yellow-800' : 'text-slate-500'
                  }`}>
                    Primo Voto
                  </p>
                </div>
                <div className={`text-center p-3 rounded-lg border ${
                  (userStats?.completionRate || 0) >= 80 
                    ? 'bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200' 
                    : 'bg-slate-50 border-slate-200'
                }`}>
                  <GraduationCap className={`h-5 w-5 mx-auto mb-1 ${
                    (userStats?.completionRate || 0) >= 80 ? 'text-blue-600' : 'text-slate-400'
                  }`} />
                  <p className={`text-xs font-medium ${
                    (userStats?.completionRate || 0) >= 80 ? 'text-blue-800' : 'text-slate-500'
                  }`}>
                    Studioso
                  </p>
                </div>
                <div className={`text-center p-3 rounded-lg border ${
                  (userStats?.totalVotes || 0) >= 5 
                    ? 'bg-gradient-to-br from-green-50 to-green-100 border-green-200' 
                    : 'bg-slate-50 border-slate-200'
                }`}>
                  <Users className={`h-5 w-5 mx-auto mb-1 ${
                    (userStats?.totalVotes || 0) >= 5 ? 'text-green-600' : 'text-slate-400'
                  }`} />
                  <p className={`text-xs font-medium ${
                    (userStats?.totalVotes || 0) >= 5 ? 'text-green-800' : 'text-slate-500'
                  }`}>
                    Partecipe
                  </p>
                </div>
              </div>
            </div>

            {/* Statistics Summary */}
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-3">Statistiche Personali</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Voti totali</span>
                  <span className="font-medium">{userStats?.totalVotes || 0}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Tasso completamento</span>
                  <span className="font-medium">{(userStats?.completionRate || 0).toFixed(0)}%</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
