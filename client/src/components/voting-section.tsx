import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, X, Minus, Lock } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { UserProgress } from "@shared/schema";

interface VotingSectionProps {
  proposalId: number;
  progress?: (UserProgress & { hasVoted?: boolean | null }) | null;
}

export default function VotingSection({ proposalId, progress }: VotingSectionProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const canVote = progress?.canVote || false;
  const hasVoted = progress?.hasVoted || false;

  const voteMutation = useMutation({
    mutationFn: async (voteType: 'approve' | 'reject' | 'abstain') => {
      await apiRequest("POST", "/api/votes", {
        proposalId,
        voteType,
        region: "Lazio", // This would come from user profile or geolocation
      });
    },
    onSuccess: () => {
      toast({
        title: "Voto registrato",
        description: "Il tuo voto è stato registrato con successo",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/votes/statistics", proposalId] });
      queryClient.invalidateQueries({ queryKey: ["/api/votes/regional", proposalId] });
    },
    onError: (error) => {
      const message = error.message.includes("Already voted") 
        ? "Hai già votato per questa proposta"
        : error.message.includes("Complete educational pathway")
        ? "Completa il percorso formativo prima di votare"
        : "Errore durante la registrazione del voto";
      
      toast({
        title: "Errore",
        description: message,
        variant: "destructive",
      });
    },
  });

  const handleVote = (voteType: 'approve' | 'reject' | 'abstain') => {
    if (!canVote) return;
    voteMutation.mutate(voteType);
  };

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Esprimi il tuo voto</h3>
        
        {/* Vote Buttons */}
        <div className="space-y-3 mb-6">
          <Button
            variant="outline"
            className={`w-full p-4 h-auto text-left justify-start ${
              !canVote ? 'opacity-50 cursor-not-allowed' : 'hover:border-approval-300 hover:bg-approval-50'
            }`}
            disabled={!canVote || hasVoted || voteMutation.isPending}
            onClick={() => handleVote('approve')}
          >
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 bg-approval-500 rounded-full flex items-center justify-center">
                <Check className="text-white h-4 w-4" />
              </div>
              <div>
                <div className="font-medium text-slate-900">Favorevole</div>
                <div className="text-sm text-slate-600">Approvo questa proposta</div>
              </div>
            </div>
          </Button>

          <Button
            variant="outline"
            className={`w-full p-4 h-auto text-left justify-start ${
              !canVote ? 'opacity-50 cursor-not-allowed' : 'hover:border-rejection-300 hover:bg-rejection-50'
            }`}
            disabled={!canVote || hasVoted || voteMutation.isPending}
            onClick={() => handleVote('reject')}
          >
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 bg-rejection-500 rounded-full flex items-center justify-center">
                <X className="text-white h-4 w-4" />
              </div>
              <div>
                <div className="font-medium text-slate-900">Contrario</div>
                <div className="text-sm text-slate-600">Non approvo questa proposta</div>
              </div>
            </div>
          </Button>

          <Button
            variant="outline"
            className={`w-full p-4 h-auto text-left justify-start ${
              !canVote ? 'opacity-50 cursor-not-allowed' : 'hover:border-yellow-300 hover:bg-yellow-50'
            }`}
            disabled={!canVote || hasVoted || voteMutation.isPending}
            onClick={() => handleVote('abstain')}
          >
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center">
                <Minus className="text-white h-4 w-4" />
              </div>
              <div>
                <div className="font-medium text-slate-900">Astensione</div>
                <div className="text-sm text-slate-600">Non esprimo preferenza</div>
              </div>
            </div>
          </Button>
        </div>

        {hasVoted ? (
          <div className="bg-slate-100 border border-slate-200 rounded-lg p-3">
            <p className="text-sm text-slate-700">Hai gia' votato per questa proposta.</p>
          </div>
        ) : !canVote ? (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <Lock className="text-yellow-600 h-4 w-4" />
              <p className="text-sm text-yellow-800">
                Completa il percorso informativo per sbloccare il voto
              </p>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
