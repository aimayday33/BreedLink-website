import React from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useLogout, useGetUserListings, getGetUserListingsQueryKey, getGetMeQueryKey } from "@workspace/api-client-react";
import { AppShell } from "@/components/layout/app-shell";
import { ListingCard } from "@/components/ListingCard";
import { Button } from "@/components/ui/button";
import { LogOut, Dog, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function Profile() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const logoutMutation = useLogout();
  const queryClient = useQueryClient();

  // If not logged in, redirect handled by button or useRequireAuth, but here we show a non-logged in state
  // or redirect immediately. Actually, the prompt says "If not authenticated, redirect /add, /favorites, /profile to /login"
  // so let's enforce that.

  React.useEffect(() => {
    if (!authLoading && !user) {
      setLocation("/login");
    }
  }, [user, authLoading, setLocation]);

  const { data: listings, isLoading: listingsLoading } = useGetUserListings(
    user?.id || 0,
    {
      query: {
        enabled: !!user?.id,
        queryKey: getGetUserListingsQueryKey(user?.id || 0),
      }
    }
  );

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.setQueryData(getGetMeQueryKey(), null);
        setLocation("/login");
      }
    });
  };

  if (authLoading || !user) {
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
      <div className="flex-1 flex flex-col overflow-hidden bg-background">
        <header className="px-6 pt-16 pb-8 bg-card border-b border-border shrink-0 flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-4 shadow-inner border border-primary/20">
            <span className="font-serif font-bold text-4xl text-primary">{user.username.charAt(0).toUpperCase()}</span>
          </div>
          <h1 className="text-2xl font-serif font-bold text-foreground mb-1">{user.username}</h1>
          <p className="text-muted-foreground text-sm mb-6">{user.email}</p>
          
          <Button 
            variant="outline" 
            className="rounded-xl w-full max-w-[200px] flex items-center gap-2"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="w-4 h-4" />
            {logoutMutation.isPending ? "Logging out..." : "Log out"}
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-24">
          <h2 className="font-serif font-bold text-xl text-foreground mt-2 mb-4 px-2">My Listings</h2>
          
          {listingsLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : listings?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center text-muted-foreground bg-card rounded-2xl border border-border shadow-sm">
              <Dog className="w-12 h-12 mb-3 opacity-20" />
              <h3 className="font-serif font-bold text-foreground mb-1">No listings yet</h3>
              <p className="text-sm mb-4">You haven't posted any dogs.</p>
              <Button onClick={() => setLocation("/add")} variant="default" className="rounded-xl">
                Create a Listing
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {listings?.map((listing) => (
                <ListingCard 
                  key={listing.id} 
                  listing={listing} 
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
