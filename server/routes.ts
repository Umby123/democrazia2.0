import type { Express } from "express";
import { createHmac } from "crypto";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, requireAuth } from "./auth";
import { generateAIResponse, generateBillAIResponse, generateBillQuizQuestions } from "./openai";
import { ensureBillText } from "./bills/text";
import { ensureParliamentarianActs } from "./parliamentarians/acts";
import { CAMERA_LICENSE, SENATO_LICENSE } from "./parliamentarians/parse";
import { insertProposalSchema, insertVoteSchema, insertChatMessageSchema, insertQuizAttemptSchema, insertBillQuizAttemptSchema } from "@shared/schema";
import { BILL_STATUS_CATEGORIES, BILL_DATE_RANGES, BILL_SORT_OPTIONS } from "@shared/bill-filters";
import { computeQuizResult } from "@shared/quiz";
import { publicDisplayName } from "@shared/display-name";
import {
  CITIZEN_PROPOSAL_DISCLAIMER,
  canVoteOnCitizenProposal,
  validateCitizenProposalInput,
} from "@shared/citizen-proposals";
import {
  authorizeParliamentarianCommentDeletion,
  resolveBillVoteGate,
  billVoteGateStatus,
  BILL_VOTE_GATE_MESSAGES,
} from "@shared/comment-moderation";

function getVoteHashSecret() {
  const secret = process.env.VOTE_HASH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("VOTE_HASH_SECRET or JWT_SECRET must be set");
  }
  return secret;
}

