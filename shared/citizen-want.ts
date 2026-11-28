export type CitizenWantCounts = {
  totalVotes: number;
  approveVotes: number;
  rejectVotes: number;
  abstainVotes: number;
};

export type CitizenWantItem<T> = CitizenWantCounts & {
  bill: T;
  approvePercentage: number;
  rejectPercentage: number;
  abstainPercentage: number;
};

function percentage(value: number, total: number) {
  if (!Number.isFinite(value) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }

  return Math.round((value / total) * 10000) / 100;
}

function safeCount(value: unknown) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
}

export function buildCitizenWantItems<T>(
  rows: Array<{ bill: T } & CitizenWantCounts>,
): CitizenWantItem<T>[] {
  return rows
    .map((row) => {
      const approveVotes = safeCount(row.approveVotes);
      const rejectVotes = safeCount(row.rejectVotes);
      const abstainVotes = safeCount(row.abstainVotes);
      const totalVotes =
        safeCount(row.totalVotes) || approveVotes + rejectVotes + abstainVotes;

      return {
        bill: row.bill,
        totalVotes,
        approveVotes,
        rejectVotes,
        abstainVotes,
        approvePercentage: percentage(approveVotes, totalVotes),
        rejectPercentage: percentage(rejectVotes, totalVotes),
        abstainPercentage: percentage(abstainVotes, totalVotes),
      };
    })
    .sort((a, b) => {
      if (b.approveVotes !== a.approveVotes) {
        return b.approveVotes - a.approveVotes;
      }
      if (b.approvePercentage !== a.approvePercentage) {
        return b.approvePercentage - a.approvePercentage;
      }
      return b.totalVotes - a.totalVotes;
    });
}
