import React from "react";
import { BottomNav } from "./bottom-nav";
import { cn } from "@/lib/utils";

export function AppShell({ children, hideNav = false }: { children: React.ReactNode, hideNav?: boolean }) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background relative overflow-hidden max-w-md mx-auto shadow-2xl border-x border-border">
      <main className={cn("flex-1 flex flex-col", !hideNav && "pb-16")}>
        {children}
      </main>
      {!hideNav && <BottomNav />}
    </div>
  );
}
