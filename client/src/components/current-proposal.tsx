import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, User, Clock } from "lucide-react";
import { Link } from "wouter";
import EducationalProgress from "./educational-progress";
import AIChatInterface from "./ai-chat-interface";
import VotingSection from "./voting-section";
import LiveStatistics from "./live-statistics";
import type { Proposal, UserProgress } from "@shared/schema";

interface CurrentProposalProps {
  proposal: Proposal;
  progress?: UserProgress | null;
  voteStats?: {
    total: number;
    approve: number;
    reject: number;
    abstain: number;
    approvePercentage: number;
    rejectPercentage: number;
    abstainPercentage: number;
  };
  regionalStats?: Array<{
    region: string;
    approvePercentage: number;
  }>;
  isVoteStatsLoading: boolean;
  isRegionalStatsLoading: boolean;
}

export default function CurrentProposal({ 
  proposal, 
  progress, 
  voteStats, 
  regionalStats,
  isVoteStatsLoading,
  isRegionalStatsLoading 
}: CurrentProposalProps) {
  const consensusPercentage = voteStats?.approvePercentage || 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
      {/* Main Proposal Content */}
      <div className="lg:col-span-2">
        <Card className="overflow-hidden">
          <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-institutional-50 to-blue-50">
            <Link href="/" className="inline-flex">
              <Button variant="ghost" size="sm" className="mb-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Torna alla Home
              </Button>
            </Link>
            <div className="flex items-start justify-between">
              <div>
                <Badge variant="secondary" className="bg-institutional-100 text-institutional-700 mb-3">
                  {proposal.billNumber}
                </Badge>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">
                  {proposal.title}
                </h2>
                <p className="text-slate-600 mb-4">
                  {proposal.description}
                </p>
                <div className="flex items-center space-x-4 text-sm text-slate-500">
                  <span className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    {new Date(proposal.submissionDate!).toLocaleDateString('it-IT')}
                  </span>
                  <span className="flex items-center">
                    <User className="h-4 w-4 mr-1" />
                    {proposal.author}
                  </span>
                  <span className="flex items-center">
                    <Clock className="h-4 w-4 mr-1" />
                    Scadenza: {new Date(proposal.deadline).toLocaleDateString('it-IT')}
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-sm text-slate-500 mb-1">Consenso Popolare</span>
                <div className="text-2xl font-bold text-approval-500">
                  {consensusPercentage.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          <EducationalProgress 
            proposal={proposal} 
            progress={progress}
          />

          <AIChatInterface 
            proposalId={proposal.id}
          />
        </Card>
      </div>

      {/* Sidebar */}
      <div className="space-y-6">
        <VotingSection 
          proposalId={proposal.id}
          progress={progress}
        />

        <LiveStatistics 
          voteStats={voteStats}
          regionalStats={regionalStats}
          isVoteStatsLoading={isVoteStatsLoading}
          isRegionalStatsLoading={isRegionalStatsLoading}
        />
      </div>
    </div>
  );
}
