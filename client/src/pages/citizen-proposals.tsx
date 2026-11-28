import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import NavigationHeader from "@/components/navigation-header";
import MobileNavigation from "@/components/mobile-navigation";
import PaginationControls from "@/components/pagination-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  CITIZEN_PROPOSAL_CATEGORIES,
  validateCitizenProposalInput,
  type CitizenProposalCategory,
} from "@shared/citizen-proposals";
import { ArrowLeft, CheckCircle2, Megaphone, ThumbsDown, ThumbsUp, Users, XCircle } from "lucide-react";
import { Link } from "wouter";

type Proposal = {
  id: number;
  authorId: string;
  title: string;
  summary: string;
  body: string;
  category: string;
  status: string;
  createdAt: string | null;
};

type CitizenProposalView = {
  proposal: Proposal;
  totalVotes: number;
  approveVotes: number;
  rejectVotes: number;
  abstainVotes: number;
  approvePercentage: number;
  rejectPercentage: number;
  abstainPercentage: number;
  isPopular: boolean;
  threshold: number;
  authorDisplayName: string;
  myVote: "approve" | "reject" | "abstain" | null;
};

type ListResponse = {
  items: CitizenProposalView[];
  total: number;
  threshold: number;
  disclaimer: string;
};

const PAGE_SIZE = 10;

function invalidateCitizenProposalLists(queryClient: QueryClient) {
  // La lista usa come chiave l'URL completo con sort/limit/offset
  // (es. "/api/citizen-proposals?sort=popular&limit=10&offset=0"), mentre
  // staleTime e' Infinity: invalidare solo la chiave base
  // "/api/citizen-proposals" non abbatterebbe mai la cache.
  // Si usa un predicato prefisso cosi' creazione e voto invalidano davvero
  // tutte le varianti di lista/paginazione/ordinamento.
  return queryClient.invalidateQueries({
    predicate: (query) => {
      const key = query.queryKey;
      return (
        Array.isArray(key) &&
        typeof key[0] === "string" &&
        (key[0] === "/api/citizen-proposals" ||
          key[0].startsWith("/api/citizen-proposals?") ||
          key[0].startsWith("/api/citizen-proposals/"))
      );
    },
  });
}
const WIZARD_STEPS = ["Titolo e categoria", "Sintesi", "Testo e invio"] as const;

function formatDate(value?: string | null) {
  if (!value) return "data non disponibile";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "data non disponibile" : date.toLocaleDateString("it-IT");
}

