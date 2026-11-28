import { useState } from "react";
import { Link, useParams } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import NavigationHeader from "@/components/navigation-header";
import MobileNavigation from "@/components/mobile-navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { buildCommentThreads } from "@shared/comment-thread";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  ExternalLink,
  Info,
  Landmark,
  MessageSquare,
  Scale,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "lucide-react";

type Parliamentarian = {
  id: number;
  source: "CAMERA" | "SENATO";
  chamber: "camera" | "senato";
  fullName: string;
  politicalGroup?: string | null;
  role?: string | null;
  photoUrl?: string | null;
  officialUrl?: string | null;
  biography?: string | null;
  biographySource?: string | null;
  biographyLicense?: string | null;
  biographyUpdatedAt?: string | null;
  birthDate?: string | null;
  birthPlace?: string | null;
  residence?: string | null;
};

type Act = {
  id: number;
  action: "proposta" | "firma";
  title: string;
  actCode?: string | null;
  presentedAt?: string | null;
  officialUrl?: string | null;
  license?: string | null;
};

type ActsResponse = {
  items: Act[];
  unavailable: boolean;
  source: "CAMERA" | "SENATO";
  license: string;
  updatedAt?: string | null;
};

type Comment = {
  id: number;
  parliamentarianId: number;
  userId: string;
  parentCommentId: number | null;
  body: string;
  createdAt: string | null;
  authorDisplayName: string;
  approveVotes: number;
  disapproveVotes: number;
  myVote: "approve" | "disapprove" | null;
};

type CommentsResponse = { items: Comment[] };

