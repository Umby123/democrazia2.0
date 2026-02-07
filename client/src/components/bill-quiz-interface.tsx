import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, XCircle, HelpCircle, RotateCcw } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type BillQuizQuestion = {
  id: number;
  billId: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string | null;
};

interface BillQuizInterfaceProps {
  billId: number;
  onQuizCompleted?: () => void;
}

export default function BillQuizInterface({ billId, onQuizCompleted }: BillQuizInterfaceProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: questions = [], isLoading, isError, error } = useQuery<BillQuizQuestion[]>({
    queryKey: ["/api/bills", billId, "quiz"],
  });

  const submitQuizMutation = useMutation({
    mutationFn: async (answers: number[]) => {
      const score = answers.reduce((acc, answer, index) => {
        return acc + (answer === questions[index]?.correctAnswer ? 1 : 0);
      }, 0);

      const passed = score === questions.length;

      const response = await apiRequest("POST", `/api/bills/${billId}/quiz/attempt`, {
        answers,
        score,
        passed,
      });
      return response.json();
    },
    onSuccess: (result) => {
      setQuizScore(result.score);
      setShowResults(true);

      if (result.passed) {
        toast({
          title: "Quiz superato!",
          description: "Ora puoi procedere al voto.",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/bills", billId, "progress"] });
        onQuizCompleted?.();
      } else {
        toast({
          title: "Quiz non superato",
          description: "Devi rispondere correttamente a tutte le domande. Riprova!",
          variant: "destructive",
        });
      }
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Impossibile inviare le risposte del quiz",
        variant: "destructive",
      });
    },
  });

  const handleAnswerSelect = (answerIndex: number) => {
    const newAnswers = [...selectedAnswers];
    newAnswers[currentQuestion] = answerIndex;
    setSelectedAnswers(newAnswers);
  };

  const handleSubmit = () => {
    if (selectedAnswers.length === questions.length && selectedAnswers.every((answer) => answer !== undefined)) {
      submitQuizMutation.mutate(selectedAnswers);
    }
  };

  const restartQuiz = () => {
    setCurrentQuestion(0);
    setSelectedAnswers([]);
    setShowResults(false);
    setQuizScore(0);
  };

  const progressPercentage = questions.length > 0 ? ((currentQuestion + 1) / questions.length) * 100 : 0;
  const allAnswered = selectedAnswers.length === questions.length && selectedAnswers.every((answer) => answer !== undefined);

  if (isLoading) {
    return (
      <div className="p-6 border-b border-slate-200">
        <div className="animate-pulse">
          <div className="h-6 bg-slate-200 rounded w-48 mb-4"></div>
          <div className="h-4 bg-slate-200 rounded w-full mb-4"></div>
        </div>
      </div>
    );
  }

  if (isError) {
    const message = error instanceof Error && error.message.includes("Testo di legge non disponibile")
      ? "Testo di legge non disponibile, impossibile procedere."
      : "Quiz non disponibile al momento.";
    return (
      <div className="p-6 border-b border-slate-200">
        <div className="text-center py-6">
          <HelpCircle className="text-slate-400 h-10 w-10 mx-auto mb-3" />
          <p className="text-slate-600">{message}</p>
        </div>
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div className="p-6 border-b border-slate-200">
        <div className="text-center py-6">
          <HelpCircle className="text-slate-400 h-10 w-10 mx-auto mb-3" />
          <p className="text-slate-600">Quiz non disponibile al momento.</p>
        </div>
      </div>
    );
  }

  if (showResults) {
    const passed = quizScore === questions.length;

    return (
      <div className="p-6 border-b border-slate-200">
        <div className="text-center">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
            passed ? "bg-approval-100" : "bg-rejection-100"
          }`}>
            {passed ? (
              <CheckCircle className="text-approval-500 h-8 w-8" />
            ) : (
              <XCircle className="text-rejection-500 h-8 w-8" />
            )}
          </div>
          <h3 className="text-xl font-semibold mb-2">
            {passed ? "Quiz Superato!" : "Quiz Non Superato"}
          </h3>
          <p className="text-slate-600 mb-4">
            Hai risposto correttamente a {quizScore} su {questions.length} domande
          </p>
          {!passed && (
            <Button onClick={restartQuiz} className="bg-institutional-500 hover:bg-institutional-600">
              <RotateCcw className="h-4 w-4 mr-2" />
              Riprova Quiz
            </Button>
          )}
        </div>
      </div>
    );
  }

  const currentQ = questions[currentQuestion];

  return (
    <div className="p-6 border-b border-slate-200">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-900 flex items-center">
            <HelpCircle className="text-institutional-500 mr-2 h-5 w-5" />
            Quiz di Comprensione
          </h3>
          <span className="text-sm text-slate-500">
            Domanda {currentQuestion + 1} di {questions.length}
          </span>
        </div>
        <Progress value={progressPercentage} className="h-2 mb-4" />
      </div>

      <Card className="mb-6">
        <CardContent className="p-6">
          <h4 className="font-medium text-slate-900 mb-4">{currentQ.question}</h4>
          <div className="space-y-3">
            {currentQ.options.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswerSelect(index)}
                className={`w-full p-4 text-left rounded-lg border transition-colors ${
                  selectedAnswers[currentQuestion] === index
                    ? "border-institutional-500 bg-institutional-50 text-institutional-700"
                    : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => setCurrentQuestion((prev) => Math.max(prev - 1, 0))}
          disabled={currentQuestion === 0}
        >
          Precedente
        </Button>
        {currentQuestion < questions.length - 1 ? (
          <Button
            onClick={() => setCurrentQuestion((prev) => Math.min(prev + 1, questions.length - 1))}
            disabled={selectedAnswers[currentQuestion] === undefined}
            className="bg-institutional-500 hover:bg-institutional-600"
          >
            Successiva
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={!allAnswered || submitQuizMutation.isPending}
            className="bg-approval-500 hover:bg-approval-600"
          >
            {submitQuizMutation.isPending ? "Invio..." : "Completa Quiz"}
          </Button>
        )}
      </div>
    </div>
  );
}
