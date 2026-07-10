import React from "react";
import { useGetFavorites, getGetFavoritesQueryKey } from "@workspace/api-client-react";
import { AppShell } from "@/components/layout/app-shell";
import { ListingCard } from "@/components/ListingCard";
import { useRequireAuth } from "@/hooks/use-auth";
import { Heart, Loader2 } from "lucide-react";

export default function Favorites() {
  const { isLoading: isAuthLoading } = useRequireAuth();
  
  const { data: listings, isLoading } = useGetFavorites({
    query: {
      queryKey: getGetFavoritesQueryKey(),
      enabled: !isAuthLoading,
    }
  });

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto">
        <header className="px-4 pt-12 pb-4 sticky top-0 bg-background/80 backdrop-blur-xl z-10 border-b border-border">
          <h1 className="text-3xl font-serif font-bold text-foreground">Favorites</h1>
          <p className="text-muted-foreground text-sm mt-1">Your saved companions</p>
        </header>

        <div className="p-4 space-y-3 pb-24">
          {(isLoading || isAuthLoading) ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : listings?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <Heart className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-serif font-bold text-foreground mb-2">No favorites yet</h3>
              <p className="text-muted-foreground text-sm">
                Tap the heart icon on any listing to save it here for later.
              </p>
            </div>
          ) : (
            listings?.map((listing) => (
              <ListingCard 
                key={listing.id} 
                listing={listing} 
                queryKeyToInvalidate={[...getGetFavoritesQueryKey()]} 
              />
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
