import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

interface LiveStatisticsProps {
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

export default function LiveStatistics({ 
  voteStats, 
  regionalStats, 
  isVoteStatsLoading, 
  isRegionalStatsLoading 
}: LiveStatisticsProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Statistiche in Tempo Reale</h3>
        
        {/* Vote Distribution */}
        <div className="space-y-4">
          {isVoteStatsLoading ? (
            <>
              {[...Array(3)].map((_, i) => (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-1">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-4 w-12" />
                  </div>
                  <Skeleton className="w-full h-2 rounded-full" />
                </div>
              ))}
            </>
          ) : (
            <>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-approval-600 font-medium">Favorevoli</span>
                  <span className="font-medium">{voteStats?.approvePercentage.toFixed(1) || 0}%</span>
                </div>
                <Progress value={voteStats?.approvePercentage || 0} className="h-2 bg-slate-200">
                  <div 
                    className="h-full bg-approval-500 rounded-full transition-all duration-300"
                    style={{ width: `${voteStats?.approvePercentage || 0}%` }}
                  />
                </Progress>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-rejection-600 font-medium">Contrari</span>
                  <span className="font-medium">{voteStats?.rejectPercentage.toFixed(1) || 0}%</span>
                </div>
                <Progress value={voteStats?.rejectPercentage || 0} className="h-2 bg-slate-200">
                  <div 
                    className="h-full bg-rejection-500 rounded-full transition-all duration-300"
                    style={{ width: `${voteStats?.rejectPercentage || 0}%` }}
                  />
                </Progress>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-yellow-600 font-medium">Astenuti</span>
                  <span className="font-medium">{voteStats?.abstainPercentage.toFixed(1) || 0}%</span>
                </div>
                <Progress value={voteStats?.abstainPercentage || 0} className="h-2 bg-slate-200">
                  <div 
                    className="h-full bg-yellow-500 rounded-full transition-all duration-300"
                    style={{ width: `${voteStats?.abstainPercentage || 0}%` }}
                  />
                </Progress>
              </div>
            </>
          )}
        </div>

        {/* Regional Breakdown */}
        <div className="mt-6 pt-6 border-t border-slate-200">
          <h4 className="text-sm font-semibold text-slate-900 mb-3">Consenso Regionale</h4>
          <div className="space-y-2 text-sm">
            {isRegionalStatsLoading ? (
              <>
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex justify-between">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-4 w-12" />
                  </div>
                ))}
              </>
            ) : regionalStats && regionalStats.length > 0 ? (
              regionalStats.slice(0, 4).map((stat) => (
                <div key={stat.region} className="flex justify-between">
                  <span className="text-slate-600">{stat.region}</span>
                  <span className={`font-medium ${
                    stat.approvePercentage >= 50 ? 'text-approval-600' : 'text-rejection-600'
                  }`}>
                    {stat.approvePercentage.toFixed(0)}%
                  </span>
                </div>
              ))
            ) : (
              <p className="text-slate-500 text-sm">Nessun dato regionale disponibile</p>
            )}
          </div>
          {regionalStats && regionalStats.length > 4 && (
            <Button variant="link" className="text-institutional-600 hover:text-institutional-700 text-sm font-medium mt-2 p-0">
              Vedi tutte le regioni →
            </Button>
          )}
        </div>

        {voteStats && voteStats.total > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-200">
            <p className="text-xs text-slate-500">
              Totale voti: {voteStats.total.toLocaleString()}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
