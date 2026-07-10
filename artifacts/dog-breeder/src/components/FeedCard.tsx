import React, { useRef, useEffect } from "react";
import { Link } from "wouter";
import { Heart, Share2, Info, MapPin } from "lucide-react";
import { motion, useInView } from "framer-motion";
import { formatAge, getListingTypeColor, getDogPlaceholderGradient } from "@/lib/utils/dog";
import { useToggleFavorite } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import type { Listing } from "@workspace/api-client-react";

interface FeedCardProps {
  listing: Listing;
  isActive: boolean;
}

export function FeedCard({ listing, isActive }: FeedCardProps) {
  const toggleFav = useToggleFavorite();
  const queryClient = useQueryClient();
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { amount: 0.6 });

  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFav.mutate(
      { id: listing.id },
      {
        onSuccess: (data) => {
          // Optimistically update
          queryClient.setQueryData(["/api/listings/recent"], (old: any) => {
            if (!old) return old;
            return old.map((l: Listing) => 
              l.id === listing.id ? { ...l, isFavorited: data.favorited } : l
            );
          });
        }
      }
    );
  };

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (navigator.share) {
      navigator.share({
        title: `${listing.breed} from ${listing.breederName}`,
        text: `Check out this ${listing.breed} on PawList!`,
        url: window.location.origin + `/listings/${listing.id}`,
      }).catch(() => {});
    }
  };

  return (
    <div ref={ref} className="w-full h-[calc(100dvh-4rem)] snap-start relative bg-black flex flex-col overflow-hidden">
      {listing.photoUrl ? (
        <img 
          src={listing.photoUrl} 
          alt={`${listing.breed} dog`} 
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div 
          className="absolute inset-0 w-full h-full flex items-center justify-center"
          style={{ background: getDogPlaceholderGradient(listing.breed) }}
        >
          <span className="text-white/50 text-6xl font-serif">{listing.breed.charAt(0)}</span>
        </div>
      )}
      
      {/* Overlay gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

      {/* Content */}
      <div className="absolute inset-x-0 bottom-0 p-4 pb-8 flex flex-col justify-end">
        <div className="flex justify-between items-end">
          <Link href={`/listings/${listing.id}`} className="flex-1 pr-4 block text-white">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ delay: 0.1 }}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getListingTypeColor(listing.listingType)}`}>
                  {listing.listingType}
                </span>
                {listing.price !== null && (
                  <span className="px-2 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-[10px] font-bold">
                    ${Number(listing.price).toLocaleString()}
                  </span>
                )}
              </div>
              <h2 className="text-3xl font-serif font-bold text-white mb-1 shadow-sm">
                {listing.breed}
              </h2>
              <div className="flex items-center text-white/90 text-sm gap-3 mb-2">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {listing.city}, {listing.state}
                </span>
                <span>•</span>
                <span>{formatAge(listing.ageMonths)}</span>
              </div>
              <p className="text-white/80 text-sm line-clamp-2 max-w-[85%]">
                {listing.bio}
              </p>
              <div className="mt-3 flex items-center gap-2 text-xs text-white/70">
                <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                  <span className="font-serif font-bold text-white">{listing.breederName.charAt(0)}</span>
                </div>
                {listing.breederName}
              </div>
            </motion.div>
          </Link>

          {/* Action buttons vertical */}
          <div className="flex flex-col gap-4 items-center mb-2">
            <motion.button 
              initial={{ scale: 0 }}
              animate={isInView ? { scale: 1 } : { scale: 0 }}
              transition={{ type: "spring", delay: 0.2 }}
              onClick={handleFavorite}
              className="flex flex-col items-center gap-1"
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-md transition-colors ${listing.isFavorited ? 'bg-primary text-white' : 'bg-black/40 text-white'}`}>
                <Heart className="w-6 h-6" fill={listing.isFavorited ? "currentColor" : "none"} />
              </div>
            </motion.button>

            <motion.button 
              initial={{ scale: 0 }}
              animate={isInView ? { scale: 1 } : { scale: 0 }}
              transition={{ type: "spring", delay: 0.3 }}
              onClick={handleShare}
              className="flex flex-col items-center gap-1"
            >
              <div className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white">
                <Share2 className="w-5 h-5" />
              </div>
            </motion.button>
            
            <Link href={`/listings/${listing.id}`}>
              <motion.div 
                initial={{ scale: 0 }}
                animate={isInView ? { scale: 1 } : { scale: 0 }}
                transition={{ type: "spring", delay: 0.4 }}
                className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white mt-1 cursor-pointer"
              >
                <Info className="w-5 h-5" />
              </motion.div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
