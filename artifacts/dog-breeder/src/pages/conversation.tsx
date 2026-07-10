import React, { useEffect, useRef, useState } from "react";
import { useParams, useLocation } from "wouter";
import {
  useGetConversation,
  getGetConversationQueryKey,
  useSendMessage,
  getGetUnreadCountQueryKey,
  getGetInboxQueryKey,
} from "@workspace/api-client-react";
import { AppShell } from "@/components/layout/app-shell";
import { useRequireAuth } from "@/hooks/use-auth";
import { useGetMe } from "@workspace/api-client-react";
import { getGetMeQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeft, Send, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";

export default function Conversation() {
  const { userId: otherUserIdStr } = useParams();
  const otherUserId = parseInt(otherUserIdStr ?? "0");
  const [, setLocation] = useLocation();
  const { isLoading: authLoading } = useRequireAuth();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: me } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });

  const { data: messages, isLoading } = useGetConversation(otherUserId, {
    query: {
      queryKey: getGetConversationQueryKey(otherUserId),
      enabled: !!otherUserId,
      refetchInterval: 5_000,
    }
  });

  const sendMutation = useSendMessage();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    const body = message.trim();
    if (!body || !otherUserId) return;
    setMessage("");
    sendMutation.mutate(
      { data: { toUserId: otherUserId, body } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(otherUserId) });
          queryClient.invalidateQueries({ queryKey: getGetInboxQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetUnreadCountQueryKey() });
        }
      }
    );
  };

  if (authLoading) return null;

  return (
    <AppShell hideNav>
      <div className="flex flex-col h-[100dvh]">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 pt-safe pt-4 pb-3 border-b border-border bg-card sticky top-0 z-10 shrink-0">
          <Button variant="ghost" size="icon" className="rounded-full h-9 w-9" onClick={() => setLocation("/inbox")}>
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <span className="font-serif font-bold text-primary">{String(otherUserId).charAt(0)}</span>
          </div>
          <span className="font-semibold text-foreground">Breeder #{otherUserId}</span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-background">
          {isLoading && (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          )}
          {messages?.map((msg) => {
            const isMine = msg.fromUserId === me?.id;
            return (
              <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 shadow-sm ${isMine
                  ? "bg-primary text-primary-foreground rounded-br-sm"
                  : "bg-card border border-border text-foreground rounded-bl-sm"
                  }`}>
                  <p className="text-sm leading-relaxed">{msg.body}</p>
                  <p className={`text-[10px] mt-1 ${isMine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                    {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="shrink-0 px-4 py-3 bg-card border-t border-border flex items-center gap-3 pb-safe">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Message..."
            className="flex-1 h-11 rounded-2xl bg-background border-border"
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!message.trim() || sendMutation.isPending}
            className="h-11 w-11 rounded-full shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
