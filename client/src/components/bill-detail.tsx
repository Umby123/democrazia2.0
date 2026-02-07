import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, Clock, FileText, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import BillLearningFlow from "@/components/bill-learning-flow";
import BillVotingSection from "@/components/bill-voting-section";
import LiveStatistics from "@/components/live-statistics";

type Bill = {
  id: number;
  billType: string;
  billCode?: string | null;
  title: string;
  presentedAt?: string | null;
  currentStatus?: string | null;
  lastActionAt?: string | null;
  source?: string | null;
  officialUrl?: string | null;
  documentUrl?: string | null;
};

type BillProgress = {
  hasCompletedChat?: boolean | null;
  hasPassedQuiz?: boolean | null;
  canVote?: boolean | null;
};

interface BillDetailProps {
  bill: Bill;
  progress?: BillProgress | null;
  voteStats?: {
    total: number;
    approve: number;
    reject: number;
    abstain: number;
    approvePercentage: number;
    rejectPercentage: number;
    abstainPercentage: number;
  };
  isVoteStatsLoading: boolean;
}

function formatDate(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

export default function BillDetail({ bill, progress, voteStats, isVoteStatsLoading }: BillDetailProps) {
  const consensusPercentage = voteStats?.approvePercentage || 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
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
                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="secondary" className="bg-institutional-100 text-institutional-700">
                    {bill.billType}
                  </Badge>
                  {bill.billCode ? (
                    <Badge variant="outline" className="text-xs">
                      {bill.billCode}
                    </Badge>
                  ) : null}
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">{bill.title}</h2>
                <p className="text-sm text-slate-600 mb-4">{bill.currentStatus || "Stato in aggiornamento"}</p>
                <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                  <span className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    {formatDate(bill.presentedAt)}
                  </span>
                  <span className="flex items-center">
                    <Clock className="h-4 w-4 mr-1" />
                    Ultimo aggiornamento: {formatDate(bill.lastActionAt)}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  {bill.documentUrl && bill.documentUrl.startsWith("http") ? (
                    <a
                      href={bill.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-institutional-600 hover:text-institutional-700"
                    >
                      <FileText className="h-4 w-4" />
                      Testo ufficiale
                    </a>
                  ) : null}
                  {bill.officialUrl ? (
                    <a
                      href={bill.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-800"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Fonte
                    </a>
                  ) : null}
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

          <BillLearningFlow billId={bill.id} progress={progress} />
        </Card>
      </div>

      <div className="space-y-6">
        <BillVotingSection billId={bill.id} progress={progress} billType={bill.billType} />
        <LiveStatistics
          voteStats={voteStats}
          regionalStats={[]}
          isVoteStatsLoading={isVoteStatsLoading}
          isRegionalStatsLoading={false}
        />
      </div>
    </div>
  );
}
