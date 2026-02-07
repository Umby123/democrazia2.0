import {
  users,
  localCredentials,
  bills,
  billStatusHistory,
  billProgress,
  billChatMessages,
  billQuizQuestions,
  billQuizAttempts,
  billVotes,
  billVoteReceipts,
  proposals,
  userProgress,
  votes,
  chatMessages,
  quizQuestions,
  quizAttempts,
  type User,
  type UpsertUser,
  type LocalCredential,
  type InsertLocalCredential,
  type Bill,
  type InsertBill,
  type BillStatusHistory,
  type BillProgress,
  type BillChatMessage,
  type BillQuizQuestion,
  type BillQuizAttempt,
  type InsertBillQuizAttempt,
  type BillVote,
  type BillVoteReceipt,
  type Proposal,
  type InsertProposal,
  type UserProgress,
  type Vote,
  type InsertVote,
  type ChatMessage,
  type InsertChatMessage,
  type QuizQuestion,
  type QuizAttempt,
  type InsertQuizAttempt,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, count, sql, and, asc, lt, or, isNull, gte } from "drizzle-orm";
import {
  BILL_STATUS_CATEGORIES,
  BILL_DATE_RANGES,
  type BillStatusCategoryId,
  type BillSortOption,
  type BillDateRange,
} from "@shared/bill-filters";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getLocalCredential(userId: string): Promise<LocalCredential | undefined>;
  upsertLocalCredential(
    credential: InsertLocalCredential,
  ): Promise<LocalCredential>;
  
  // Proposal operations
  getProposals(): Promise<Proposal[]>;
  getProposal(id: number): Promise<Proposal | undefined>;
  createProposal(proposal: InsertProposal): Promise<Proposal>;
  getImportantProposals(
    userId: string,
    limit?: number,
    offset?: number,
  ): Promise<{ items: Proposal[]; total: number }>;

  // Bills operations
  upsertBill(bill: InsertBill): Promise<Bill>;
  getBill(id: number): Promise<Bill | undefined>;
  updateBillText(id: number, fullText: string): Promise<Bill>;
  getBills(filters: {
    type?: string;
    source?: string;
    activeOnly?: boolean;
    limit?: number;
    offset?: number;
    statusCategories?: BillStatusCategoryId[];
    dateRange?: BillDateRange;
    sort?: BillSortOption;
    search?: string;
  }): Promise<{ items: Bill[]; total: number }>;
  archiveBillsNotSeenSince(since: Date): Promise<number>;
  recordBillStatusChange(
    billId: number,
    status: string | null | undefined,
    statusDate?: Date | null,
  ): Promise<void>;

  // Bill progress operations
  getBillProgress(userId: string, billId: number): Promise<BillProgress | undefined>;
  updateBillProgress(
    userId: string,
    billId: number,
    updates: Partial<BillProgress>,
  ): Promise<BillProgress>;

  // Bill chat operations
  createBillChatMessage(message: Omit<BillChatMessage, "id" | "createdAt">): Promise<BillChatMessage>;
  getBillChatMessages(userId: string, billId: number): Promise<BillChatMessage[]>;

  // Bill quiz operations
  getBillQuizQuestions(billId: number): Promise<BillQuizQuestion[]>;
  createBillQuizQuestions(questions: Array<Omit<BillQuizQuestion, "id" | "createdAt">>): Promise<BillQuizQuestion[]>;
  createBillQuizAttempt(attempt: InsertBillQuizAttempt): Promise<BillQuizAttempt>;
  getBillQuizAttempts(userId: string, billId: number): Promise<BillQuizAttempt[]>;

  // Bill vote operations
  getBillVoteByHash(billId: number, voterHash: string): Promise<BillVote | undefined>;
  getBillVoteReceipt(userId: string, billId: number): Promise<BillVoteReceipt | undefined>;
  createBillVote(vote: Omit<BillVote, "id" | "createdAt">): Promise<BillVote>;
  createBillVoteReceipt(receipt: Omit<BillVoteReceipt, "id" | "createdAt">): Promise<BillVoteReceipt>;
  getBillVoteStatistics(billId: number): Promise<{
    total: number;
    approve: number;
    reject: number;
    abstain: number;
    approvePercentage: number;
    rejectPercentage: number;
    abstainPercentage: number;
  }>;
  
  // User Progress operations
  getUserProgress(userId: string, proposalId: number): Promise<UserProgress | undefined>;
  updateUserProgress(userId: string, proposalId: number, updates: Partial<UserProgress>): Promise<UserProgress>;
  
  // Vote operations
  createVote(vote: InsertVote): Promise<Vote>;
  getUserVote(userId: string, proposalId: number): Promise<Vote | undefined>;
  getVoteStatistics(proposalId: number): Promise<{
    total: number;
    approve: number;
    reject: number;
    abstain: number;
    approvePercentage: number;
    rejectPercentage: number;
    abstainPercentage: number;
  }>;
  getRegionalStatistics(proposalId: number): Promise<Array<{
    region: string;
    approvePercentage: number;
  }>>;
  
  // Chat operations
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getChatMessages(userId: string, proposalId: number): Promise<ChatMessage[]>;
  
  // Quiz operations
  getQuizQuestions(proposalId: number): Promise<QuizQuestion[]>;
  createQuizAttempt(attempt: InsertQuizAttempt): Promise<QuizAttempt>;
  getUserQuizAttempts(userId: string, proposalId: number): Promise<QuizAttempt[]>;
  
  // Statistics
  getOverallStatistics(): Promise<{
    activeBills: number;
    totalParticipants: number;
    totalVotes: number;
  }>;
  getUserStatistics(userId: string): Promise<{
    totalVotes: number;
    completionRate: number;
    votingHistory: Array<{
      title: string;
      kind: string;
      voteType: string;
      createdAt: Date;
    }>;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getLocalCredential(userId: string): Promise<LocalCredential | undefined> {
    const [credential] = await db
      .select()
      .from(localCredentials)
      .where(eq(localCredentials.userId, userId));
    return credential;
  }

  async upsertLocalCredential(
    credentialData: InsertLocalCredential,
  ): Promise<LocalCredential> {
    const [credential] = await db
      .insert(localCredentials)
      .values(credentialData)
      .onConflictDoUpdate({
        target: localCredentials.userId,
        set: {
          passwordHash: credentialData.passwordHash,
          updatedAt: new Date(),
        },
      })
      .returning();
    return credential;
  }

  async getProposals(): Promise<Proposal[]> {
    return await db.select().from(proposals).orderBy(desc(proposals.createdAt));
  }

  async getProposal(id: number): Promise<Proposal | undefined> {
    const [proposal] = await db.select().from(proposals).where(eq(proposals.id, id));
    return proposal;
  }

  async createProposal(proposal: InsertProposal): Promise<Proposal> {
    const [newProposal] = await db.insert(proposals).values(proposal).returning();
    return newProposal;
  }

  async getImportantProposals(
    userId: string,
    limit = 3,
    offset = 0,
  ): Promise<{ items: Proposal[]; total: number }> {
    const notVoted = sql`not exists (
      select 1 from ${votes}
      where ${votes.userId} = ${userId}
        and ${votes.proposalId} = ${proposals.id}
    )`;

    const items = await db
      .select()
      .from(proposals)
      .where(and(eq(proposals.status, "active"), notVoted))
      .orderBy(asc(proposals.deadline), desc(proposals.submissionDate))
      .limit(limit)
      .offset(offset);

    const [totalRow] = await db
      .select({ count: count() })
      .from(proposals)
      .where(and(eq(proposals.status, "active"), notVoted));

    return { items, total: totalRow.count };
  }

  async upsertBill(billData: InsertBill): Promise<Bill> {
    const [bill] = await db
      .insert(bills)
      .values(billData)
      .onConflictDoUpdate({
        target: bills.billUri,
        set: {
          source: billData.source,
          billType: billData.billType,
          billCode: billData.billCode,
          title: billData.title,
          presentedAt: billData.presentedAt,
          currentStatus: billData.currentStatus,
          lastActionAt: billData.lastActionAt,
          officialUrl: billData.officialUrl,
          documentUrl: billData.documentUrl,
          isActive: billData.isActive,
          lastSeenAt: billData.lastSeenAt ?? new Date(),
          archivedAt: billData.archivedAt ?? null,
          lastSyncedAt: new Date(),
        },
      })
      .returning();
    return bill;
  }

  async getBill(id: number): Promise<Bill | undefined> {
    const [bill] = await db.select().from(bills).where(eq(bills.id, id));
    return bill;
  }

  async updateBillText(id: number, fullText: string): Promise<Bill> {
    const [bill] = await db
      .update(bills)
      .set({
        fullText,
        textExtractedAt: new Date(),
      })
      .where(eq(bills.id, id))
      .returning();
    return bill;
  }

  async getBills(filters: {
    type?: string;
    source?: string;
    activeOnly?: boolean;
    limit?: number;
    offset?: number;
    statusCategories?: BillStatusCategoryId[];
    dateRange?: BillDateRange;
    sort?: BillSortOption;
    search?: string;
  }): Promise<{ items: Bill[]; total: number }> {
    const {
      type,
      source,
      activeOnly = false,
      limit = 200,
      offset = 0,
      statusCategories,
      dateRange,
      sort,
      search,
    } = filters;
    const conditions = [];

    if (type) {
      conditions.push(eq(bills.billType, type));
    }

    if (source) {
      conditions.push(eq(bills.source, source));
    }

    if (activeOnly) {
      conditions.push(eq(bills.isActive, true));
    }

    const effectiveStatusCategories = statusCategories && statusCategories.length > 0
      ? statusCategories
      : BILL_STATUS_CATEGORIES.map((category) => category.id);

    if (effectiveStatusCategories.length > 0) {
      const patterns = BILL_STATUS_CATEGORIES
        .filter((category) => effectiveStatusCategories.includes(category.id))
        .flatMap((category) => category.patterns);

      if (patterns.length > 0) {
        const statusConditions = patterns.map((pattern) =>
          sql`lower(${bills.currentStatus}) like ${`%${pattern.toLowerCase()}%`}`,
        );
        conditions.push(or(...statusConditions));
      }
    }

    if (search && search.trim()) {
      const normalized = search.trim().toLowerCase();
      const searchLike = `%${normalized}%`;
      conditions.push(
        or(
          sql`lower(${bills.title}) like ${searchLike}`,
          sql`lower(${bills.billCode}) like ${searchLike}`,
          sql`lower(${bills.currentStatus}) like ${searchLike}`,
        ),
      );
    }

    if (dateRange) {
      const range = BILL_DATE_RANGES.find((item) => item.value === dateRange);
      if (range) {
        const cutoff = new Date(Date.now() - range.days * 24 * 60 * 60 * 1000);
        conditions.push(
          or(
            gte(bills.lastActionAt, cutoff),
            and(isNull(bills.lastActionAt), gte(bills.presentedAt, cutoff)),
          ),
        );
      }
    }

    const query = db.select().from(bills);
    const filteredQuery = conditions.length ? query.where(and(...conditions)) : query;

    const orderBy = sort === "presented"
      ? [desc(bills.presentedAt)]
      : [desc(bills.lastActionAt), desc(bills.presentedAt)];

    const items = await filteredQuery
      .orderBy(...orderBy)
      .limit(limit)
      .offset(offset);

    const countQuery = db.select({ count: count() }).from(bills);
    const filteredCountQuery = conditions.length ? countQuery.where(and(...conditions)) : countQuery;
    const [totalRow] = await filteredCountQuery;

    return { items, total: totalRow.count };
  }

  async archiveBillsNotSeenSince(since: Date): Promise<number> {
    const result = await db
      .update(bills)
      .set({
        isActive: false,
        archivedAt: since,
      })
      .where(
        and(
          eq(bills.isActive, true),
          or(isNull(bills.lastSeenAt), lt(bills.lastSeenAt, since)),
        ),
      )
      .returning({ id: bills.id });

    return result.length;
  }

  async recordBillStatusChange(
    billId: number,
    status: string | null | undefined,
    statusDate?: Date | null,
  ): Promise<void> {
    if (!status) {
      return;
    }

    const [latest] = await db
      .select()
      .from(billStatusHistory)
      .where(eq(billStatusHistory.billId, billId))
      .orderBy(desc(billStatusHistory.createdAt))
      .limit(1);

    if (latest?.status === status) {
      return;
    }

    await db.insert(billStatusHistory).values({
      billId,
      status,
      statusDate: statusDate ?? null,
    });
  }

  async getBillProgress(userId: string, billId: number): Promise<BillProgress | undefined> {
    const [progress] = await db
      .select()
      .from(billProgress)
      .where(and(eq(billProgress.userId, userId), eq(billProgress.billId, billId)));
    return progress;
  }

  async updateBillProgress(
    userId: string,
    billId: number,
    updates: Partial<BillProgress>,
  ): Promise<BillProgress> {
    const existing = await this.getBillProgress(userId, billId);

    if (existing) {
      const [updated] = await db
        .update(billProgress)
        .set({ ...updates, updatedAt: new Date() })
        .where(and(eq(billProgress.userId, userId), eq(billProgress.billId, billId)))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(billProgress)
      .values({
        userId,
        billId,
        ...updates,
      })
      .returning();
    return created;
  }

  async createBillChatMessage(
    message: Omit<BillChatMessage, "id" | "createdAt">,
  ): Promise<BillChatMessage> {
    const [newMessage] = await db.insert(billChatMessages).values(message).returning();
    return newMessage;
  }

  async getBillChatMessages(userId: string, billId: number): Promise<BillChatMessage[]> {
    return await db
      .select()
      .from(billChatMessages)
      .where(and(eq(billChatMessages.userId, userId), eq(billChatMessages.billId, billId)))
      .orderBy(billChatMessages.createdAt);
  }

  async getBillQuizQuestions(billId: number): Promise<BillQuizQuestion[]> {
    return await db
      .select()
      .from(billQuizQuestions)
      .where(eq(billQuizQuestions.billId, billId));
  }

  async createBillQuizQuestions(
    questions: Array<Omit<BillQuizQuestion, "id" | "createdAt">>,
  ): Promise<BillQuizQuestion[]> {
    if (!questions.length) {
      return [];
    }

    return await db.insert(billQuizQuestions).values(questions).returning();
  }

  async createBillQuizAttempt(attempt: InsertBillQuizAttempt): Promise<BillQuizAttempt> {
    const [newAttempt] = await db.insert(billQuizAttempts).values(attempt).returning();
    return newAttempt;
  }

  async getBillQuizAttempts(userId: string, billId: number): Promise<BillQuizAttempt[]> {
    return await db
      .select()
      .from(billQuizAttempts)
      .where(and(eq(billQuizAttempts.userId, userId), eq(billQuizAttempts.billId, billId)))
      .orderBy(desc(billQuizAttempts.createdAt));
  }

  async getBillVoteByHash(billId: number, voterHash: string): Promise<BillVote | undefined> {
    const [vote] = await db
      .select()
      .from(billVotes)
      .where(and(eq(billVotes.billId, billId), eq(billVotes.voterHash, voterHash)));
    return vote;
  }

  async getBillVoteReceipt(userId: string, billId: number): Promise<BillVoteReceipt | undefined> {
    const [receipt] = await db
      .select()
      .from(billVoteReceipts)
      .where(and(eq(billVoteReceipts.userId, userId), eq(billVoteReceipts.billId, billId)));
    return receipt;
  }

  async createBillVote(vote: Omit<BillVote, "id" | "createdAt">): Promise<BillVote> {
    const [newVote] = await db.insert(billVotes).values(vote).returning();
    return newVote;
  }

  async createBillVoteReceipt(
    receipt: Omit<BillVoteReceipt, "id" | "createdAt">,
  ): Promise<BillVoteReceipt> {
    const [newReceipt] = await db.insert(billVoteReceipts).values(receipt).returning();
    return newReceipt;
  }

  async getBillVoteStatistics(billId: number): Promise<{
    total: number;
    approve: number;
    reject: number;
    abstain: number;
    approvePercentage: number;
    rejectPercentage: number;
    abstainPercentage: number;
  }> {
    const results = await db
      .select({
        voteType: billVotes.voteType,
        count: count(),
      })
      .from(billVotes)
      .where(eq(billVotes.billId, billId))
      .groupBy(billVotes.voteType);

    const stats = {
      total: 0,
      approve: 0,
      reject: 0,
      abstain: 0,
      approvePercentage: 0,
      rejectPercentage: 0,
      abstainPercentage: 0,
    };

    results.forEach((result) => {
      stats.total += result.count;
      if (result.voteType === "approve") stats.approve = result.count;
      else if (result.voteType === "reject") stats.reject = result.count;
      else if (result.voteType === "abstain") stats.abstain = result.count;
    });

    if (stats.total > 0) {
      stats.approvePercentage = (stats.approve / stats.total) * 100;
      stats.rejectPercentage = (stats.reject / stats.total) * 100;
      stats.abstainPercentage = (stats.abstain / stats.total) * 100;
    }

    return stats;
  }

  async getUserProgress(userId: string, proposalId: number): Promise<UserProgress | undefined> {
    const [progress] = await db
      .select()
      .from(userProgress)
      .where(and(eq(userProgress.userId, userId), eq(userProgress.proposalId, proposalId)));
    return progress;
  }

  async updateUserProgress(userId: string, proposalId: number, updates: Partial<UserProgress>): Promise<UserProgress> {
    const existingProgress = await this.getUserProgress(userId, proposalId);
    
    if (existingProgress) {
      const [updated] = await db
        .update(userProgress)
        .set({ ...updates, updatedAt: new Date() })
        .where(and(eq(userProgress.userId, userId), eq(userProgress.proposalId, proposalId)))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(userProgress)
        .values({
          userId,
          proposalId,
          ...updates,
        })
        .returning();
      return created;
    }
  }

  async createVote(vote: InsertVote): Promise<Vote> {
    const [newVote] = await db.insert(votes).values(vote).returning();
    return newVote;
  }

  async getUserVote(userId: string, proposalId: number): Promise<Vote | undefined> {
    const [vote] = await db
      .select()
      .from(votes)
      .where(and(eq(votes.userId, userId), eq(votes.proposalId, proposalId)));
    return vote;
  }

  async getVoteStatistics(proposalId: number): Promise<{
    total: number;
    approve: number;
    reject: number;
    abstain: number;
    approvePercentage: number;
    rejectPercentage: number;
    abstainPercentage: number;
  }> {
    const results = await db
      .select({
        voteType: votes.voteType,
        count: count(),
      })
      .from(votes)
      .where(eq(votes.proposalId, proposalId))
      .groupBy(votes.voteType);

    const stats = {
      total: 0,
      approve: 0,
      reject: 0,
      abstain: 0,
      approvePercentage: 0,
      rejectPercentage: 0,
      abstainPercentage: 0,
    };

    results.forEach((result) => {
      stats.total += result.count;
      if (result.voteType === 'approve') stats.approve = result.count;
      else if (result.voteType === 'reject') stats.reject = result.count;
      else if (result.voteType === 'abstain') stats.abstain = result.count;
    });

    if (stats.total > 0) {
      stats.approvePercentage = (stats.approve / stats.total) * 100;
      stats.rejectPercentage = (stats.reject / stats.total) * 100;
      stats.abstainPercentage = (stats.abstain / stats.total) * 100;
    }

    return stats;
  }

  async getRegionalStatistics(proposalId: number): Promise<Array<{
    region: string;
    approvePercentage: number;
  }>> {
    const results = await db
      .select({
        region: votes.region,
        voteType: votes.voteType,
        count: count(),
      })
      .from(votes)
      .where(and(eq(votes.proposalId, proposalId), sql`${votes.region} IS NOT NULL`))
      .groupBy(votes.region, votes.voteType);

    const regionStats: Record<string, { total: number; approve: number }> = {};

    results.forEach((result) => {
      if (!regionStats[result.region!]) {
        regionStats[result.region!] = { total: 0, approve: 0 };
      }
      regionStats[result.region!].total += result.count;
      if (result.voteType === 'approve') {
        regionStats[result.region!].approve = result.count;
      }
    });

    return Object.entries(regionStats).map(([region, stats]) => ({
      region,
      approvePercentage: stats.total > 0 ? (stats.approve / stats.total) * 100 : 0,
    }));
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [newMessage] = await db.insert(chatMessages).values(message).returning();
    return newMessage;
  }

  async getChatMessages(userId: string, proposalId: number): Promise<ChatMessage[]> {
    return await db
      .select()
      .from(chatMessages)
      .where(and(eq(chatMessages.userId, userId), eq(chatMessages.proposalId, proposalId)))
      .orderBy(chatMessages.createdAt);
  }

  async getQuizQuestions(proposalId: number): Promise<QuizQuestion[]> {
    return await db
      .select()
      .from(quizQuestions)
      .where(eq(quizQuestions.proposalId, proposalId));
  }

  async createQuizAttempt(attempt: InsertQuizAttempt): Promise<QuizAttempt> {
    const [newAttempt] = await db.insert(quizAttempts).values(attempt).returning();
    return newAttempt;
  }

  async getUserQuizAttempts(userId: string, proposalId: number): Promise<QuizAttempt[]> {
    return await db
      .select()
      .from(quizAttempts)
      .where(and(eq(quizAttempts.userId, userId), eq(quizAttempts.proposalId, proposalId)))
      .orderBy(desc(quizAttempts.createdAt));
  }

  async getOverallStatistics(): Promise<{
    activeBills: number;
    totalParticipants: number;
    totalVotes: number;
  }> {
    const [billCount] = await db
      .select({ count: count() })
      .from(bills)
      .where(eq(bills.isActive, true));

    const [userCount] = await db.select({ count: count() }).from(users);
    const [voteCount] = await db.select({ count: count() }).from(votes);
    const [billVoteCount] = await db.select({ count: count() }).from(billVotes);

    return {
      activeBills: billCount.count,
      totalParticipants: userCount.count,
      totalVotes: voteCount.count + billVoteCount.count,
    };
  }

  async getUserStatistics(userId: string): Promise<{
    totalVotes: number;
    completionRate: number;
    votingHistory: Array<{
      title: string;
      kind: string;
      voteType: string;
      createdAt: Date;
    }>;
  }> {
    const [voteCount] = await db
      .select({ count: count() })
      .from(votes)
      .where(eq(votes.userId, userId));

    const [billVoteCount] = await db
      .select({ count: count() })
      .from(billVoteReceipts)
      .where(eq(billVoteReceipts.userId, userId));

    const [totalBills] = await db
      .select({ count: count() })
      .from(bills)
      .where(eq(bills.isActive, true));

    const proposalHistory = await db
      .select({
        title: proposals.title,
        kind: sql<string>`'proposal'`.as("kind"),
        voteType: votes.voteType,
        createdAt: votes.createdAt,
      })
      .from(votes)
      .innerJoin(proposals, eq(votes.proposalId, proposals.id))
      .where(eq(votes.userId, userId));

    const billHistory = await db
      .select({
        title: bills.title,
        kind: bills.billType,
        voteType: billVoteReceipts.voteType,
        createdAt: billVoteReceipts.createdAt,
      })
      .from(billVoteReceipts)
      .innerJoin(bills, eq(billVoteReceipts.billId, bills.id))
      .where(eq(billVoteReceipts.userId, userId));

    const votingHistory = [...proposalHistory, ...billHistory]
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())
      .slice(0, 10);

    return {
      totalVotes: voteCount.count + billVoteCount.count,
      completionRate: totalBills.count > 0
        ? (billVoteCount.count / totalBills.count) * 100
        : 0,
      votingHistory: votingHistory.map(h => ({
        title: h.title,
        kind: h.kind,
        voteType: h.voteType,
        createdAt: h.createdAt!,
      })),
    };
  }
}

export const storage = new DatabaseStorage();