export default function CitizenProposalsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [sort, setSort] = useState<"popular" | "recent">("popular");
  const [page, setPage] = useState(1);
  const offset = useMemo(() => (page - 1) * PAGE_SIZE, [page]);

  const queryString = useMemo(
    () => `/api/citizen-proposals?sort=${sort}&limit=${PAGE_SIZE}&offset=${offset}`,
    [sort, offset],
  );

  const listQuery = useQuery<ListResponse>({ queryKey: [queryString] });
  const totalPages = listQuery.data?.total
    ? Math.max(1, Math.ceil(listQuery.data.total / PAGE_SIZE))
    : 1;
  const threshold = listQuery.data?.threshold ?? 100;

  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [form, setForm] = useState({
    title: "",
    summary: "",
    category: "altro" as CitizenProposalCategory,
    body: "",
  });

  const resetWizard = () => {
    setWizardOpen(false);
    setStep(0);
    setErrors([]);
    setForm({ title: "", summary: "", category: "altro", body: "" });
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/citizen-proposals", form);
      return response.json();
    },
    onSuccess: async () => {
      toast({
        title: "Proposta pubblicata",
        description: "La proposta cittadina e' ora visibile e votabile.",
      });
      resetWizard();
      setPage(1);
      await invalidateCitizenProposalLists(queryClient);
    },
    onError: (error) => {
      setErrors([error instanceof Error ? error.message : "Invio non riuscito."]);
    },
  });

  const voteMutation = useMutation({
    mutationFn: async ({
      item,
      voteType,
    }: {
      item: CitizenProposalView;
      voteType: "approve" | "reject" | "abstain";
    }) => {
      const method = item.myVote === voteType ? "DELETE" : "POST";
      const response = await apiRequest(
        method,
        `/api/citizen-proposals/${item.proposal.id}/votes`,
        method === "POST" ? { voteType } : undefined,
      );
      return response.json();
    },
    onSuccess: () => invalidateCitizenProposalLists(queryClient),
    onError: () =>
      toast({
        title: "Errore",
        description: "Impossibile registrare il voto.",
        variant: "destructive",
      }),
  });

  const stepValid = (() => {
    if (step === 0) {
      const title = form.title.trim();
      return title.length >= 8 && title.length <= 160 && CITIZEN_PROPOSAL_CATEGORIES.includes(form.category);
    }
    if (step === 1) {
      const summary = form.summary.trim();
      return summary.length >= 20 && summary.length <= 500;
    }
    const body = form.body.trim();
    return body.length >= 50 && body.length <= 5000;
  })();

  const submitWizard = () => {
    const validation = validateCitizenProposalInput(form);
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }
    setErrors([]);
    createMutation.mutate();
  };

  return (
    <div className="min-h-full bg-slate-50">
      <NavigationHeader />

      <main className="mx-auto max-w-5xl px-4 py-8 pb-20 sm:px-6 lg:px-8 lg:pb-8">
        <Link href="/" className="inline-flex">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Torna alla Home
          </Button>
        </Link>

        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Megaphone className="h-6 w-6 text-institutional-600" />
              <h1 className="text-3xl font-bold text-slate-900">Proposte cittadine</h1>
            </div>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Proposte di cittadini, distinte da DL e DDL. Non sono leggi ne' iniziative
              parlamentari ufficiali. Diventano &quot;popolari&quot; dopo {threshold} approvazioni:
              la soglia e' configurabile lato server con
              {" "}<code className="rounded bg-slate-200 px-1">CITIZEN_PROPOSAL_POPULAR_THRESHOLD</code>.
            </p>
          </div>
          <Button onClick={() => setWizardOpen((open) => !open)}>
            {wizardOpen ? "Chiudi wizard" : "Nuova proposta"}
          </Button>
        </div>

        {wizardOpen ? (
          <Card className="mt-6 border-institutional-200">
            <CardHeader>
              <CardTitle className="text-lg">
                Nuova proposta cittadina - passo {step + 1} di {WIZARD_STEPS.length}
              </CardTitle>
              <p className="text-sm text-slate-600">{WIZARD_STEPS[step]}</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {WIZARD_STEPS.map((label, index) => (
                  <Badge
                    key={label}
                    variant={index === step ? "default" : "outline"}
                    className="text-[11px]"
                  >
                    {index + 1}. {label}
                  </Badge>
                ))}
              </div>

              {step === 0 ? (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <Label htmlFor="proposal-title">Titolo</Label>
                    <Input
                      id="proposal-title"
                      value={form.title}
                      maxLength={160}
                      onChange={(event) => setForm({ ...form, title: event.target.value })}
                      placeholder="Un titolo chiaro, tra 8 e 160 caratteri"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="proposal-category">Categoria</Label>
                    <select
                      id="proposal-category"
                      className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                      value={form.category}
                      onChange={(event) =>
                        setForm({ ...form, category: event.target.value as CitizenProposalCategory })
                      }
                    >
                      {CITIZEN_PROPOSAL_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : null}

              {step === 1 ? (
                <div className="space-y-1">
                  <Label htmlFor="proposal-summary">Sintesi</Label>
                  <Textarea
                    id="proposal-summary"
                    value={form.summary}
                    maxLength={500}
                    rows={4}
                    onChange={(event) => setForm({ ...form, summary: event.target.value })}
                    placeholder="Spiega la proposta in 20-500 caratteri"
                  />
                  <span className="text-xs text-slate-500">{form.summary.trim().length}/500</span>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="space-y-2">
                  <Label htmlFor="proposal-body">Testo della proposta</Label>
                  <Textarea
                    id="proposal-body"
                    value={form.body}
                    maxLength={5000}
                    rows={8}
                    onChange={(event) => setForm({ ...form, body: event.target.value })}
                    placeholder="Descrivi la proposta in 50-5000 caratteri"
                  />
                  <span className="text-xs text-slate-500">{form.body.trim().length}/5000</span>
                  <p className="text-xs text-slate-500">
                    La proposta sara' pubblicata come proposta cittadina, non come legge.
                  </p>
                </div>
              ) : null}

              {errors.length > 0 ? (
                <ul className="list-disc space-y-1 pl-5 text-sm text-rejection-600">
                  {errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep((value) => Math.max(0, value - 1))}
                  disabled={step === 0}
                >
                  Indietro
                </Button>
                {step < WIZARD_STEPS.length - 1 ? (
                  <Button
                    type="button"
                    onClick={() => setStep((value) => Math.min(WIZARD_STEPS.length - 1, value + 1))}
                    disabled={!stepValid}
                  >
                    Avanti
                  </Button>
                ) : (
                  <Button type="button" onClick={submitWizard} disabled={createMutation.isPending || !stepValid}>
                    {createMutation.isPending ? "Invio..." : "Pubblica proposta"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={sort === "popular" ? "default" : "outline"}
              onClick={() => {
                setSort("popular");
                setPage(1);
              }}
            >
              Piu' popolari
            </Button>
            <Button
              size="sm"
              variant={sort === "recent" ? "default" : "outline"}
              onClick={() => {
                setSort("recent");
                setPage(1);
              }}
            >
              Piu' recenti
            </Button>
          </div>
          <Badge variant="secondary">{listQuery.data?.total ?? 0} proposte</Badge>
        </div>

        {listQuery.isLoading ? (
          <Card className="mt-4">
            <CardContent className="p-6 text-sm text-slate-500">Caricamento proposte...</CardContent>
          </Card>
        ) : (listQuery.data?.items.length ?? 0) === 0 ? (
          <Card className="mt-4">
            <CardContent className="p-6 text-sm text-slate-600">
              Nessuna proposta cittadina pubblicata. Apri il wizard per creare la prima.
            </CardContent>
          </Card>
        ) : (
          <div className="mt-4 space-y-4">
            {listQuery.data?.items.map((item) => (
              <ProposalCard
                key={item.proposal.id}
                item={item}
                currentUserId={user?.id}
                pending={voteMutation.isPending}
                onVote={(voteType) => voteMutation.mutate({ item, voteType })}
              />
            ))}
          </div>
        )}

        <PaginationControls currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </main>

      <MobileNavigation />
    </div>
  );
}

function ProposalCard({
  item,
  currentUserId,
  pending,
  onVote,
}: {
  item: CitizenProposalView;
  currentUserId?: string;
  pending: boolean;
  onVote: (voteType: "approve" | "reject" | "abstain") => void;
}) {
  const isOwn = item.proposal.authorId === currentUserId;

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="text-[10px] uppercase">
            {item.proposal.category}
          </Badge>
          {item.isPopular ? (
            <Badge className="bg-approval-600 text-[10px]">
              <CheckCircle2 className="mr-1 h-3 w-3" />
              Popolare ({item.approveVotes}/{item.threshold})
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-[10px]">
              {item.approveVotes}/{item.threshold} approvazioni
            </Badge>
          )}
        </div>
        <div id={`proposta-${item.proposal.id}`}>
          <h2 className="text-lg font-semibold text-slate-900">{item.proposal.title}</h2>
          <p className="mt-1 text-sm text-slate-600">{item.proposal.summary}</p>
        </div>
        <details className="rounded-md border border-slate-200 bg-slate-50 p-3">
          <summary className="cursor-pointer text-sm font-medium text-institutional-700">
            Testo integrale su cui si vota (clicca per espandere)
          </summary>
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-800">{item.proposal.body}</p>
          <a
            href={`#proposta-${item.proposal.id}`}
            className="mt-2 inline-block text-xs text-institutional-600 underline"
          >
            Link diretto a questa proposta (#proposta-{item.proposal.id})
          </a>
        </details>
        <p className="text-xs text-slate-500">
          {item.authorDisplayName} · {formatDate(item.proposal.createdAt)} · {item.totalVotes} voti
        </p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <ThumbsUp className="h-3 w-3" /> {item.approveVotes} ({item.approvePercentage}%)
          </span>
          <span className="inline-flex items-center gap-1">
            <ThumbsDown className="h-3 w-3" /> {item.rejectVotes} ({item.rejectPercentage}%)
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3 w-3" /> astenuti {item.abstainVotes} ({item.abstainPercentage}%)
          </span>
        </div>
        {isOwn ? (
          <p className="text-xs text-slate-500">Non puoi votare una tua proposta.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={item.myVote === "approve" ? "default" : "outline"}
              disabled={pending}
              onClick={() => onVote("approve")}
            >
              <ThumbsUp className="mr-1 h-4 w-4" /> Approva
            </Button>
            <Button
              size="sm"
              variant={item.myVote === "reject" ? "default" : "outline"}
              disabled={pending}
              onClick={() => onVote("reject")}
            >
              <XCircle className="mr-1 h-4 w-4" /> Respingi
            </Button>
            <Button
              size="sm"
              variant={item.myVote === "abstain" ? "default" : "outline"}
              disabled={pending}
              onClick={() => onVote("abstain")}
            >
              Astieniti
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
