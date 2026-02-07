import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, X, Minus, Circle } from "lucide-react";

interface VotingHistoryCardProps {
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

export default function VotingHistoryCard({ userStats, isLoading }: VotingHistoryCardProps) {
  if (isLoading) {
    return (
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
    );
  }

  const getVoteIcon = (voteType: string) => {
    switch (voteType) {
      case "approve":
        return <Check className="text-white h-4 w-4" />;
      case "reject":
        return <X className="text-white h-4 w-4" />;
      case "abstain":
        return <Minus className="text-white h-4 w-4" />;
      default:
        return <Circle className="text-white h-4 w-4" />;
    }
  };

  const getVoteColor = (voteType: string) => {
    switch (voteType) {
      case "approve":
        return "bg-approval-500";
      case "reject":
        return "bg-rejection-500";
      case "abstain":
        return "bg-yellow-500";
      default:
        return "bg-slate-500";
    }
  };

  const getVoteLabel = (voteType: string) => {
    switch (voteType) {
      case "approve":
        return "Favorevole";
      case "reject":
        return "Contrario";
      case "abstain":
        return "Astensione";
      default:
        return "Sconosciuto";
    }
  };

  return (
    <section className="mt-10">
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">La Tua Cronologia</h3>

          <div className="space-y-4">
            {userStats?.votingHistory && userStats.votingHistory.length > 0 ? (
              userStats.votingHistory.slice(0, 5).map((vote, index) => (
                <div key={index} className="flex items-center space-x-4 p-4 bg-slate-50 rounded-lg">
                  <div className="flex-shrink-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${getVoteColor(vote.voteType)}`}>
                      {getVoteIcon(vote.voteType)}
                    </div>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-slate-900">{vote.title}</h4>
                    <p className="text-sm text-slate-600">
                      {vote.kind === "proposal" ? "Proposta" : vote.kind} • Votato: {getVoteLabel(vote.voteType)} • {new Date(vote.createdAt).toLocaleDateString("it-IT")}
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
    </section>
  );
}
