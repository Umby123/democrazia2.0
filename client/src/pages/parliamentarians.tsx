import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import NavigationHeader from "@/components/navigation-header";
import MobileNavigation from "@/components/mobile-navigation";
import PaginationControls from "@/components/pagination-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowLeft, ExternalLink, Search, Users } from "lucide-react";

type Parliamentarian = {
  id: number;
  source: "CAMERA" | "SENATO";
  chamber: "camera" | "senato";
  externalId: string;
  legislature: number;
  fullName: string;
  firstName?: string | null;
  lastName?: string | null;
  politicalGroup?: string | null;
  constituency?: string | null;
  role?: string | null;
  photoUrl?: string | null;
  officialUrl?: string | null;
  isActive: boolean;
};

type PaginatedResponse<T> = {
  items: T[];
  total: number;
  limit?: number;
  offset?: number;
};

const PAGE_SIZE = 24;

const CHAMBERS = [
  { id: "camera" as const, label: "Camera dei Deputati" },
  { id: "senato" as const, label: "Senato della Repubblica" },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function ParliamentariansPage() {
  const [chamber, setChamber] = useState<"camera" | "senato">("camera");
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const handle = setTimeout(() => setSearch(searchDraft.trim()), 300);
    return () => clearTimeout(handle);
  }, [searchDraft]);

  useEffect(() => {
    setPage(1);
  }, [chamber, search]);

  const offset = useMemo(() => (page - 1) * PAGE_SIZE, [page]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("chamber", chamber);
    params.set("limit", PAGE_SIZE.toString());
    params.set("offset", offset.toString());
    if (search) params.set("search", search);
    return `/api/parliamentarians?${params.toString()}`;
  }, [chamber, offset, search]);

  const { data, isLoading } = useQuery<PaginatedResponse<Parliamentarian>>({
    queryKey: [queryString],
  });

  const totalPages = data?.total ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  return (
    <div className="min-h-full bg-slate-50">
      <NavigationHeader />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 lg:pb-8">
        <div className="mb-6">
          <Link href="/" className="inline-flex">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Torna alla Home
            </Button>
          </Link>
          <div className="mt-2 flex items-center gap-2">
            <Users className="h-6 w-6 text-institutional-600" />
            <h1 className="text-3xl font-bold text-slate-900">Parlamentari</h1>
          </div>
          <p className="text-sm text-slate-600 max-w-3xl mt-1">
            Deputati e senatori della XIX legislatura, con gruppo parlamentare e collegamento
            alla scheda ufficiale. I dati provengono dai portali open data di Camera e Senato.
          </p>
        </div>

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div className="flex flex-wrap gap-2">
            {CHAMBERS.map((item) => (
              <Button
                key={item.id}
                variant={chamber === item.id ? "default" : "outline"}
                size="sm"
                onClick={() => setChamber(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Cerca per nome o gruppo"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between mb-3 text-sm text-slate-600">
          <span>
            {data?.total ?? 0} {chamber === "camera" ? "deputati" : "senatori"} in carica
          </span>
          {isLoading ? <span>Caricamento...</span> : null}
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="p-6 text-sm text-slate-500">
              Caricamento parlamentari in corso...
            </CardContent>
          </Card>
        ) : (data?.items?.length ?? 0) === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-slate-500">
              Nessun parlamentare trovato. La sincronizzazione dai portali Camera e Senato
              popolera' questa sezione.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {data?.items.map((member) => (
              <Card key={member.id} className="border-slate-200">
                <CardContent className="p-4 flex gap-4">
                  {member.photoUrl && member.photoUrl.startsWith("http") ? (
                    <img
                      src={member.photoUrl}
                      alt={member.fullName}
                      className="h-16 w-16 rounded-full object-cover bg-slate-100"
                      loading="lazy"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-full bg-institutional-100 text-institutional-700 flex items-center justify-center font-semibold">
                      {initials(member.fullName)}
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold text-slate-900">{member.fullName}</p>
                    <p className="text-xs text-slate-600">
                      {member.politicalGroup || "Gruppo non disponibile"}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {member.chamber}
                      </Badge>
                      {member.role ? (
                        <span className="text-xs text-slate-500">{member.role}</span>
                      ) : null}
                    </div>
                    {member.officialUrl?.startsWith("http") ? (
                      <a
                        href={member.officialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-institutional-600 hover:text-institutional-700"
                      >
                        Scheda ufficiale
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                    <div>
                      <Link
                        href={`/parlamentari/${member.id}`}
                        className="inline-flex text-xs font-medium text-institutional-600 hover:text-institutional-700"
                      >
                        Apri scheda, atti e commenti
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <PaginationControls
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </main>

      <MobileNavigation />
    </div>
  );
}
