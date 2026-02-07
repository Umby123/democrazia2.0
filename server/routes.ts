import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./auth";
import { generateAIResponse } from "./openai";
import { insertProposalSchema, insertVoteSchema, insertChatMessageSchema, insertQuizAttemptSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Proposal routes
  app.get('/api/proposals', isAuthenticated, async (req, res) => {
    try {
      const proposals = await storage.getProposals();
      res.json(proposals);
    } catch (error) {
      console.error("Error fetching proposals:", error);
      res.status(500).json({ message: "Failed to fetch proposals" });
    }
  });

  app.get('/api/proposals/:id', isAuthenticated, async (req, res) => {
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

  app.post('/api/proposals', isAuthenticated, async (req, res) => {
    try {
      const proposalData = insertProposalSchema.parse(req.body);
      const proposal = await storage.createProposal(proposalData);
      res.json(proposal);
    } catch (error) {
      console.error("Error creating proposal:", error);
      res.status(500).json({ message: "Failed to create proposal" });
    }
  });

  // User progress routes
  app.get('/api/progress/:proposalId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const proposalId = parseInt(req.params.proposalId);
      const progress = await storage.getUserProgress(userId, proposalId);
      res.json(progress || {
        userId,
        proposalId,
        hasReadFullText: false,
        hasWatchedVideo: false,
        hasCompletedChat: false,
        hasPassedQuiz: false,
        canVote: false,
      });
    } catch (error) {
      console.error("Error fetching progress:", error);
      res.status(500).json({ message: "Failed to fetch progress" });
    }
  });

  app.patch('/api/progress/:proposalId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const proposalId = parseInt(req.params.proposalId);
      const updates = req.body;
      
      const progress = await storage.updateUserProgress(userId, proposalId, updates);
      
      // Check if user can now vote
      if (progress.hasReadFullText && progress.hasWatchedVideo && 
          progress.hasCompletedChat && progress.hasPassedQuiz && !progress.canVote) {
        await storage.updateUserProgress(userId, proposalId, { canVote: true });
      }
      
      res.json(progress);
    } catch (error) {
      console.error("Error updating progress:", error);
      res.status(500).json({ message: "Failed to update progress" });
    }
  });

  // Vote routes
  app.post('/api/votes', isAuthenticated, async (req: any, res) => {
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

  app.get('/api/votes/statistics/:proposalId', isAuthenticated, async (req, res) => {
    try {
      const proposalId = parseInt(req.params.proposalId);
      const stats = await storage.getVoteStatistics(proposalId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching vote statistics:", error);
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  app.get('/api/votes/regional/:proposalId', isAuthenticated, async (req, res) => {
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
  app.get('/api/chat/:proposalId', isAuthenticated, async (req: any, res) => {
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

  app.post('/api/chat/:proposalId', isAuthenticated, async (req: any, res) => {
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
  app.get('/api/quiz/:proposalId', isAuthenticated, async (req, res) => {
    try {
      const proposalId = parseInt(req.params.proposalId);
      const questions = await storage.getQuizQuestions(proposalId);
      res.json(questions);
    } catch (error) {
      console.error("Error fetching quiz questions:", error);
      res.status(500).json({ message: "Failed to fetch quiz questions" });
    }
  });

  app.post('/api/quiz/:proposalId/attempt', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.user as { id: string }).id;
      const proposalId = parseInt(req.params.proposalId);
      const attemptData = insertQuizAttemptSchema.parse({ ...req.body, userId, proposalId });
      
      const attempt = await storage.createQuizAttempt(attemptData);
      
      // Update progress if passed
      if (attempt.passed) {
        await storage.updateUserProgress(userId, proposalId, { hasPassedQuiz: true });
      }
      
      res.json(attempt);
    } catch (error) {
      console.error("Error creating quiz attempt:", error);
      res.status(500).json({ message: "Failed to create quiz attempt" });
    }
  });

  // Statistics routes
  app.get('/api/statistics/overview', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getOverallStatistics();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching overview statistics:", error);
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  app.get('/api/statistics/user', isAuthenticated, async (req: any, res) => {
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
