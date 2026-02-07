import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bot, User, Send, CheckCircle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ReactMarkdown from "react-markdown";

type BillChatMessage = {
  id: number;
  userId: string;
  billId: number;
  message: string;
  response?: string | null;
  isAiResponse?: boolean | null;
  createdAt?: string;
};

interface BillChatInterfaceProps {
  billId: number;
  hasCompletedChat?: boolean;
}

export default function BillChatInterface({ billId, hasCompletedChat }: BillChatInterfaceProps) {
  const [inputMessage, setInputMessage] = useState("");
  const [messageCount, setMessageCount] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { data: messages = [], isLoading } = useQuery<BillChatMessage[]>({
    queryKey: ["/api/bills", billId, "chat"],
  });

  const updateProgressMutation = useMutation({
    mutationFn: async (updates: { hasCompletedChat?: boolean }) => {
      await apiRequest("PATCH", `/api/bills/${billId}/progress`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bills", billId, "progress"] });
      toast({
        title: "Dialogo completato",
        description: "Ora puoi procedere al quiz di comprensione.",
      });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest("POST", `/api/bills/${billId}/chat`, { message });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bills", billId, "chat"] });
      setInputMessage("");
      setMessageCount((prev) => prev + 1);

      if (!hasCompletedChat && messageCount >= 2) {
        updateProgressMutation.mutate({ hasCompletedChat: true });
      }
    },
    onError: (error) => {
      const message = error.message.includes("Testo di legge non disponibile")
        ? "Testo di legge non disponibile, impossibile procedere."
        : "Impossibile inviare il messaggio";
      toast({
        title: "Errore",
        description: message,
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = () => {
    if (inputMessage.trim()) {
      sendMessageMutation.mutate(inputMessage.trim());
    }
  };

  const handleKeyPress = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  useEffect(() => {
    const userMessages = messages.filter((message) => !message.isAiResponse);
    setMessageCount(userMessages.length);
  }, [messages]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [messages, sendMessageMutation.isPending]);

  return (
    <div className="p-6 border-b border-slate-200 bg-white">
      <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center">
        <Bot className="text-institutional-500 mr-2 h-5 w-5" />
        Assistente AI
        {hasCompletedChat ? (
          <span className="ml-2 text-sm text-approval-600 flex items-center">
            <CheckCircle className="h-4 w-4 mr-1" /> Completato
          </span>
        ) : null}
      </h3>

      <Card className="mb-4">
        <CardContent className="p-4">
          {isLoading ? (
            <div className="text-sm text-slate-500">Caricamento chat...</div>
          ) : (
            <div
              ref={containerRef}
              className="h-72 overflow-y-auto overscroll-contain pr-2"
            >
              <div className="space-y-4">
                {messages.length === 0 ? (
                  <div className="text-sm text-slate-500">
                    Fai una domanda per iniziare il dialogo sul provvedimento.
                  </div>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.isAiResponse ? "justify-start" : "justify-end"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg p-3 text-sm ${
                          message.isAiResponse
                            ? "bg-slate-100 text-slate-800"
                            : "bg-institutional-500 text-white"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1 text-xs opacity-70">
                          {message.isAiResponse ? (
                            <Bot className="h-3 w-3" />
                          ) : (
                            <User className="h-3 w-3" />
                          )}
                          <span>{message.isAiResponse ? "Assistente" : "Tu"}</span>
                        </div>
                        {message.isAiResponse ? (
                          <ReactMarkdown className="prose prose-sm max-w-none text-slate-700">
                            {message.message}
                          </ReactMarkdown>
                        ) : (
                          message.message
                        )}
                      </div>
                    </div>
                  ))
                )}

                {sendMessageMutation.isPending ? (
                  <div className="flex justify-start">
                    <div className="max-w-[80%] rounded-lg p-3 text-sm bg-slate-100 text-slate-800">
                      <div className="flex items-center gap-2 mb-1 text-xs opacity-70">
                        <Bot className="h-3 w-3" />
                        <span>Assistente</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-slate-400 animate-pulse" />
                        <span className="h-2 w-2 rounded-full bg-slate-400 animate-pulse" />
                        <span className="h-2 w-2 rounded-full bg-slate-400 animate-pulse" />
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Input
          value={inputMessage}
          onChange={(event) => setInputMessage(event.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Scrivi la tua domanda..."
        />
        <Button
          onClick={handleSendMessage}
          disabled={sendMessageMutation.isPending || !inputMessage.trim()}
          className="bg-institutional-500 hover:bg-institutional-600"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
