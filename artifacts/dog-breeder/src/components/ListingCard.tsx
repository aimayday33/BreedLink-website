import React from "react";
import { Link, useLocation } from "wouter";
import { Heart, MapPin, MessageCircle } from "lucide-react";
import { formatAge, getListingTypeColor, getDogPlaceholderGradient } from "@/lib/utils/dog";
import { useToggleFavorite } from "@workspace/api-client-react";
import type { Listing } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";

interface ListingCardProps {
  listing: Listing;
  queryKeyToInvalidate?: any[];
}

export function ListingCard({ listing, queryKeyToInvalidate }: ListingCardProps) {
  const toggleFav = useToggleFavorite();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) { setLocation("/login"); return; }
    toggleFav.mutate(
      { id: listing.id },
      {
        onSuccess: () => {
          if (queryKeyToInvalidate) {
            queryClient.invalidateQueries({ queryKey: queryKeyToInvalidate });
          }
        }
      }
    );
  };

  const handleMessage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) { setLocation("/login"); return; }
    setLocation(`/inbox/${listing.userId}`);
  };

  const colorsDisplay = listing.colors?.length > 0 ? listing.colors.slice(0, 2).join(", ") : null;
  const showLocation = listing.showCity || listing.showState;

  return (
    <Link href={`/listings/${listing.id}`}>
      <div className="flex bg-card rounded-2xl overflow-hidden shadow-sm border border-border transition-all active:scale-[0.98]">
        <div className="w-1/3 min-w-[110px] aspect-square relative shrink-0">
          {listing.photoUrl ? (
            <img
              src={listing.photoUrl}
              alt={listing.breed}
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center"
              style={{ background: getDogPlaceholderGradient(listing.breed) }}
            >
              <span className="text-white/50 text-3xl font-serif">{listing.breed.charAt(0)}</span>
            </div>
          )}
          <button
            onClick={handleFavorite}
            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/20 backdrop-blur-md flex items-center justify-center"
          >
            <Heart className={`w-4 h-4 ${listing.isFavorited ? 'fill-primary text-primary' : 'text-white'}`} />
          </button>
        </div>
        <div className="p-3 flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-serif font-bold text-base leading-tight text-foreground line-clamp-1">{listing.breed}</h3>
              {listing.price !== null ? (
                <span className="font-semibold text-primary text-sm whitespace-nowrap">${Number(listing.price).toLocaleString()}</span>
              ) : (
                <span className="text-muted-foreground text-xs whitespace-nowrap">Contact</span>
              )}
            </div>
            {showLocation && (
              <div className="flex items-center text-xs text-muted-foreground gap-1 mb-1">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {listing.showCity ? listing.city : ""}
                  {listing.showCity && listing.showState ? ", " : ""}
                  {listing.showState ? listing.state : ""}
                </span>
              </div>
            )}
            <div className="flex flex-wrap gap-1 mb-1">
              <span className={`px-1.5 py-0.5 rounded-[4px] text-[9px] font-bold uppercase tracking-wider ${getListingTypeColor(listing.listingType)}`}>
                {listing.listingType}
              </span>
              <span className="px-1.5 py-0.5 rounded-[4px] bg-accent text-accent-foreground text-[9px] font-bold uppercase tracking-wider">
                {formatAge(listing.ageValue, listing.ageUnit)}
              </span>
              <span className="px-1.5 py-0.5 rounded-[4px] bg-muted text-muted-foreground text-[9px] font-bold">
                {listing.sex}
              </span>
            </div>
            {colorsDisplay && (
              <p className="text-[11px] text-muted-foreground">{colorsDisplay}</p>
            )}
          </div>
          <div className="flex items-center justify-between mt-2">
            <div className="text-xs text-muted-foreground flex items-center gap-1.5 truncate">
              <div className="w-4 h-4 rounded-full bg-muted flex items-center justify-center shrink-0">
                <span className="font-serif text-[8px] font-bold">{listing.breederName.charAt(0)}</span>
              </div>
              <span className="truncate">{listing.breederName}</span>
            </div>
            <button
              onClick={handleMessage}
              className="shrink-0 w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary hover:bg-primary/20 transition-colors ml-2"
            >
              <MessageCircle className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}
