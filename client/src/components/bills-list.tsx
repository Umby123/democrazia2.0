import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { FileText } from "lucide-react";

type Bill = {
  id: number;
  source: string;
  billType: string;
  billCode: string | null;
  title: string;
  presentedAt: string | null;
  currentStatus: string | null;
  lastActionAt: string | null;
  officialUrl: string | null;
  documentUrl: string | null;
};

interface BillsListProps {
  title: string;
  bills: Bill[];
  total?: number;
  isLoading?: boolean;
  emptyMessage?: string;
}

function formatDate(value?: string | null) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function BillsList({
  title,
  bills,
  total = 0,
  isLoading = false,
  emptyMessage = "Nessun provvedimento disponibile.",
}: BillsListProps) {
  if (isLoading) {
    return (
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">{title}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-500">Caricamento dati in corso...</CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg text-slate-900">{title}</CardTitle>
        <Badge variant="secondary" className="text-xs">
          {total} in corso
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        {bills.length === 0 ? (
          <div className="text-sm text-slate-500">{emptyMessage}</div>
        ) : (
          bills.map((bill) => (
            <div key={bill.id} className="rounded-lg border border-slate-200 p-4">
              <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {bill.billCode ? <span>{bill.billCode}</span> : null}
                    {bill.billCode ? <span>•</span> : null}
                    <span>{bill.source}</span>
                    {bill.currentStatus ? (
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {bill.currentStatus}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{bill.title}</p>
                  <div className="text-xs text-slate-500">
                    Presentato: {formatDate(bill.presentedAt)} · Ultimo aggiornamento: {formatDate(bill.lastActionAt)}
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 text-xs">
                  <Link
                    href={`/bill/${bill.id}`}
                    className="text-institutional-600 hover:text-institutional-700"
                  >
                    Apri
                  </Link>
                  {bill.documentUrl && bill.documentUrl.startsWith("http") ? (
                    <a
                      href={bill.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-institutional-600 hover:text-institutional-700"
                    >
                      <FileText className="h-4 w-4" />
                      Testo
                    </a>
                  ) : null}
                  {bill.officialUrl ? (
                    <a
                      href={bill.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-slate-600 hover:text-slate-800"
                    >
                      Fonte ufficiale
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
