import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bot, User, Send, CheckCircle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ChatMessage } from "@shared/schema";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import ReactMarkdown from "react-markdown";

interface AIChatInterfaceProps {
  proposalId: number;
}

export default function AIChatInterface({ proposalId }: AIChatInterfaceProps) {
  const [inputMessage, setInputMessage] = useState("");
  const [messageCount, setMessageCount] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { data: messages = [], isLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat", proposalId],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest("POST", `/api/chat/${proposalId}`, { message });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat", proposalId] });
      setInputMessage("");
      setMessageCount(prev => prev + 1);
      
      // Mark chat as completed after 3 meaningful exchanges
      if (messageCount >= 2) {
        updateProgressMutation.mutate({ hasCompletedChat: true });
      }
    },
    onError: (error) => {
      toast({
        title: "Errore",
        description: "Impossibile inviare il messaggio",
        variant: "destructive",
      });
    },
  });

  const updateProgressMutation = useMutation({
    mutationFn: async (updates: any) => {
      await apiRequest("PATCH", `/api/progress/${proposalId}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progress", proposalId] });
      toast({
        title: "Dialogo completato",
        description: "Ora puoi procedere al quiz di comprensione",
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

  // Update message count when messages are loaded
  useEffect(() => {
    const userMessages = messages.filter(m => !m.isAiResponse);
    setMessageCount(userMessages.length);
  }, [messages]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [messages, sendMessageMutation.isPending]);

  // Group messages by pairs (user message + AI response)
  const messageGroups: Array<{ userMessage?: ChatMessage; aiMessage?: ChatMessage }> = [];
  let currentGroup: { userMessage?: ChatMessage; aiMessage?: ChatMessage } = {};

  messages.forEach((message) => {
    if (!message.isAiResponse) {
      if (currentGroup.userMessage || currentGroup.aiMessage) {
        messageGroups.push(currentGroup);
        currentGroup = {};
      }
      currentGroup.userMessage = message;
    } else {
      currentGroup.aiMessage = message;
      messageGroups.push(currentGroup);
      currentGroup = {};
    }
  });

  if (currentGroup.userMessage || currentGroup.aiMessage) {
    messageGroups.push(currentGroup);
  }

  const hasCompletedChat = messageCount >= 3;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-slate-900 flex items-center">
          <Bot className="text-institutional-500 mr-2 h-5 w-5" />
          Assistente AI - Chiarisci i tuoi dubbi
        </h3>
        {hasCompletedChat && (
          <div className="flex items-center text-approval-600 text-sm font-medium">
            <CheckCircle className="h-4 w-4 mr-1" />
            Dialogo Completato
          </div>
        )}
      </div>
      
      {/* Chat Messages */}
      <div
        ref={containerRef}
        className="bg-slate-50 rounded-lg p-4 mb-4 h-72 overflow-y-auto overscroll-contain"
      >
        <div className="space-y-3">
          {messageGroups.length === 0 && !isLoading && (
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-8 h-8 bg-institutional-500 rounded-full flex items-center justify-center">
                <Bot className="text-white h-4 w-4" />
              </div>
              <div className="bg-white rounded-lg p-3 shadow-sm max-w-xs">
                <p className="text-sm text-slate-700">
                  Ciao! Sono qui per aiutarti a comprendere meglio questa proposta di legge. 
                  Cosa vorresti sapere?
                </p>
              </div>
            </div>
          )}
          
          {messageGroups.map((group, index) => (
            <div key={index} className="space-y-3">
              {/* User Message */}
              {group.userMessage && (
                <div className="flex items-start space-x-3 justify-end">
                  <div className="bg-institutional-500 rounded-lg p-3 shadow-sm max-w-xs">
                    <p className="text-sm text-white">{group.userMessage.message}</p>
                  </div>
                  <div className="flex-shrink-0 w-8 h-8 bg-slate-300 rounded-full flex items-center justify-center">
                    <User className="text-white h-4 w-4" />
                  </div>
                </div>
              )}

              {/* AI Response */}
              {group.aiMessage && (
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-institutional-500 rounded-full flex items-center justify-center">
                    <Bot className="text-white h-4 w-4" />
                  </div>
                   <div className="bg-white rounded-lg p-3 shadow-sm max-w-md">
                     <ReactMarkdown className="prose prose-sm max-w-none text-slate-700">
                       {group.aiMessage.message}
                     </ReactMarkdown>
                   </div>
                </div>
              )}
            </div>
          ))}

          {sendMessageMutation.isPending && (
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-8 h-8 bg-institutional-500 rounded-full flex items-center justify-center">
                <Bot className="text-white h-4 w-4" />
              </div>
              <div className="bg-white rounded-lg p-3 shadow-sm">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Chat Input */}
      <div className="flex space-x-2">
        <Input
          type="text"
          placeholder="Fai una domanda sulla proposta di legge..."
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyDown={handleKeyPress}
          disabled={sendMessageMutation.isPending}
          className="flex-1"
        />
        <Button 
          onClick={handleSendMessage}
          disabled={!inputMessage.trim() || sendMessageMutation.isPending}
          className="bg-institutional-500 hover:bg-institutional-600"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
