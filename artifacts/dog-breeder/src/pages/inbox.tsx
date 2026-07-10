import React from "react";
import { useLocation } from "wouter";
import { useGetInbox, getGetInboxQueryKey } from "@workspace/api-client-react";
import { AppShell } from "@/components/layout/app-shell";
import { useRequireAuth } from "@/hooks/use-auth";
import { MessageCircle, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Inbox() {
  const { isLoading: authLoading } = useRequireAuth();
  const [, setLocation] = useLocation();
  const { data: conversations, isLoading } = useGetInbox({
    query: {
      queryKey: getGetInboxQueryKey(),
      refetchInterval: 15_000,
    }
  });

  if (authLoading || isLoading) {
    return (
      <AppShell>
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto">
        <header className="px-4 pt-12 pb-4 sticky top-0 bg-background/80 backdrop-blur-xl z-10 border-b border-border">
          <h1 className="text-3xl font-serif font-bold text-foreground">Inbox</h1>
          <p className="text-muted-foreground text-sm mt-1">Your conversations</p>
        </header>

        <div className="pb-24">
          {!conversations || conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 px-6 text-center text-muted-foreground">
              <MessageCircle className="w-14 h-14 mb-4 opacity-20" />
              <h3 className="text-lg font-serif font-bold text-foreground mb-1">No messages yet</h3>
              <p className="text-sm">When you message a breeder or they message you, it shows up here.</p>
            </div>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.otherUserId}
                onClick={() => setLocation(`/inbox/${conv.otherUserId}`)}
                className="w-full flex items-center gap-4 px-4 py-4 border-b border-border hover:bg-accent/40 active:bg-accent/60 transition-colors text-left"
              >
                <div className="relative shrink-0">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="font-serif font-bold text-lg text-primary">
                      {conv.otherUsername.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  {conv.unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
                      {conv.unreadCount > 9 ? "9+" : conv.unreadCount}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className={`font-semibold text-sm truncate ${conv.unreadCount > 0 ? "text-foreground" : "text-foreground/80"}`}>
                      {conv.otherUsername}
                    </span>
                    <span className="text-[11px] text-muted-foreground shrink-0 ml-2">
                      {formatDistanceToNow(new Date(conv.lastMessageAt), { addSuffix: true })}
                    </span>
                  </div>
                  {conv.listingBreed && (
                    <p className="text-[11px] text-primary font-medium mb-0.5">Re: {conv.listingBreed}</p>
                  )}
                  <p className={`text-sm truncate ${conv.unreadCount > 0 ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                    {conv.lastMessage}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
