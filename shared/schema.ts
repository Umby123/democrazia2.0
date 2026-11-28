import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  serial,
  integer,
  boolean,
  decimal,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  authProvider: varchar("auth_provider"),
  authProviderId: varchar("auth_provider_id"),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").default("citizen"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const localCredentials = pgTable("local_credentials", {
  userId: varchar("user_id").primaryKey().notNull().references(() => users.id),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const bills = pgTable("bills", {
  id: serial("id").primaryKey(),
  source: varchar("source").notNull(),
  billType: varchar("bill_type").notNull(),
  billUri: text("bill_uri").notNull().unique(),
  billCode: varchar("bill_code"),
  title: text("title").notNull(),
  presentedAt: timestamp("presented_at"),
  currentStatus: text("current_status"),
  lastActionAt: timestamp("last_action_at"),
  officialUrl: text("official_url"),
  documentUrl: text("document_url"),
  fullText: text("full_text"),
  textExtractedAt: timestamp("text_extracted_at"),
  isActive: boolean("is_active").default(true),
  lastSyncedAt: timestamp("last_synced_at").defaultNow(),
  lastSeenAt: timestamp("last_seen_at"),
  archivedAt: timestamp("archived_at"),
});

export const billStatusHistory = pgTable("bill_status_history", {
  id: serial("id").primaryKey(),
  billId: integer("bill_id").notNull().references(() => bills.id),
  status: text("status").notNull(),
  statusDate: timestamp("status_date"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const proposals = pgTable("proposals", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  fullText: text("full_text").notNull(),
  billNumber: varchar("bill_number").notNull().unique(),
  author: varchar("author").notNull(),
  submissionDate: timestamp("submission_date").defaultNow(),
  deadline: timestamp("deadline").notNull(),
  videoUrl: varchar("video_url"),
  status: varchar("status").default("active"), // active, closed, passed, rejected
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const userProgress = pgTable("user_progress", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  proposalId: integer("proposal_id").notNull().references(() => proposals.id),
  hasReadFullText: boolean("has_read_full_text").default(false),
  hasWatchedVideo: boolean("has_watched_video").default(false),
  hasCompletedChat: boolean("has_completed_chat").default(false),
  hasPassedQuiz: boolean("has_passed_quiz").default(false),
  canVote: boolean("can_vote").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const votes = pgTable("votes", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  proposalId: integer("proposal_id").notNull().references(() => proposals.id),
  voteType: varchar("vote_type").notNull(), // approve, reject, abstain
  region: varchar("region"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  proposalId: integer("proposal_id").notNull().references(() => proposals.id),
  message: text("message").notNull(),
  response: text("response"),
  isAiResponse: boolean("is_ai_response").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const quizQuestions = pgTable("quiz_questions", {
  id: serial("id").primaryKey(),
  proposalId: integer("proposal_id").notNull().references(() => proposals.id),
  question: text("question").notNull(),
  options: jsonb("options").notNull(), // Array of options
  correctAnswer: integer("correct_answer").notNull(),
  explanation: text("explanation"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const quizAttempts = pgTable("quiz_attempts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  proposalId: integer("proposal_id").notNull().references(() => proposals.id),
  answers: jsonb("answers").notNull(), // Array of answers
  score: integer("score").notNull(),
  passed: boolean("passed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const billProgress = pgTable("bill_progress", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  billId: integer("bill_id").notNull().references(() => bills.id),
  hasCompletedChat: boolean("has_completed_chat").default(false),
  hasPassedQuiz: boolean("has_passed_quiz").default(false),
  canVote: boolean("can_vote").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const billChatMessages = pgTable("bill_chat_messages", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  billId: integer("bill_id").notNull().references(() => bills.id),
  message: text("message").notNull(),
  response: text("response"),
  isAiResponse: boolean("is_ai_response").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const billQuizQuestions = pgTable("bill_quiz_questions", {
  id: serial("id").primaryKey(),
  billId: integer("bill_id").notNull().references(() => bills.id),
  question: text("question").notNull(),
  options: jsonb("options").notNull(),
  correctAnswer: integer("correct_answer").notNull(),
  explanation: text("explanation"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const billQuizAttempts = pgTable("bill_quiz_attempts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  billId: integer("bill_id").notNull().references(() => bills.id),
  answers: jsonb("answers").notNull(),
  score: integer("score").notNull(),
  passed: boolean("passed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const billVotes = pgTable("bill_votes", {
  id: serial("id").primaryKey(),
  billId: integer("bill_id").notNull().references(() => bills.id),
  voterHash: varchar("voter_hash").notNull(),
  voteType: varchar("vote_type").notNull(),
  region: varchar("region"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const billVoteReceipts = pgTable("bill_vote_receipts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  billId: integer("bill_id").notNull().references(() => bills.id),
  voteType: varchar("vote_type").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const parliamentarians = pgTable(
  "parliamentarians",
  {
    id: serial("id").primaryKey(),
    source: varchar("source").notNull(), // CAMERA | SENATO
    externalId: varchar("external_id").notNull(),
    chamber: varchar("chamber").notNull(), // camera | senato
    legislature: integer("legislature").notNull(),
    firstName: varchar("first_name"),
    lastName: varchar("last_name"),
    fullName: text("full_name").notNull(),
    politicalGroup: text("political_group"),
    constituency: text("constituency"),
    role: varchar("role"),
    photoUrl: text("photo_url"),
    officialUrl: text("official_url"),
    biography: text("biography"),
    biographySource: text("biography_source"),
    biographyLicense: varchar("biography_license"),
    biographyUpdatedAt: timestamp("biography_updated_at"),
    birthDate: varchar("birth_date", { length: 10 }),
    birthPlace: text("birth_place"),
    residence: text("residence"),
    actsSyncedAt: timestamp("acts_synced_at"),
    isActive: boolean("is_active").default(true).notNull(),
    lastSeenAt: timestamp("last_seen_at"),
    lastSyncedAt: timestamp("last_synced_at").defaultNow(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => [
    uniqueIndex("parliamentarians_source_external_id_unique").on(
      table.source,
      table.externalId,
    ),
    index("parliamentarians_chamber_idx").on(table.chamber),
    index("parliamentarians_last_name_idx").on(table.lastName),
  ],
);

export const parliamentarianActs = pgTable(
  "parliamentarian_acts",
  {
    id: serial("id").primaryKey(),
    parliamentarianId: integer("parliamentarian_id")
      .notNull()
      .references(() => parliamentarians.id),
    source: varchar("source").notNull(),
    externalId: varchar("external_id").notNull(),
    action: varchar("action").notNull(), // proposta | firma
    title: text("title").notNull(),
    actCode: varchar("act_code"),
    presentedAt: timestamp("presented_at"),
    officialUrl: text("official_url"),
    license: varchar("license"),
    fetchedAt: timestamp("fetched_at").defaultNow(),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [
    uniqueIndex("parliamentarian_acts_member_external_action_unique").on(
      table.parliamentarianId,
      table.externalId,
      table.action,
    ),
    index("parliamentarian_acts_member_idx").on(table.parliamentarianId),
  ],
);

export const parliamentarianComments = pgTable(
  "parliamentarian_comments",
  {
    id: serial("id").primaryKey(),
    parliamentarianId: integer("parliamentarian_id")
      .notNull()
      .references(() => parliamentarians.id),
    userId: varchar("user_id").notNull().references(() => users.id),
    parentCommentId: integer("parent_comment_id").references(
      (): AnyPgColumn => parliamentarianComments.id,
      { onDelete: "cascade" },
    ),
    body: text("body").notNull(),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => [
    index("parliamentarian_comments_member_idx").on(table.parliamentarianId),
    index("parliamentarian_comments_created_idx").on(table.createdAt),
    index("parliamentarian_comments_parent_idx").on(table.parentCommentId),
  ],
);

export const parliamentarianCommentVotes = pgTable(
  "parliamentarian_comment_votes",
  {
    id: serial("id").primaryKey(),
    commentId: integer("comment_id")
      .notNull()
      .references(() => parliamentarianComments.id),
    userId: varchar("user_id").notNull().references(() => users.id),
    value: varchar("value").notNull(), // approve | disapprove
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => [
    uniqueIndex("parliamentarian_comment_votes_comment_user_unique").on(
      table.commentId,
      table.userId,
    ),
    index("parliamentarian_comment_votes_comment_idx").on(table.commentId),
  ],
);

export const citizenProposals = pgTable(
  "citizen_proposals",
  {
    id: serial("id").primaryKey(),
    authorId: varchar("author_id").notNull().references(() => users.id),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    body: text("body").notNull(),
    category: varchar("category").notNull(),
    status: varchar("status").notNull().default("published"), // published | archived
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
    publishedAt: timestamp("published_at").defaultNow(),
  },
  (table) => [
    index("citizen_proposals_author_idx").on(table.authorId),
    index("citizen_proposals_created_idx").on(table.createdAt),
  ],
);

export const citizenProposalVotes = pgTable(
  "citizen_proposal_votes",
  {
    id: serial("id").primaryKey(),
    proposalId: integer("proposal_id")
      .notNull()
      .references(() => citizenProposals.id),
    userId: varchar("user_id").notNull().references(() => users.id),
    voteType: varchar("vote_type").notNull(), // approve | reject | abstain
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => [
    uniqueIndex("citizen_proposal_votes_proposal_user_unique").on(
      table.proposalId,
      table.userId,
    ),
    index("citizen_proposal_votes_proposal_idx").on(table.proposalId),
  ],
);

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
});

export const insertProposalSchema = createInsertSchema(proposals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVoteSchema = createInsertSchema(votes).omit({
  id: true,
  createdAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export const insertQuizAttemptSchema = createInsertSchema(quizAttempts).omit({
  id: true,
  createdAt: true,
});

export const insertBillQuizAttemptSchema = createInsertSchema(billQuizAttempts).omit({
  id: true,
  createdAt: true,
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Proposal = typeof proposals.$inferSelect;
export type InsertProposal = z.infer<typeof insertProposalSchema>;
export type UserProgress = typeof userProgress.$inferSelect;
export type Vote = typeof votes.$inferSelect;
export type InsertVote = z.infer<typeof insertVoteSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type QuizQuestion = typeof quizQuestions.$inferSelect;
export type QuizAttempt = typeof quizAttempts.$inferSelect;
export type InsertQuizAttempt = z.infer<typeof insertQuizAttemptSchema>;
export type BillProgress = typeof billProgress.$inferSelect;
export type BillChatMessage = typeof billChatMessages.$inferSelect;
export type BillQuizQuestion = typeof billQuizQuestions.$inferSelect;
export type BillQuizAttempt = typeof billQuizAttempts.$inferSelect;
export type InsertBillQuizAttempt = z.infer<typeof insertBillQuizAttemptSchema>;
export type BillVote = typeof billVotes.$inferSelect;
export type BillVoteReceipt = typeof billVoteReceipts.$inferSelect;
export type BillStatusHistory = typeof billStatusHistory.$inferSelect;
export type LocalCredential = typeof localCredentials.$inferSelect;
export type InsertLocalCredential = typeof localCredentials.$inferInsert;
export type Bill = typeof bills.$inferSelect;
export type InsertBill = typeof bills.$inferInsert;
export type Parliamentarian = typeof parliamentarians.$inferSelect;
export type InsertParliamentarian = typeof parliamentarians.$inferInsert;
export type ParliamentarianAct = typeof parliamentarianActs.$inferSelect;
export type InsertParliamentarianAct = typeof parliamentarianActs.$inferInsert;
export type ParliamentarianComment = typeof parliamentarianComments.$inferSelect;
export type ParliamentarianCommentVote = typeof parliamentarianCommentVotes.$inferSelect;
export type CitizenProposal = typeof citizenProposals.$inferSelect;
export type InsertCitizenProposal = typeof citizenProposals.$inferInsert;
export type CitizenProposalVote = typeof citizenProposalVotes.$inferSelect;
