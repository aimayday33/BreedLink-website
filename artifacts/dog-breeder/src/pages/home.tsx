import React from "react";
import { useGetRecentListings, getGetRecentListingsQueryKey } from "@workspace/api-client-react";
import { AppShell } from "@/components/layout/app-shell";
import { FeedCard } from "@/components/FeedCard";
import { Loader2 } from "lucide-react";

export default function Home() {
  const { data: listings, isLoading } = useGetRecentListings(
    { limit: 20 },
    {
      query: {
        queryKey: getGetRecentListingsQueryKey({ limit: 20 })
      }
    }
  );

  return (
    <AppShell>
      <div className="h-[calc(100dvh-4rem)] w-full overflow-y-scroll snap-y snap-mandatory no-scrollbar bg-black">
        {isLoading ? (
          <div className="h-full w-full flex items-center justify-center text-white">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : listings?.length === 0 ? (
          <div className="h-full w-full flex flex-col items-center justify-center text-white/70 p-6 text-center">
            <h2 className="text-2xl font-serif font-bold text-white mb-2">No listings yet</h2>
            <p>Check back later for new furry friends!</p>
          </div>
        ) : (
          listings?.map((listing, i) => (
            <FeedCard key={listing.id} listing={listing} isActive={true} />
          ))
        )}
      </div>
    </AppShell>
  );
}
