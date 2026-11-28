export const CITIZEN_PROPOSAL_CATEGORIES = [
  "ambiente",
  "lavoro",
  "salute",
  "istruzione",
  "diritti",
  "trasporti",
  "altro",
] as const;

export type CitizenProposalCategory = (typeof CITIZEN_PROPOSAL_CATEGORIES)[number];

export const DEFAULT_CITIZEN_PROPOSAL_POPULAR_THRESHOLD = 100;
export const CITIZEN_PROPOSAL_DISCLAIMER =
  "Questa e' una proposta cittadina: non e' una legge, non e' un'iniziativa parlamentare ufficiale e non produce effetti normativi.";

export type CitizenProposalInput = {
  title: string;
  summary: string;
  body: string;
  category: CitizenProposalCategory;
};

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: string[] };

function normalizedString(value: unknown) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

export function validateCitizenProposalInput(input: unknown): ValidationResult<CitizenProposalInput> {
  const source = (input ?? {}) as Record<string, unknown>;
  const title = normalizedString(source.title);
  const summary = normalizedString(source.summary);
  const body = typeof source.body === "string" ? source.body.trim() : "";
  const category = normalizedString(source.category) as CitizenProposalCategory;
  const errors: string[] = [];

  if (title.length < 8 || title.length > 160) {
    errors.push("Il titolo deve avere tra 8 e 160 caratteri.");
  }
  if (summary.length < 20 || summary.length > 500) {
    errors.push("La sintesi deve avere tra 20 e 500 caratteri.");
  }
  if (body.length < 50 || body.length > 5000) {
    errors.push("Il testo della proposta deve avere tra 50 e 5000 caratteri.");
  }
  if (!CITIZEN_PROPOSAL_CATEGORIES.includes(category)) {
    errors.push("Categoria non valida.");
  }

  if (errors.length) {
    return { ok: false, errors };
  }

  return { ok: true, value: { title, summary, body, category } };
}

export function resolvePopularThreshold(value?: string | null) {
  const parsed = value ? Number.parseInt(value, 10) : NaN;
  if (!Number.isFinite(parsed) || parsed < 1) {
    return DEFAULT_CITIZEN_PROPOSAL_POPULAR_THRESHOLD;
  }
  return Math.min(parsed, 1_000_000);
}

export function canVoteOnCitizenProposal(authorId: string, userId: string) {
  return Boolean(userId) && authorId !== userId;
}

export type CitizenProposalVoteCounts = {
  totalVotes: number;
  approveVotes: number;
  rejectVotes: number;
  abstainVotes: number;
};

export type CitizenProposalWithCounts<T> = CitizenProposalVoteCounts & {
  proposal: T;
  approvePercentage: number;
  rejectPercentage: number;
  abstainPercentage: number;
  isPopular: boolean;
  threshold: number;
};

function count(value: unknown) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
}

function percent(value: number, total: number) {
  return total > 0 ? Math.round((value / total) * 10000) / 100 : 0;
}

export function buildCitizenProposalItems<T>(
  rows: Array<{ proposal: T } & CitizenProposalVoteCounts>,
  threshold: number,
): CitizenProposalWithCounts<T>[] {
  return rows.map((row) => {
    const approveVotes = count(row.approveVotes);
    const rejectVotes = count(row.rejectVotes);
    const abstainVotes = count(row.abstainVotes);
    const totalVotes = count(row.totalVotes) || approveVotes + rejectVotes + abstainVotes;

    return {
      proposal: row.proposal,
      totalVotes,
      approveVotes,
      rejectVotes,
      abstainVotes,
      approvePercentage: percent(approveVotes, totalVotes),
      rejectPercentage: percent(rejectVotes, totalVotes),
      abstainPercentage: percent(abstainVotes, totalVotes),
      isPopular: approveVotes >= threshold,
      threshold,
    };
  });
}
