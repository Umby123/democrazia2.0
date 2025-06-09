import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Check, FileText, Video, Bot, HelpCircle, Lock, Eye, EyeOff } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import QuizInterface from "./quiz-interface";
import type { Proposal, UserProgress } from "@shared/schema";

interface EducationalProgressProps {
  proposal: Proposal;
  progress?: UserProgress | null;
}

export default function EducationalProgress({ proposal, progress }: EducationalProgressProps) {
  const [showFullText, setShowFullText] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateProgressMutation = useMutation({
    mutationFn: async (updates: Partial<UserProgress>) => {
      await apiRequest("PATCH", `/api/progress/${proposal.id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progress", proposal.id] });
    },
    onError: (error) => {
      toast({
        title: "Errore",
        description: "Impossibile aggiornare il progresso",
        variant: "destructive",
      });
    },
  });

  const handleMarkAsRead = () => {
    updateProgressMutation.mutate({ hasReadFullText: true });
  };

  const handleMarkVideoWatched = () => {
    updateProgressMutation.mutate({ hasWatchedVideo: true });
  };

  const handleQuizCompleted = () => {
    updateProgressMutation.mutate({ hasPassedQuiz: true });
    setShowQuiz(false);
  };

  const hasReadFullText = progress?.hasReadFullText || false;
  const hasWatchedVideo = progress?.hasWatchedVideo || false;
  const hasCompletedChat = progress?.hasCompletedChat || false;
  const hasPassedQuiz = progress?.hasPassedQuiz || false;

  const completedSteps = [hasReadFullText, hasWatchedVideo, hasCompletedChat, hasPassedQuiz].filter(Boolean).length;
  const progressPercentage = (completedSteps / 4) * 100;

  return (
    <div className="p-6 border-b border-slate-200 bg-slate-50">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Percorso Informativo Obbligatorio</h3>
      
      <div className="space-y-4">
        {/* Step 1: Reading */}
        <div className={`flex items-center space-x-4 p-4 bg-white rounded-lg border ${hasReadFullText ? 'border-approval-200 bg-approval-25' : 'border-slate-200'}`}>
          <div className="flex-shrink-0">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${hasReadFullText ? 'bg-approval-500' : 'bg-slate-300'}`}>
              {hasReadFullText ? <Check className="text-white h-4 w-4" /> : <FileText className="text-white h-4 w-4" />}
            </div>
          </div>
          <div className="flex-1">
            <h4 className="font-medium text-slate-900">1. Lettura Testo Integrale</h4>
            <p className="text-sm text-slate-600">Leggi e comprendi il contenuto completo della proposta</p>
          </div>
          <div className="text-sm font-medium">
            {hasReadFullText ? (
              <span className="text-approval-600">Completato</span>
            ) : (
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => setShowFullText(!showFullText)}
                >
                  {showFullText ? <EyeOff className="h-4 w-4 mr-1" /> : <Eye className="h-4 w-4 mr-1" />}
                  {showFullText ? 'Nascondi' : 'Leggi'}
                </Button>
                {showFullText && (
                  <Button size="sm" onClick={handleMarkAsRead} disabled={updateProgressMutation.isPending}>
                    Segna come letto
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Step 2: Video */}
        <div className={`flex items-center space-x-4 p-4 bg-white rounded-lg border ${hasWatchedVideo ? 'border-approval-200 bg-approval-25' : 'border-slate-200'}`}>
          <div className="flex-shrink-0">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${hasWatchedVideo ? 'bg-approval-500' : 'bg-slate-300'}`}>
              {hasWatchedVideo ? <Check className="text-white h-4 w-4" /> : <Video className="text-white h-4 w-4" />}
            </div>
          </div>
          <div className="flex-1">
            <h4 className="font-medium text-slate-900">2. Video Esplicativo</h4>
            <p className="text-sm text-slate-600">Guarda la sintesi video di 4 minuti</p>
          </div>
          <div className="text-sm font-medium">
            {hasWatchedVideo ? (
              <span className="text-approval-600">Completato</span>
            ) : hasReadFullText ? (
              <Button size="sm" onClick={handleMarkVideoWatched} disabled={updateProgressMutation.isPending}>
                Guarda video
              </Button>
            ) : (
              <span className="text-slate-500">Bloccato</span>
            )}
          </div>
        </div>

        {/* Step 3: AI Chat */}
        <div className={`flex items-center space-x-4 p-4 bg-white rounded-lg border ${hasCompletedChat ? 'border-approval-200 bg-approval-25' : hasWatchedVideo ? 'border-institutional-200 bg-institutional-25' : 'border-slate-200'}`}>
          <div className="flex-shrink-0">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${hasCompletedChat ? 'bg-approval-500' : hasWatchedVideo ? 'bg-institutional-500' : 'bg-slate-300'}`}>
              {hasCompletedChat ? <Check className="text-white h-4 w-4" /> : <Bot className="text-white h-4 w-4" />}
            </div>
          </div>
          <div className="flex-1">
            <h4 className="font-medium text-slate-900">3. Dialogo con AI</h4>
            <p className="text-sm text-slate-600">Chiarisci dubbi con l'assistente intelligente</p>
          </div>
          <div className="text-sm font-medium">
            {hasCompletedChat ? (
              <span className="text-approval-600">Completato</span>
            ) : hasWatchedVideo ? (
              <span className="text-institutional-600">Disponibile</span>
            ) : (
              <span className="text-slate-500">Bloccato</span>
            )}
          </div>
        </div>

        {/* Step 4: Quiz */}
        <div className={`flex items-center space-x-4 p-4 bg-white rounded-lg border ${hasPassedQuiz ? 'border-approval-200 bg-approval-25' : hasCompletedChat ? 'border-institutional-200' : 'border-slate-200 opacity-50'}`}>
          <div className="flex-shrink-0">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${hasPassedQuiz ? 'bg-approval-500' : hasCompletedChat ? 'bg-institutional-500' : 'bg-slate-300'}`}>
              {hasPassedQuiz ? <Check className="text-white h-4 w-4" /> : <HelpCircle className="text-white h-4 w-4" />}
            </div>
          </div>
          <div className="flex-1">
            <h4 className="font-medium text-slate-900">4. Quiz di Comprensione</h4>
            <p className="text-sm text-slate-600">Verifica la tua comprensione (5 domande)</p>
          </div>
          <div className="text-sm font-medium">
            {hasPassedQuiz ? (
              <span className="text-approval-600">Completato</span>
            ) : hasCompletedChat ? (
              <Button 
                size="sm" 
                onClick={() => setShowQuiz(!showQuiz)}
                className="bg-institutional-500 hover:bg-institutional-600"
              >
                {showQuiz ? 'Nascondi Quiz' : 'Inizia Quiz'}
              </Button>
            ) : (
              <span className="text-slate-500">Bloccato</span>
            )}
          </div>
        </div>
      </div>

      {/* Overall Progress Bar */}
      <div className="mt-6">
        <div className="flex justify-between text-sm text-slate-600 mb-2">
          <span>Progresso complessivo</span>
          <span>{progressPercentage.toFixed(0)}%</span>
        </div>
        <Progress value={progressPercentage} className="h-2" />
      </div>

      {/* Full Text Display */}
      {showFullText && (
        <div className="mt-6 p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <h4 className="font-semibold text-slate-900 mb-3">Testo Integrale della Proposta</h4>
          <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-line">
            {proposal.fullText}
          </div>
        </div>
      )}

      {/* Quiz Interface */}
      {showQuiz && hasCompletedChat && (
        <QuizInterface 
          proposalId={proposal.id} 
          onQuizCompleted={handleQuizCompleted}
        />
      )}
    </div>
  );
}