function formatDate(value?: string | null) {
  if (!value) return "data non disponibile";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "data non disponibile" : date.toLocaleDateString("it-IT");
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function CommentCard({
  comment,
  currentUserId,
  isReply = false,
  isBusy,
  onReact,
  onReply,
  onDelete,
}: {
  comment: Comment;
  currentUserId?: string;
  isReply?: boolean;
  isBusy?: boolean;
  onReact: (comment: Comment, value: "approve" | "disapprove") => void;
  onReply: (comment: Comment, body: string) => Promise<void>;
  onDelete: (comment: Comment) => void;
}) {
  const [replying, setReplying] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submitReply = async () => {
    const body = replyBody.trim();
    if (body.length < 2) return;
    setSubmitting(true);
    try {
      await onReply(comment, body);
      setReplyBody("");
      setReplying(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={isReply ? "ml-6 border-l border-slate-200 pl-4" : ""}>
      <div className="py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-700">{comment.authorDisplayName}</span>
          <span>·</span>
          <span>{formatDate(comment.createdAt)}</span>
          {comment.myVote ? (
            <Badge variant="secondary" className="text-[10px]">
              {comment.myVote === "approve" ? "Approvato da te" : "Disapprovato da te"}
            </Badge>
          ) : null}
        </div>
        <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{comment.body}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={comment.myVote === "approve" ? "default" : "outline"}
            disabled={isBusy}
            onClick={() => onReact(comment, "approve")}
          >
            <ThumbsUp className="mr-1 h-4 w-4" />
            {comment.approveVotes}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={comment.myVote === "disapprove" ? "default" : "outline"}
            disabled={isBusy}
            onClick={() => onReact(comment, "disapprove")}
          >
            <ThumbsDown className="mr-1 h-4 w-4" />
            {comment.disapproveVotes}
          </Button>
          {!isReply ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setReplying((value) => !value)}
            >
              <MessageSquare className="mr-1 h-4 w-4" />
              Rispondi
            </Button>
          ) : null}
          {currentUserId === comment.userId ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-rejection-600"
              disabled={isBusy}
              onClick={() => onDelete(comment)}
            >
              <Trash2 className="mr-1 h-4 w-4" />
              Elimina
            </Button>
          ) : null}
        </div>
        {replying ? (
          <div className="mt-3 space-y-2">
            <Textarea
              value={replyBody}
              onChange={(event) => setReplyBody(event.target.value)}
              placeholder="Scrivi una risposta..."
              maxLength={2000}
              rows={2}
            />
            <div className="flex gap-2">
              <Button type="button" size="sm" onClick={submitReply} disabled={submitting || replyBody.trim().length < 2}>
                Pubblica risposta
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setReplying(false)}>
                Annulla
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function ParliamentarianDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { toast } = useToast();
  const [newComment, setNewComment] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  const memberQuery = useQuery<Parliamentarian>({
    queryKey: [`/api/parliamentarians/${id}`],
    enabled: Number.isFinite(id) && id > 0,
  });

  const actsQuery = useQuery<ActsResponse>({
    queryKey: [`/api/parliamentarians/${id}/acts`],
    enabled: Number.isFinite(id) && id > 0,
  });

  const commentsKey = [`/api/parliamentarians/${id}/comments`];
  const commentsQuery = useQuery<CommentsResponse>({
    queryKey: commentsKey,
    enabled: Number.isFinite(id) && id > 0,
  });

  const reactMutation = useMutation({
    mutationFn: async ({ comment, value }: { comment: Comment; value: "approve" | "disapprove" }) => {
      const method = comment.myVote === value ? "DELETE" : "POST";
      const response = await apiRequest(
        method,
        `/api/parliamentarian-comments/${comment.id}/vote`,
        method === "POST" ? { value } : undefined,
      );
      return response.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey }),
    onError: () =>
      toast({
        title: "Errore",
        description: "Impossibile salvare la reazione.",
        variant: "destructive",
      }),
  });

  const replyMutation = useMutation({
    mutationFn: async ({ parentCommentId, body }: { parentCommentId: number; body: string }) => {
      const response = await apiRequest("POST", `/api/parliamentarians/${id}/comments`, {
        body,
        parentCommentId,
      });
      return response.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey }),
    onError: () =>
      toast({
        title: "Errore",
        description: "Impossibile pubblicare la risposta.",
        variant: "destructive",
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (comment: Comment) => {
      await apiRequest("DELETE", `/api/parliamentarian-comments/${comment.id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey }),
    onError: () =>
      toast({
        title: "Errore",
        description: "Impossibile eliminare il commento.",
        variant: "destructive",
      }),
  });

  const publishComment = async () => {
    const body = newComment.trim();
    if (body.length < 2) return;
    setPostingComment(true);
    try {
      const response = await apiRequest("POST", `/api/parliamentarians/${id}/comments`, { body });
      await response.json();
      setNewComment("");
      await queryClient.invalidateQueries({ queryKey: commentsKey });
    } catch {
      toast({
        title: "Errore",
        description: "Impossibile pubblicare il commento.",
        variant: "destructive",
      });
    } finally {
      setPostingComment(false);
    }
  };

  const member = memberQuery.data;
  const acts = actsQuery.data;
  const comments = commentsQuery.data?.items ?? [];
  const threads = buildCommentThreads(comments);
  const proposedActs = acts?.items.filter((act) => act.action === "proposta") ?? [];
  const signedActs = acts?.items.filter((act) => act.action === "firma") ?? [];

  return (
    <div className="min-h-full bg-slate-50">
      <NavigationHeader />

      <main className="mx-auto max-w-5xl px-4 py-8 pb-20 sm:px-6 lg:px-8 lg:pb-8">
        <Link href="/parlamentari" className="inline-flex">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Torna ai parlamentari
          </Button>
        </Link>

        {!Number.isFinite(id) || id <= 0 ? (
          <Card className="mt-4">
            <CardContent className="p-6 text-sm text-slate-600">
              Identificativo parlamentare non valido.
            </CardContent>
          </Card>
        ) : memberQuery.isLoading ? (
          <Card className="mt-4">
            <CardContent className="p-6 text-sm text-slate-500">Caricamento scheda...</CardContent>
          </Card>
        ) : !member ? (
          <Card className="mt-4">
            <CardContent className="p-6 text-sm text-slate-600">
              Parlamentare non trovato.
            </CardContent>
          </Card>
        ) : (
          <div className="mt-4 space-y-6">
            <Card>
              <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
                {member.photoUrl && member.photoUrl.startsWith("http") ? (
                  <img
                    src={member.photoUrl}
                    alt={member.fullName}
                    className="h-24 w-24 rounded-full bg-slate-100 object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-institutional-100 text-2xl font-semibold text-institutional-700">
                    {initials(member.fullName)}
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-bold text-slate-900">{member.fullName}</h1>
                    <Badge variant="outline" className="text-[10px] uppercase">
                      {member.chamber}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-600">
                    {member.politicalGroup || "Gruppo non disponibile"}
                    {member.role ? ` · ${member.role}` : ""}
                  </p>
                  {member.officialUrl?.startsWith("http") ? (
                    <a
                      href={member.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-institutional-600 hover:text-institutional-700"
                    >
                      Scheda ufficiale
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Info className="h-5 w-5 text-institutional-600" />
                  Dettaglio biografico
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-slate-700">
                {member.biography ? (
                  <p className="whitespace-pre-wrap">{member.biography}</p>
                ) : (
                  <p className="text-slate-500">
                    Nessun dettaglio biografico disponibile nella fonte ufficiale. Non vengono
                    inseriti contenuti biografici non verificati.
                  </p>
                )}
                <div className="grid gap-2 text-xs text-slate-500 sm:grid-cols-3">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-4 w-4" />
                    Nascita: {member.birthDate || "non disponibile"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-4 w-4" />
                    Luogo: {member.birthPlace || "non disponibile"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Landmark className="h-4 w-4" />
                    Residenza: {member.residence || "non disponibile"}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Fonte:{" "}
                  {member.biographySource?.startsWith("http") ? (
                    <a
                      href={member.biographySource}
                      target="_blank"
                      rel="noreferrer"
                      className="text-institutional-600 underline"
                    >
                      {member.biographySource}
                    </a>
                  ) : (
                    member.biographySource || "portale open data"
                  )}
                  {" · "}Licenza: {member.biographyLicense || "non indicata"}
                  {" · "}Aggiornato: {formatDate(member.biographyUpdatedAt)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Scale className="h-5 w-5 text-institutional-600" />
                  Atti proposti e firmati
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {actsQuery.isLoading ? (
                  <p className="text-sm text-slate-500">Caricamento atti dalla fonte ufficiale...</p>
                ) : acts?.unavailable ? (
                  <p className="text-sm text-amber-700">
                    Fonte atti temporaneamente non raggiungibile o risposta non valida. Non viene
                    mostrato un elenco incompleto come se fosse definitivo.
                  </p>
                ) : null}

                <div className="grid gap-6 md:grid-cols-2">
                  <section>
                    <h3 className="mb-2 text-sm font-semibold text-slate-800">
                      Atti proposti ({proposedActs.length})
                    </h3>
                    {proposedActs.length === 0 ? (
                      <p className="text-sm text-slate-500">Nessun atto proposto disponibile.</p>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {proposedActs.map((act) => (
                          <li key={act.id} className="flex items-start justify-between gap-2 py-2">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-800">{act.title}</p>
                              <p className="text-xs text-slate-500">
                                {act.actCode || "codice non disponibile"} · {formatDate(act.presentedAt)}
                              </p>
                            </div>
                            {act.officialUrl?.startsWith("http") ? (
                              <a
                                href={act.officialUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-institutional-600"
                                aria-label={`Apri atto ${act.title}`}
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section>
                    <h3 className="mb-2 text-sm font-semibold text-slate-800">
                      Atti firmati ({signedActs.length})
                    </h3>
                    {signedActs.length === 0 ? (
                      <p className="text-sm text-slate-500">Nessuna firma disponibile.</p>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {signedActs.map((act) => (
                          <li key={act.id} className="flex items-start justify-between gap-2 py-2">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-800">{act.title}</p>
                              <p className="text-xs text-slate-500">
                                {act.actCode || "codice non disponibile"} · {formatDate(act.presentedAt)}
                              </p>
                            </div>
                            {act.officialUrl?.startsWith("http") ? (
                              <a
                                href={act.officialUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-institutional-600"
                                aria-label={`Apri atto ${act.title}`}
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>

                {acts ? (
                  <p className="text-xs text-slate-500">
                    Fonte: {acts.source === "CAMERA" ? "Camera dei Deputati" : "Senato della Repubblica"}
                    {" · "}Licenza: {acts.license}
                    {" · "}Aggiornato: {formatDate(acts.updatedAt)}
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MessageSquare className="h-5 w-5 text-institutional-600" />
                  Commenti ({comments.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 border-b border-slate-200 pb-4">
                  <Textarea
                    value={newComment}
                    onChange={(event) => setNewComment(event.target.value)}
                    placeholder="Scrivi un commento sul parlamentare..."
                    maxLength={2000}
                    rows={3}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      {newComment.trim().length}/2000 caratteri
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      onClick={publishComment}
                      disabled={postingComment || newComment.trim().length < 2}
                    >
                      Pubblica commento
                    </Button>
                  </div>
                </div>

                {commentsQuery.isLoading ? (
                  <p className="py-4 text-sm text-slate-500">Caricamento commenti...</p>
                ) : threads.length === 0 ? (
                  <p className="py-4 text-sm text-slate-500">
                    Nessun commento. Apri la discussione con il primo contributo.
                  </p>
                ) : (
                  <div>
                    {threads.map((thread) => (
                      <div key={thread.comment.id} className="border-b border-slate-100 last:border-b-0">
                        <CommentCard
                          comment={thread.comment}
                          currentUserId={user?.id}
                          isBusy={reactMutation.isPending || deleteMutation.isPending}
                          onReact={(comment, value) => reactMutation.mutate({ comment, value })}
                          onReply={async (comment, body) => {
                            await replyMutation.mutateAsync({ parentCommentId: comment.id, body });
                          }}
                          onDelete={(comment) => deleteMutation.mutate(comment)}
                        />
                        {thread.replies.map((reply) => (
                          <CommentCard
                            key={reply.id}
                            comment={reply}
                            currentUserId={user?.id}
                            isReply
                            isBusy={reactMutation.isPending || deleteMutation.isPending}
                            onReact={(comment, value) => reactMutation.mutate({ comment, value })}
                            onReply={async () => undefined}
                            onDelete={(comment) => deleteMutation.mutate(comment)}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      <MobileNavigation />
    </div>
  );
}
