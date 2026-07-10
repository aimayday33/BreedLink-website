import React, { useState } from "react";
import { useGetListings, getGetListingsQueryKey } from "@workspace/api-client-react";
import { AppShell } from "@/components/layout/app-shell";
import { ListingCard } from "@/components/ListingCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Filter, Loader2, Search as SearchIcon, SlidersHorizontal } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useDebounce } from "@/hooks/use-debounce";

const LISTING_TYPES = [
  "Puppy for Sale",
  "Adult Dog for Sale",
  "Stud Service",
  "Female for Breeding",
  "Pair for Sale",
  "Upcoming Litter"
];

export default function Search() {
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState({
    breed: "",
    location: "",
    listingType: "",
    maxPrice: "",
  });

  const debouncedBreed = useDebounce(filters.breed, 300);
  const debouncedLocation = useDebounce(filters.location, 300);
  const debouncedMaxPrice = useDebounce(filters.maxPrice, 300);

  const { data: pageData, isLoading } = useGetListings(
    {
      breed: debouncedBreed || undefined,
      location: debouncedLocation || undefined,
      listingType: filters.listingType && filters.listingType !== "all" ? filters.listingType : undefined,
      maxPrice: debouncedMaxPrice ? Number(debouncedMaxPrice) : undefined,
      limit: 50,
    },
    {
      query: {
        queryKey: getGetListingsQueryKey({
          breed: debouncedBreed || undefined,
          location: debouncedLocation || undefined,
          listingType: filters.listingType && filters.listingType !== "all" ? filters.listingType : undefined,
          maxPrice: debouncedMaxPrice ? Number(debouncedMaxPrice) : undefined,
          limit: 50,
        })
      }
    }
  );

  return (
    <AppShell>
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="px-4 pt-12 pb-4 bg-card border-b border-border shrink-0 z-10">
          <h1 className="text-3xl font-serif font-bold text-foreground mb-4">Search</h1>
          
          <Collapsible open={isOpen} onOpenChange={setIsOpen} className="w-full space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input 
                  placeholder="Search breed..." 
                  className="pl-9 h-11 bg-background border-border rounded-xl"
                  value={filters.breed}
                  onChange={(e) => setFilters(f => ({ ...f, breed: e.target.value }))}
                />
              </div>
              <CollapsibleTrigger asChild>
                <Button variant={isOpen ? "secondary" : "outline"} size="icon" className="h-11 w-11 rounded-xl shrink-0">
                  <SlidersHorizontal className="w-4 h-4" />
                </Button>
              </CollapsibleTrigger>
            </div>
            
            <CollapsibleContent className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground ml-1">Location (City/State)</label>
                  <Input 
                    placeholder="e.g. Austin, TX" 
                    className="h-10 bg-background"
                    value={filters.location}
                    onChange={(e) => setFilters(f => ({ ...f, location: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground ml-1">Max Price</label>
                  <Input 
                    type="number" 
                    placeholder="$ Any" 
                    className="h-10 bg-background"
                    value={filters.maxPrice}
                    onChange={(e) => setFilters(f => ({ ...f, maxPrice: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground ml-1">Listing Type</label>
                <Select value={filters.listingType} onValueChange={(v) => setFilters(f => ({ ...f, listingType: v }))}>
                  <SelectTrigger className="h-10 bg-background">
                    <SelectValue placeholder="All types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All types</SelectItem>
                    {LISTING_TYPES.map(t => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-24 bg-background">
          {isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : pageData?.listings?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 px-6 text-center text-muted-foreground">
              <Filter className="w-12 h-12 mb-4 opacity-20" />
              <h3 className="text-lg font-serif font-bold text-foreground mb-1">No matches found</h3>
              <p className="text-sm">Try adjusting your filters to find what you're looking for.</p>
              <Button 
                variant="outline" 
                className="mt-6"
                onClick={() => setFilters({ breed: "", location: "", listingType: "", maxPrice: "" })}
              >
                Clear all filters
              </Button>
            </div>
          ) : (
            pageData?.listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
