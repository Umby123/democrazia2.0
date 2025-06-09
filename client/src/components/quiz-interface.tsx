import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, XCircle, HelpCircle, RotateCcw } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { QuizQuestion } from "@shared/schema";

interface QuizInterfaceProps {
  proposalId: number;
  onQuizCompleted?: () => void;
}

export default function QuizInterface({ proposalId, onQuizCompleted }: QuizInterfaceProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: questions = [], isLoading } = useQuery<QuizQuestion[]>({
    queryKey: ["/api/quiz", proposalId],
  });

  const { data: attempts = [] } = useQuery({
    queryKey: ["/api/quiz", proposalId, "attempts"],
  });

  const submitQuizMutation = useMutation({
    mutationFn: async (answers: number[]) => {
      const score = answers.reduce((acc, answer, index) => {
        return acc + (answer === questions[index]?.correctAnswer ? 1 : 0);
      }, 0);
      
      const passed = score === questions.length; // Must get all questions correct
      
      const response = await apiRequest("POST", `/api/quiz/${proposalId}/attempt`, {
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
          description: "Hai risposto correttamente a tutte le domande. Ora puoi procedere al voto.",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/progress", proposalId] });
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

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmit = () => {
    if (selectedAnswers.length === questions.length && selectedAnswers.every(answer => answer !== undefined)) {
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
  const allAnswered = selectedAnswers.length === questions.length && selectedAnswers.every(answer => answer !== undefined);

  if (isLoading) {
    return (
      <div className="p-6 border-b border-slate-200">
        <div className="animate-pulse">
          <div className="h-6 bg-slate-200 rounded w-48 mb-4"></div>
          <div className="h-4 bg-slate-200 rounded w-full mb-4"></div>
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-12 bg-slate-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div className="p-6 border-b border-slate-200">
        <div className="text-center py-8">
          <HelpCircle className="text-slate-400 h-12 w-12 mx-auto mb-4" />
          <p className="text-slate-600">Quiz non ancora disponibile per questa proposta</p>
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
            passed ? 'bg-approval-100' : 'bg-rejection-100'
          }`}>
            {passed ? (
              <CheckCircle className="text-approval-500 h-8 w-8" />
            ) : (
              <XCircle className="text-rejection-500 h-8 w-8" />
            )}
          </div>
          
          <h3 className="text-xl font-semibold mb-2">
            {passed ? 'Quiz Superato!' : 'Quiz Non Superato'}
          </h3>
          
          <p className="text-slate-600 mb-4">
            Hai risposto correttamente a {quizScore} su {questions.length} domande
          </p>
          
          {passed ? (
            <p className="text-approval-600 font-medium mb-6">
              Eccellente! Ora puoi procedere al voto.
            </p>
          ) : (
            <div className="mb-6">
              <p className="text-rejection-600 font-medium mb-2">
                Devi rispondere correttamente a tutte le domande per procedere.
              </p>
              <p className="text-sm text-slate-500">
                Rileggi attentamente il testo della proposta e riprova.
              </p>
            </div>
          )}
          
          {!passed && (
            <Button 
              onClick={restartQuiz}
              className="bg-institutional-500 hover:bg-institutional-600"
            >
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
        
        <p className="text-sm text-slate-600 mb-6">
          Devi rispondere correttamente a tutte le domande per procedere al voto.
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="p-6">
          <h4 className="font-medium text-slate-900 mb-4">
            {currentQ.question}
          </h4>
          
          <div className="space-y-3">
            {(currentQ.options as string[]).map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswerSelect(index)}
                className={`w-full p-4 text-left rounded-lg border transition-colors ${
                  selectedAnswers[currentQuestion] === index
                    ? 'border-institutional-500 bg-institutional-50 text-institutional-700'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center">
                  <div className={`w-4 h-4 rounded-full border-2 mr-3 ${
                    selectedAnswers[currentQuestion] === index
                      ? 'border-institutional-500 bg-institutional-500'
                      : 'border-slate-300'
                  }`}>
                    {selectedAnswers[currentQuestion] === index && (
                      <div className="w-full h-full rounded-full bg-white scale-50"></div>
                    )}
                  </div>
                  <span>{option}</span>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={handlePrevious}
          disabled={currentQuestion === 0}
        >
          Precedente
        </Button>
        
        <div className="flex space-x-2">
          {currentQuestion < questions.length - 1 ? (
            <Button
              onClick={handleNext}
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
    </div>
  );
}