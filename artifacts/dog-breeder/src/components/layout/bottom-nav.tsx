import React from "react";
import { Link, useLocation } from "wouter";
import { Home, Search, Plus, Heart, User, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetUnreadCount } from "@workspace/api-client-react";
import { getGetUnreadCountQueryKey } from "@workspace/api-client-react";

export function BottomNav() {
  const [location] = useLocation();

  const { data: unreadData } = useGetUnreadCount({
    query: {
      queryKey: getGetUnreadCountQueryKey(),
      refetchInterval: 30_000,
    }
  });
  const unreadCount = unreadData?.count ?? 0;

  const navItem = (href: string, active: boolean, icon: React.ReactNode, badge?: number) => (
    <Link href={href} className="flex-1 flex justify-center py-2">
      <div className={cn("flex flex-col items-center gap-1 relative", active ? "text-primary" : "text-muted-foreground")}>
        {icon}
        {badge && badge > 0 ? (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground text-[9px] font-bold rounded-full flex items-center justify-center">
            {badge > 9 ? "9+" : badge}
          </span>
        ) : null}
      </div>
    </Link>
  );

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border pb-safe">
      <nav className="flex items-center justify-around h-16 px-1">
        {navItem("/", location === "/", <Home className="w-5 h-5" strokeWidth={location === "/" ? 2.5 : 2} />)}
        {navItem("/search", location === "/search", <Search className="w-5 h-5" strokeWidth={location === "/search" ? 2.5 : 2} />)}

        <div className="flex-1 flex justify-center -mt-6">
          <Link href="/add" className="w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform">
            <Plus className="w-7 h-7" strokeWidth={2.5} />
          </Link>
        </div>

        {navItem("/favorites", location === "/favorites", <Heart className="w-5 h-5" strokeWidth={location === "/favorites" ? 2.5 : 2} />)}
        {navItem("/inbox", location.startsWith("/inbox"), <MessageCircle className="w-5 h-5" strokeWidth={location.startsWith("/inbox") ? 2.5 : 2} />, unreadCount)}
        {navItem("/profile", location === "/profile", <User className="w-5 h-5" strokeWidth={location === "/profile" ? 2.5 : 2} />)}
      </nav>
    </div>
  );
}
