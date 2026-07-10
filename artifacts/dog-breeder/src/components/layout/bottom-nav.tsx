import React from "react";
import { Link, useLocation } from "wouter";
import { Home, Search, Plus, Heart, User } from "lucide-react";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const [location] = useLocation();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border pb-safe">
      <nav className="flex items-center justify-around h-16 px-2">
        <Link href="/" className="flex-1 flex justify-center py-2">
          <div className={cn("flex flex-col items-center gap-1", location === "/" ? "text-primary" : "text-muted-foreground")}>
            <Home className="w-6 h-6" strokeWidth={location === "/" ? 2.5 : 2} />
          </div>
        </Link>
        <Link href="/search" className="flex-1 flex justify-center py-2">
          <div className={cn("flex flex-col items-center gap-1", location === "/search" ? "text-primary" : "text-muted-foreground")}>
            <Search className="w-6 h-6" strokeWidth={location === "/search" ? 2.5 : 2} />
          </div>
        </Link>
        
        <div className="flex-1 flex justify-center -mt-6">
          <Link href="/add" className="w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform">
            <Plus className="w-7 h-7" strokeWidth={2.5} />
          </Link>
        </div>

        <Link href="/favorites" className="flex-1 flex justify-center py-2">
          <div className={cn("flex flex-col items-center gap-1", location === "/favorites" ? "text-primary" : "text-muted-foreground")}>
            <Heart className="w-6 h-6" strokeWidth={location === "/favorites" ? 2.5 : 2} />
          </div>
        </Link>
        <Link href="/profile" className="flex-1 flex justify-center py-2">
          <div className={cn("flex flex-col items-center gap-1", location === "/profile" ? "text-primary" : "text-muted-foreground")}>
            <User className="w-6 h-6" strokeWidth={location === "/profile" ? 2.5 : 2} />
          </div>
        </Link>
      </nav>
    </div>
  );
}
