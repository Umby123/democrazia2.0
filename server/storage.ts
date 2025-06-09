import {
  users,
  proposals,
  userProgress,
  votes,
  chatMessages,
  quizQuestions,
  quizAttempts,
  type User,
  type UpsertUser,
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
import { eq, desc, count, sql, and } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Proposal operations
  getProposals(): Promise<Proposal[]>;
  getProposal(id: number): Promise<Proposal | undefined>;
  createProposal(proposal: InsertProposal): Promise<Proposal>;
  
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
    activeProposals: number;
    totalParticipants: number;
    totalVotes: number;
  }>;
  getUserStatistics(userId: string): Promise<{
    totalVotes: number;
    completionRate: number;
    votingHistory: Array<{
      proposalTitle: string;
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
    activeProposals: number;
    totalParticipants: number;
    totalVotes: number;
  }> {
    const [proposalCount] = await db
      .select({ count: count() })
      .from(proposals)
      .where(eq(proposals.status, 'active'));

    const [userCount] = await db.select({ count: count() }).from(users);
    const [voteCount] = await db.select({ count: count() }).from(votes);

    return {
      activeProposals: proposalCount.count,
      totalParticipants: userCount.count,
      totalVotes: voteCount.count,
    };
  }

  async getUserStatistics(userId: string): Promise<{
    totalVotes: number;
    completionRate: number;
    votingHistory: Array<{
      proposalTitle: string;
      voteType: string;
      createdAt: Date;
    }>;
  }> {
    const [voteCount] = await db
      .select({ count: count() })
      .from(votes)
      .where(eq(votes.userId, userId));

    const [progressCount] = await db
      .select({ count: count() })
      .from(userProgress)
      .where(and(eq(userProgress.userId, userId), eq(userProgress.canVote, true)));

    const [totalProposals] = await db
      .select({ count: count() })
      .from(proposals)
      .where(eq(proposals.status, 'active'));

    const votingHistory = await db
      .select({
        proposalTitle: proposals.title,
        voteType: votes.voteType,
        createdAt: votes.createdAt,
      })
      .from(votes)
      .innerJoin(proposals, eq(votes.proposalId, proposals.id))
      .where(eq(votes.userId, userId))
      .orderBy(desc(votes.createdAt))
      .limit(10);

    return {
      totalVotes: voteCount.count,
      completionRate: totalProposals.count > 0 ? (progressCount.count / totalProposals.count) * 100 : 0,
      votingHistory: votingHistory.map(h => ({
        proposalTitle: h.proposalTitle,
        voteType: h.voteType,
        createdAt: h.createdAt!,
      })),
    };
  }
}

export const storage = new DatabaseStorage();
