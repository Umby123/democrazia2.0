import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, TrendingUp } from "lucide-react";

type CitizenWantItem = {
  bill: {
    id: number;
    title: string;
    billCode?: string | null;
    source?: string | null;
    billType?: string | null;
  };
  totalVotes: number;
  approveVotes: number;
  approvePercentage: number;
};

type CitizenWantResponse = {
  items: CitizenWantItem[];
};

export default function CitizensWantCard() {
  const { data, isLoading } = useQuery<CitizenWantResponse>({
    queryKey: ["/api/citizens/want?limit=5"],
  });

  const items = data?.items ?? [];

  return (
    <Card className="border-slate-200 mb-8">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
            <TrendingUp className="h-5 w-5 text-approval-500" />
            I cittadini vogliono
          </CardTitle>
          <p className="text-sm text-slate-600 mt-1">
            Le leggi che raccolgono piu' consenso tra chi ha completato il percorso informativo.
          </p>
        </div>
        <Badge variant="secondary" className="text-xs">
          {items.length} al top
        </Badge>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-slate-500">Caricamento classifica in corso...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nessun voto registrato: la classifica apparira' dopo i primi voti informati.
          </p>
        ) : (
          <ol className="space-y-4">
            {items.map((item, index) => (
              <li key={item.bill.id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">#{index + 1}</span>
                      {item.bill.billCode ? <span>{item.bill.billCode}</span> : null}
                      {item.bill.billCode ? <span>•</span> : null}
                      <span>{item.bill.source}</span>
                      {item.bill.billType ? (
                        <Badge variant="outline" className="text-[10px] uppercase">
                          {item.bill.billType}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{item.bill.title}</p>
                    <p className="text-xs text-slate-500">
                      {item.approveVotes} favorevoli su {item.totalVotes} voti informati
                    </p>
                  </div>
                  <div className="flex min-w-[140px] flex-col items-end gap-2">
                    <span className="text-xl font-bold text-approval-500">
                      {item.approvePercentage.toFixed(1)}%
                    </span>
                    <div className="h-2 w-full rounded-full bg-slate-100">
                      <div
                        className="h-2 rounded-full bg-approval-500"
                        style={{ width: `${Math.min(Math.max(item.approvePercentage, 0), 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex justify-end">
                  <Link
                    href={`/bill/${item.bill.id}`}
                    className="inline-flex items-center gap-1 text-xs text-institutional-600 hover:text-institutional-700"
                  >
                    Apri il provvedimento
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