function createVoterHash(userId: string) {
  const secret = getVoteHashSecret();
  return createHmac("sha256", secret).update(userId).digest("hex");
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', requireAuth, (req: any, res) => {
    res.json(req.user);
  });

  // Proposal routes
  app.get('/api/proposals', requireAuth, async (req, res) => {
    try {
      const proposals = await storage.getProposals();
      res.json(proposals);
    } catch (error) {
      console.error("Error fetching proposals:", error);
      res.status(500).json({ message: "Failed to fetch proposals" });
    }
  });

  app.get('/api/proposals/important', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const limit = typeof req.query.limit === "string" ? parseInt(req.query.limit, 10) : undefined;
      const offset = typeof req.query.offset === "string" ? parseInt(req.query.offset, 10) : undefined;
      const result = await storage.getImportantProposals(
        userId,
        Number.isFinite(limit) ? limit : 3,
        Number.isFinite(offset) ? offset : 0,
      );
      res.json({
        items: result.items,
        total: result.total,
        limit: Number.isFinite(limit) ? limit : undefined,
        offset: Number.isFinite(offset) ? offset : undefined,
      });
    } catch (error) {
      console.error("Error fetching important proposals:", error);
      res.status(500).json({ message: "Failed to fetch proposals" });
    }
  });

  // Bills routes
  app.get('/api/bills', requireAuth, async (req, res) => {
    try {
      const type = typeof req.query.type === "string" ? req.query.type : undefined;
      const source = typeof req.query.source === "string" ? req.query.source : undefined;
      const status = typeof req.query.status === "string" ? req.query.status : undefined;
      const limit = typeof req.query.limit === "string" ? parseInt(req.query.limit, 10) : undefined;
      const offset = typeof req.query.offset === "string" ? parseInt(req.query.offset, 10) : undefined;
      const statusCategoryParam = typeof req.query.statusCategory === "string" ? req.query.statusCategory : undefined;
      const allowedStatusIds = new Set(BILL_STATUS_CATEGORIES.map((category) => category.id));
      const statusCategories = statusCategoryParam
        ? statusCategoryParam
            .split(",")
            .map((value) => value.trim())
            .filter((value) => allowedStatusIds.has(value as any))
        : undefined;
      const dateRangeParam = typeof req.query.date === "string" ? req.query.date : undefined;
      const allowedDates = new Set(BILL_DATE_RANGES.map((range) => range.value));
      const dateRange = dateRangeParam && allowedDates.has(dateRangeParam as any)
        ? dateRangeParam
        : undefined;
      const sortParam = typeof req.query.sort === "string" ? req.query.sort : undefined;
      const allowedSort = new Set(BILL_SORT_OPTIONS.map((option) => option.value));
      const sort = sortParam && allowedSort.has(sortParam as any)
        ? sortParam
        : undefined;
      const search = typeof req.query.search === "string" ? req.query.search : undefined;

      const result = await storage.getBills({
        type,
        source,
        activeOnly: status === "active",
        limit: Number.isFinite(limit) ? limit : undefined,
        offset: Number.isFinite(offset) ? offset : undefined,
        statusCategories: statusCategories as any,
        dateRange: dateRange as any,
        sort: sort as any,
        search,
      });
      res.json({
        items: result.items,
        total: result.total,
        limit: Number.isFinite(limit) ? limit : undefined,
        offset: Number.isFinite(offset) ? offset : undefined,
      });
    } catch (error) {
      console.error("Error fetching bills:", error);
      res.status(500).json({ message: "Failed to fetch bills" });
    }
  });

  app.get('/api/bills/:id', requireAuth, async (req, res) => {
    try {
      const billId = parseInt(req.params.id);
      const bill = await storage.getBill(billId);
      if (!bill) {
        return res.status(404).json({ message: "Bill not found" });
      }
      res.json(bill);
    } catch (error) {
      console.error("Error fetching bill:", error);
      res.status(500).json({ message: "Failed to fetch bill" });
    }
  });

  app.get('/api/bills/:id/progress', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const billId = parseInt(req.params.id);
      const progress = await storage.getBillProgress(userId, billId);
      const receipt = await storage.getBillVoteReceipt(userId, billId);
      const hasVoted = Boolean(receipt);

      res.json({
        ...(progress || {
          userId,
          billId,
          hasCompletedChat: false,
          hasPassedQuiz: false,
          canVote: false,
        }),
        hasVoted,
      });
    } catch (error) {
      console.error("Error fetching bill progress:", error);
      res.status(500).json({ message: "Failed to fetch bill progress" });
    }
  });

  app.patch('/api/bills/:id/progress', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const billId = parseInt(req.params.id);

      // Only the chat milestone can be raised by the client. Quiz completion and
      // voting rights are derived on the server from stored attempts.
      const updates: { hasCompletedChat?: boolean } = {};
      if (typeof req.body?.hasCompletedChat === "boolean") {
        updates.hasCompletedChat = req.body.hasCompletedChat;
      }

      let progress = await storage.updateBillProgress(userId, billId, updates);

      if (progress.hasPassedQuiz && !progress.canVote) {
        progress = await storage.updateBillProgress(userId, billId, { canVote: true });
      }

      res.json(progress);
    } catch (error) {
      console.error("Error updating bill progress:", error);
      res.status(500).json({ message: "Failed to update bill progress" });
    }
  });

  app.get('/api/bills/:id/chat', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const billId = parseInt(req.params.id);
      const messages = await storage.getBillChatMessages(userId, billId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching bill chat messages:", error);
      res.status(500).json({ message: "Failed to fetch bill chat messages" });
    }
  });

  app.post('/api/bills/:id/chat', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const billId = parseInt(req.params.id);
      const message = typeof req.body?.message === "string" ? req.body.message : "";

      if (!message.trim()) {
        return res.status(400).json({ message: "Message is required" });
      }

      const bill = await storage.getBill(billId);
      if (!bill) {
        return res.status(404).json({ message: "Bill not found" });
      }

      const text = await ensureBillText(billId);
      if (!text) {
        return res.status(422).json({ message: "Testo di legge non disponibile, impossibile procedere." });
      }
      const refreshedBill = await storage.getBill(billId);

      await storage.createBillChatMessage({
        userId,
        billId,
        message,
        response: null,
        isAiResponse: false,
      });

      const aiResponse = await generateBillAIResponse(message, refreshedBill ?? bill);

      const aiMessage = await storage.createBillChatMessage({
        userId,
        billId,
        message: aiResponse,
        response: null,
        isAiResponse: true,
      });

      res.json(aiMessage);
    } catch (error) {
      console.error("Error processing bill chat message:", error);
      res.status(500).json({ message: "Failed to process message" });
    }
  });

  app.get('/api/bills/:id/quiz', requireAuth, async (req, res) => {
    try {
      const billId = parseInt(req.params.id);
      const baseBill = await storage.getBill(billId);
      if (!baseBill) {
        return res.status(404).json({ message: "Bill not found" });
      }
      let questions = await storage.getBillQuizQuestions(billId);
      if (!questions.length) {
        const text = await ensureBillText(billId);
        if (!text) {
          return res.status(422).json({ message: "Testo di legge non disponibile, impossibile procedere." });
        }
        const refreshed = await storage.getBill(billId);
        const generated = await generateBillQuizQuestions(refreshed ?? baseBill);
        if (generated.length) {
          questions = await storage.createBillQuizQuestions(
            generated.map((question) => ({
              billId,
              question: question.question,
              options: question.options,
              correctAnswer: question.correctAnswer,
              explanation: question.explanation,
            })),
          );
        }
      }
      res.json(questions.map(({ correctAnswer: _correctAnswer, explanation: _explanation, ...question }) => question));
    } catch (error) {
      console.error("Error fetching bill quiz questions:", error);
      res.status(500).json({ message: "Failed to fetch bill quiz questions" });
    }
  });

  app.post('/api/bills/:id/quiz/attempt', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const billId = parseInt(req.params.id, 10);
      if (!Number.isFinite(billId)) {
        return res.status(400).json({ message: "Invalid bill id" });
      }

      const questions = await storage.getBillQuizQuestions(billId);
      if (!questions.length) {
        return res.status(409).json({ message: "Quiz non disponibile: genera prima le domande." });
      }

      // score and passed are always derived from stored questions; client values
      // are ignored so the educational gate cannot be forged.
      const result = computeQuizResult(questions, req.body?.answers);
      const attemptData = insertBillQuizAttemptSchema.parse({
        userId,
        billId,
        answers: req.body?.answers,
        score: result.score,
        passed: result.passed,
      });

      const attempt = await storage.createBillQuizAttempt(attemptData);

      if (attempt.passed) {
        await storage.updateBillProgress(userId, billId, { hasPassedQuiz: true, canVote: true });
      }

      res.json({ ...attempt, total: result.total });
    } catch (error) {
      console.error("Error creating bill quiz attempt:", error);
      res.status(500).json({ message: "Failed to create bill quiz attempt" });
    }
  });

  app.post('/api/bills/:id/votes', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const billId = parseInt(req.params.id);
      const voteType = typeof req.body?.voteType === "string" ? req.body.voteType : "";
      const region = typeof req.body?.region === "string" ? req.body.region : undefined;

      const progress = await storage.getBillProgress(userId, billId);
      const voterHash = createVoterHash(userId);
      const existingVote = await storage.getBillVoteByHash(billId, voterHash);

      const gate = resolveBillVoteGate({
        voteType,
        canVote: progress?.canVote,
        alreadyVoted: Boolean(existingVote),
      });
      if (gate !== "ok") {
        return res.status(billVoteGateStatus(gate)).json({ message: BILL_VOTE_GATE_MESSAGES[gate] });
      }

      const vote = await storage.createBillVote({
        billId,
        voterHash,
        voteType,
        region,
      });

      await storage.createBillVoteReceipt({
        userId,
        billId,
        voteType,
      });

      res.json(vote);
    } catch (error) {
      console.error("Error creating bill vote:", error);
      res.status(500).json({ message: "Failed to create bill vote" });
    }
  });

  app.get('/api/bills/:id/votes/statistics', requireAuth, async (req, res) => {
    try {
      const billId = parseInt(req.params.id);
      const stats = await storage.getBillVoteStatistics(billId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching bill vote statistics:", error);
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  // Parliamentarian routes
  app.get('/api/parliamentarians', requireAuth, async (req, res) => {
    try {
      const chamberParam = typeof req.query.chamber === "string" ? req.query.chamber.toLowerCase() : undefined;
      const chamber = chamberParam === "camera" || chamberParam === "senato" ? chamberParam : undefined;
      const search = typeof req.query.search === "string" ? req.query.search : undefined;
      const limit = typeof req.query.limit === "string" ? parseInt(req.query.limit, 10) : undefined;
      const offset = typeof req.query.offset === "string" ? parseInt(req.query.offset, 10) : undefined;

      const result = await storage.getParliamentarians({
        chamber,
        search,
        limit: Number.isFinite(limit) ? limit : undefined,
        offset: Number.isFinite(offset) ? offset : undefined,
      });

      res.json({
        items: result.items,
        total: result.total,
        limit: Number.isFinite(limit) ? limit : undefined,
        offset: Number.isFinite(offset) ? offset : undefined,
      });
    } catch (error) {
      console.error("Error fetching parliamentarians:", error);
      res.status(500).json({ message: "Failed to fetch parliamentarians" });
    }
  });

  app.get('/api/parliamentarians/:id', requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid parliamentarian id" });
      }

      const parliamentarian = await storage.getParliamentarian(id);
      if (!parliamentarian) {
        return res.status(404).json({ message: "Parliamentarian not found" });
      }

      res.json(parliamentarian);
    } catch (error) {
      console.error("Error fetching parliamentarian:", error);
      res.status(500).json({ message: "Failed to fetch parliamentarian" });
    }
  });

  app.get('/api/parliamentarians/:id/acts', requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid parliamentarian id" });
      }

      const member = await storage.getParliamentarian(id);
      if (!member) {
        return res.status(404).json({ message: "Parliamentarian not found" });
      }

      const result = await ensureParliamentarianActs(member);
      res.json({
        items: result.items,
        unavailable: result.unavailable,
        reason: result.reason ?? null,
        source: member.source,
        license: member.source === "CAMERA" ? CAMERA_LICENSE : SENATO_LICENSE,
        updatedAt: member.actsSyncedAt,
      });
    } catch (error) {
      console.error("Error fetching parliamentarian acts:", error);
      res.status(500).json({ message: "Failed to fetch parliamentarian acts" });
    }
  });

  // Public comments on a parliamentarian (no replies)
  app.get('/api/parliamentarians/:id/comments', requireAuth, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      const userId = (req.user as { id: string }).id;
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid parliamentarian id" });
      }

      const member = await storage.getParliamentarian(id);
      if (!member) {
        return res.status(404).json({ message: "Parliamentarian not found" });
      }

      const comments = await storage.getParliamentarianComments(id, userId);
      res.json({ items: comments });
    } catch (error) {
      console.error("Error fetching parliamentarian comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  app.post('/api/parliamentarians/:id/comments', requireAuth, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      const userId = (req.user as { id: string }).id;
      const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";

      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid parliamentarian id" });
      }
      if (body.length < 2 || body.length > 2000) {
        return res.status(400).json({ message: "Il commento deve avere tra 2 e 2000 caratteri." });
      }

      let parentCommentId: number | null = null;
      const rawParent = req.body?.parentCommentId;
      if (rawParent !== undefined && rawParent !== null && rawParent !== "") {
        const parsedParent = typeof rawParent === "number"
          ? rawParent
          : Number.parseInt(String(rawParent), 10);
        if (!Number.isInteger(parsedParent) || parsedParent <= 0) {
          return res.status(400).json({ message: "Commento padre non valido." });
        }

        const parent = await storage.getParliamentarianComment(parsedParent);
        if (!parent || parent.parliamentarianId !== id) {
          return res.status(400).json({ message: "Il commento padre non appartiene a questo parlamentare." });
        }
        if (parent.parentCommentId !== null) {
          return res.status(400).json({ message: "Le risposte annidate non sono consentite." });
        }
        parentCommentId = parsedParent;
      }

      const member = await storage.getParliamentarian(id);
      if (!member) {
        return res.status(404).json({ message: "Parliamentarian not found" });
      }

      // userId always comes from the authenticated session, never from the body.
      const comment = await storage.createParliamentarianComment(
        id,
        userId,
        body,
        parentCommentId,
      );
      res.status(201).json(comment);
    } catch (error) {
      console.error("Error creating parliamentarian comment:", error);
      res.status(500).json({ message: "Failed to create comment" });
    }
  });

  app.post('/api/parliamentarian-comments/:id/vote', requireAuth, async (req: any, res) => {
    try {
      const commentId = parseInt(req.params.id, 10);
      const userId = (req.user as { id: string }).id;
      const value = typeof req.body?.value === "string" ? req.body.value : "";

      if (!Number.isFinite(commentId)) {
        return res.status(400).json({ message: "Invalid comment id" });
      }
      if (value !== "approve" && value !== "disapprove") {
        return res.status(400).json({ message: "Reazione non valida." });
      }

      const comment = await storage.getParliamentarianComment(commentId);
      if (!comment) {
        return res.status(404).json({ message: "Comment not found" });
      }

      const updated = await storage.upsertParliamentarianCommentVote(commentId, userId, value);
      res.json(updated);
    } catch (error) {
      console.error("Error voting on parliamentarian comment:", error);
      res.status(500).json({ message: "Failed to save reaction" });
    }
  });

  app.delete('/api/parliamentarian-comments/:id/vote', requireAuth, async (req: any, res) => {
    try {
      const commentId = parseInt(req.params.id, 10);
      const userId = (req.user as { id: string }).id;

      if (!Number.isFinite(commentId)) {
        return res.status(400).json({ message: "Invalid comment id" });
      }

      const comment = await storage.getParliamentarianComment(commentId);
      if (!comment) {
        return res.status(404).json({ message: "Comment not found" });
      }

      const updated = await storage.deleteParliamentarianCommentVote(commentId, userId);
      res.json(updated);
    } catch (error) {
      console.error("Error removing parliamentarian comment reaction:", error);
      res.status(500).json({ message: "Failed to remove reaction" });
    }
  });

  app.delete('/api/parliamentarian-comments/:id', requireAuth, async (req: any, res) => {
    try {
      const commentId = parseInt(req.params.id, 10);
      const userId = (req.user as { id: string }).id;

      if (!Number.isFinite(commentId)) {
        return res.status(400).json({ message: "Invalid comment id" });
      }

      const comment = await storage.getParliamentarianComment(commentId);
      const auth = authorizeParliamentarianCommentDeletion(
        comment ? { userId: comment.userId } : undefined,
        userId,
      );
      if (auth === "not-found") {
        return res.status(404).json({ message: "Comment not found" });
      }
      if (auth === "forbidden") {
        return res.status(403).json({ message: "Puoi eliminare solo i tuoi commenti." });
      }

      await storage.deleteParliamentarianComment(commentId, userId);
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting parliamentarian comment:", error);
      res.status(500).json({ message: "Failed to delete comment" });
    }
  });

  // Citizen proposals routes
  app.get('/api/citizen-proposals', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const sortParam = typeof req.query.sort === "string" ? req.query.sort : undefined;
      const sort = sortParam === "recent" ? "recent" : "popular";
      const limit = typeof req.query.limit === "string" ? parseInt(req.query.limit, 10) : undefined;
      const offset = typeof req.query.offset === "string" ? parseInt(req.query.offset, 10) : undefined;

      const result = await storage.getCitizenProposals({
        sort,
        limit: Number.isFinite(limit) ? limit : undefined,
        offset: Number.isFinite(offset) ? offset : undefined,
        viewerId: userId,
      });

      res.json({
        items: result.items,
        total: result.total,
        threshold: result.threshold,
        disclaimer: CITIZEN_PROPOSAL_DISCLAIMER,
        limit: Number.isFinite(limit) ? limit : undefined,
        offset: Number.isFinite(offset) ? offset : undefined,
      });
    } catch (error) {
      console.error("Error fetching citizen proposals:", error);
      res.status(500).json({ message: "Failed to fetch citizen proposals" });
    }
  });

  app.post('/api/citizen-proposals', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const validation = validateCitizenProposalInput(req.body);
      if (!validation.ok) {
        return res.status(400).json({ message: "Dati proposta non validi.", errors: validation.errors });
      }

      // authorId always comes from the session, never from the request body.
      const proposal = await storage.createCitizenProposal({
        authorId: userId,
        ...validation.value,
      });
      res.status(201).json({ proposal, disclaimer: CITIZEN_PROPOSAL_DISCLAIMER });
    } catch (error) {
      console.error("Error creating citizen proposal:", error);
      res.status(500).json({ message: "Failed to create citizen proposal" });
    }
  });

  app.get('/api/citizen-proposals/:id', requireAuth, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      const userId = (req.user as { id: string }).id;
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid citizen proposal id" });
      }

      const proposal = await storage.getCitizenProposal(id, userId);
      if (!proposal) {
        return res.status(404).json({ message: "Citizen proposal not found" });
      }

      res.json({ ...proposal, disclaimer: CITIZEN_PROPOSAL_DISCLAIMER });
    } catch (error) {
      console.error("Error fetching citizen proposal:", error);
      res.status(500).json({ message: "Failed to fetch citizen proposal" });
    }
  });

  app.post('/api/citizen-proposals/:id/votes', requireAuth, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      const userId = (req.user as { id: string }).id;
      const voteType = typeof req.body?.voteType === "string" ? req.body.voteType : "";

      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid citizen proposal id" });
      }
      if (!["approve", "reject", "abstain"].includes(voteType)) {
        return res.status(400).json({ message: "Voto non valido." });
      }

      const existing = await storage.getCitizenProposal(id, userId);
      if (!existing || existing.proposal.status !== "published") {
        return res.status(404).json({ message: "Citizen proposal not found" });
      }
      if (!canVoteOnCitizenProposal(existing.proposal.authorId, userId)) {
        return res.status(403).json({ message: "Non puoi votare una tua proposta." });
      }

      await storage.upsertCitizenProposalVote(id, userId, voteType as "approve" | "reject" | "abstain");
      const updated = await storage.getCitizenProposal(id, userId);
      res.json({ ...updated, disclaimer: CITIZEN_PROPOSAL_DISCLAIMER });
    } catch (error) {
      console.error("Error voting on citizen proposal:", error);
      res.status(500).json({ message: "Failed to save citizen proposal vote" });
    }
  });

  app.delete('/api/citizen-proposals/:id/votes', requireAuth, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      const userId = (req.user as { id: string }).id;

      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid citizen proposal id" });
      }

      const existing = await storage.getCitizenProposal(id, userId);
      if (!existing) {
        return res.status(404).json({ message: "Citizen proposal not found" });
      }

      await storage.deleteCitizenProposalVote(id, userId);
      const updated = await storage.getCitizenProposal(id, userId);
      res.json({ ...updated, disclaimer: CITIZEN_PROPOSAL_DISCLAIMER });
    } catch (error) {
      console.error("Error removing citizen proposal vote:", error);
      res.status(500).json({ message: "Failed to remove citizen proposal vote" });
    }
  });

  // Citizen want routes
  app.get('/api/citizens/want', requireAuth, async (req, res) => {
    try {
      const limit = typeof req.query.limit === "string" ? parseInt(req.query.limit, 10) : undefined;
      const items = await storage.getCitizenWantedBills(Number.isFinite(limit) ? limit : 5);

      res.json({ items, generatedAt: new Date().toISOString() });
    } catch (error) {
      console.error("Error fetching citizen want ranking:", error);
      res.status(500).json({ message: "Failed to fetch citizen want ranking" });
    }
  });

  app.get('/api/proposals/:id', requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const proposal = await storage.getProposal(id);
      if (!proposal) {
        return res.status(404).json({ message: "Proposal not found" });
      }
      res.json(proposal);
    } catch (error) {
      console.error("Error fetching proposal:", error);
      res.status(500).json({ message: "Failed to fetch proposal" });
    }
  });

  app.post('/api/proposals', requireAuth, async (req: any, res) => {
    try {
      // Author and status are derived server-side: a client cannot impersonate
      // another author or publish itself as an already approved proposal.
      const proposalData = insertProposalSchema.parse({
        ...req.body,
        author: publicDisplayName(req.user),
        status: "active",
        submissionDate: new Date(),
      });
      const proposal = await storage.createProposal(proposalData);
      res.status(201).json(proposal);
    } catch (error) {
      console.error("Error creating proposal:", error);
      res.status(500).json({ message: "Failed to create proposal" });
    }
  });

  // User progress routes
  app.get('/api/progress/:proposalId', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const proposalId = parseInt(req.params.proposalId);
      const progress = await storage.getUserProgress(userId, proposalId);
      const existingVote = await storage.getUserVote(userId, proposalId);
      const hasVoted = Boolean(existingVote);

      res.json({
        ...(progress || {
          userId,
          proposalId,
          hasReadFullText: false,
          hasWatchedVideo: false,
          hasCompletedChat: false,
          hasPassedQuiz: false,
          canVote: false,
        }),
        hasVoted,
      });
    } catch (error) {
      console.error("Error fetching progress:", error);
      res.status(500).json({ message: "Failed to fetch progress" });
    }
  });

  app.patch('/api/progress/:proposalId', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const proposalId = parseInt(req.params.proposalId);

      // Milestones settable by the client. hasPassedQuiz is written only by the
      // quiz endpoint and canVote is always recomputed here.
      const updates: Partial<{ hasReadFullText: boolean; hasWatchedVideo: boolean; hasCompletedChat: boolean }> = {};
      for (const key of ["hasReadFullText", "hasWatchedVideo", "hasCompletedChat"] as const) {
        if (typeof req.body?.[key] === "boolean") {
          updates[key] = req.body[key];
        }
      }

      let progress = await storage.updateUserProgress(userId, proposalId, updates);

      if (progress.hasReadFullText && progress.hasWatchedVideo &&
          progress.hasCompletedChat && progress.hasPassedQuiz && !progress.canVote) {
        progress = await storage.updateUserProgress(userId, proposalId, { canVote: true });
      }

      res.json(progress);
    } catch (error) {
      console.error("Error updating progress:", error);
      res.status(500).json({ message: "Failed to update progress" });
    }
  });

  // Vote routes
  app.post('/api/votes', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const voteData = insertVoteSchema.parse({ ...req.body, userId });
      
      // Check if user can vote
      const progress = await storage.getUserProgress(userId, voteData.proposalId);
      if (!progress?.canVote) {
        return res.status(403).json({ message: "Complete educational pathway first" });
      }
      
      // Check if user already voted
      const existingVote = await storage.getUserVote(userId, voteData.proposalId);
      if (existingVote) {
        return res.status(409).json({ message: "Already voted on this proposal" });
      }
      
      const vote = await storage.createVote(voteData);
      res.json(vote);
    } catch (error) {
      console.error("Error creating vote:", error);
      res.status(500).json({ message: "Failed to create vote" });
    }
  });

  app.get('/api/votes/statistics/:proposalId', requireAuth, async (req, res) => {
    try {
      const proposalId = parseInt(req.params.proposalId);
      const stats = await storage.getVoteStatistics(proposalId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching vote statistics:", error);
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  app.get('/api/votes/regional/:proposalId', requireAuth, async (req, res) => {
    try {
      const proposalId = parseInt(req.params.proposalId);
      const stats = await storage.getRegionalStatistics(proposalId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching regional statistics:", error);
      res.status(500).json({ message: "Failed to fetch regional statistics" });
    }
  });

  // Chat routes
  app.get('/api/chat/:proposalId', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const proposalId = parseInt(req.params.proposalId);
      const messages = await storage.getChatMessages(userId, proposalId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching chat messages:", error);
      res.status(500).json({ message: "Failed to fetch chat messages" });
    }
  });

  app.post('/api/chat/:proposalId', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const proposalId = parseInt(req.params.proposalId);
      const { message } = req.body;
      
      // Get proposal for context
      const proposal = await storage.getProposal(proposalId);
      if (!proposal) {
        return res.status(404).json({ message: "Proposal not found" });
      }
      
      // Save user message
      await storage.createChatMessage({
        userId,
        proposalId,
        message,
        isAiResponse: false,
      });
      
      // Generate AI response
      const aiResponse = await generateAIResponse(message, proposal);
      
      // Save AI response
      const aiMessage = await storage.createChatMessage({
        userId,
        proposalId,
        message: aiResponse,
        isAiResponse: true,
      });
      
      res.json(aiMessage);
    } catch (error) {
      console.error("Error processing chat message:", error);
      res.status(500).json({ message: "Failed to process message" });
    }
  });

  // Quiz routes
  app.get('/api/quiz/:proposalId', requireAuth, async (req, res) => {
    try {
      const proposalId = parseInt(req.params.proposalId);
      const questions = await storage.getQuizQuestions(proposalId);
      res.json(questions.map(({ correctAnswer: _correctAnswer, explanation: _explanation, ...question }) => question));
    } catch (error) {
      console.error("Error fetching quiz questions:", error);
      res.status(500).json({ message: "Failed to fetch quiz questions" });
    }
  });

  app.post('/api/quiz/:proposalId/attempt', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const proposalId = parseInt(req.params.proposalId, 10);
      if (!Number.isFinite(proposalId)) {
        return res.status(400).json({ message: "Invalid proposal id" });
      }

      const questions = await storage.getQuizQuestions(proposalId);
      if (!questions.length) {
        return res.status(409).json({ message: "Quiz non disponibile per questa proposta." });
      }

      const result = computeQuizResult(questions, req.body?.answers);
      const attemptData = insertQuizAttemptSchema.parse({
        userId,
        proposalId,
        answers: req.body?.answers,
        score: result.score,
        passed: result.passed,
      });

      const attempt = await storage.createQuizAttempt(attemptData);

      // Update progress if passed
      if (attempt.passed) {
        await storage.updateUserProgress(userId, proposalId, { hasPassedQuiz: true });
      }

      res.json({ ...attempt, total: result.total });
    } catch (error) {
      console.error("Error creating quiz attempt:", error);
      res.status(500).json({ message: "Failed to create quiz attempt" });
    }
  });

  // Statistics routes
  app.get('/api/statistics/overview', requireAuth, async (req, res) => {
    try {
      const stats = await storage.getOverallStatistics();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching overview statistics:", error);
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  app.get('/api/statistics/user', requireAuth, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const stats = await storage.getUserStatistics(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching user statistics:", error);
      res.status(500).json({ message: "Failed to fetch user statistics" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    console.log('WebSocket client connected');

    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message);
        // Handle WebSocket messages for real-time features
        console.log('Received WebSocket message:', data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });

    // Send periodic updates
    const interval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));
      }
    }, 30000);

    ws.on('close', () => {
      clearInterval(interval);
    });
  });

  return httpServer;
}
