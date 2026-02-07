import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Check, Bot, HelpCircle } from "lucide-react";
import BillChatInterface from "@/components/bill-chat-interface";
import BillQuizInterface from "@/components/bill-quiz-interface";

type BillProgress = {
  hasCompletedChat?: boolean | null;
  hasPassedQuiz?: boolean | null;
};

interface BillLearningFlowProps {
  billId: number;
  progress?: BillProgress | null;
}

export default function BillLearningFlow({ billId, progress }: BillLearningFlowProps) {
  const [showQuiz, setShowQuiz] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const hasCompletedChat = progress?.hasCompletedChat || false;
  const hasPassedQuiz = progress?.hasPassedQuiz || false;
  const completedSteps = [hasCompletedChat, hasPassedQuiz].filter(Boolean).length;
  const progressPercentage = (completedSteps / 2) * 100;

  return (
    <div className="p-6 border-b border-slate-200 bg-slate-50">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Percorso di Comprensione</h3>

      <div className="space-y-4">
        <div className={`flex items-center space-x-4 p-4 bg-white rounded-lg border ${
          hasCompletedChat ? "border-approval-200 bg-approval-25" : "border-slate-200"
        }`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            hasCompletedChat ? "bg-approval-500" : "bg-slate-300"
          }`}>
            {hasCompletedChat ? <Check className="text-white h-4 w-4" /> : <Bot className="text-white h-4 w-4" />}
          </div>
          <div className="flex-1">
            <h4 className="font-medium text-slate-900">1. Dialogo con AI (facoltativo)</h4>
            <p className="text-sm text-slate-600">Apri la chat solo se vuoi chiarire dubbi sul testo</p>
          </div>
          <div className="flex items-center gap-2">
            {hasCompletedChat ? (
              <span className="text-sm text-approval-600">Completato</span>
            ) : null}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowChat((value) => !value)}
            >
              {showChat ? "Chiudi chat" : "Apri chat"}
            </Button>
          </div>
        </div>

        <div className={`flex items-center space-x-4 p-4 bg-white rounded-lg border ${
          hasPassedQuiz ? "border-approval-200 bg-approval-25" : "border-institutional-200"
        }`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            hasPassedQuiz ? "bg-approval-500" : "bg-institutional-500"
          }`}>
            {hasPassedQuiz ? <Check className="text-white h-4 w-4" /> : <HelpCircle className="text-white h-4 w-4" />}
          </div>
          <div className="flex-1">
            <h4 className="font-medium text-slate-900">2. Quiz di Comprensione</h4>
            <p className="text-sm text-slate-600">5 domande per sbloccare il voto</p>
          </div>
          {hasPassedQuiz ? (
            <span className="text-sm text-approval-600">Completato</span>
          ) : (
            <Button
              size="sm"
              onClick={() => setShowQuiz(!showQuiz)}
              className="bg-institutional-500 hover:bg-institutional-600"
            >
              {showQuiz ? "Nascondi" : "Inizia"}
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6">
        <div className="flex justify-between text-sm text-slate-600 mb-2">
          <span>Progresso complessivo</span>
          <span>{progressPercentage.toFixed(0)}%</span>
        </div>
        <Progress value={progressPercentage} className="h-2" />
      </div>

      {showChat ? (
        <div className="mt-6">
          <BillChatInterface billId={billId} hasCompletedChat={hasCompletedChat} />
        </div>
      ) : null}

      {showQuiz ? (
        <BillQuizInterface billId={billId} onQuizCompleted={() => setShowQuiz(false)} />
      ) : null}
    </div>
  );
}
