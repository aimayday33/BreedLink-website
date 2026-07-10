import React, { useState } from "react";
import { useGetListings, getGetListingsQueryKey } from "@workspace/api-client-react";
import { AppShell } from "@/components/layout/app-shell";
import { ListingCard } from "@/components/ListingCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Filter, Loader2, Search as SearchIcon, SlidersHorizontal, X } from "lucide-react";
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useDebounce } from "@/hooks/use-debounce";
import { COLOR_OPTIONS } from "@/lib/utils/dog";
import { cn } from "@/lib/utils";

const LISTING_TYPES = [
  "Puppy for Sale", "Adult Dog for Sale", "Stud Service",
  "Female for Breeding", "Pair for Sale", "Upcoming Litter"
];

const SIZE_OPTIONS = ["Small", "Medium", "Large", "Extra-Large"];

interface Filters {
  breed: string;
  location: string;
  listingType: string;
  minPrice: string;
  maxPrice: string;
  sex: string;
  ageUnit: string;
  minAge: string;
  maxAge: string;
  size: string;
  registration: string;
  selectedColors: string[];
  pupBackAccepted: boolean | null;
}

const defaultFilters: Filters = {
  breed: "", location: "", listingType: "", minPrice: "", maxPrice: "",
  sex: "", ageUnit: "", minAge: "", maxAge: "", size: "", registration: "",
  selectedColors: [], pupBackAccepted: null,
};

function hasActiveFilters(f: Filters) {
  return !!(
    f.breed || f.location || f.listingType || f.minPrice || f.maxPrice ||
    f.sex || f.ageUnit || f.minAge || f.maxAge || f.size || f.registration ||
    f.selectedColors.length > 0 || f.pupBackAccepted !== null
  );
}

export default function Search() {
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const set = <K extends keyof Filters>(key: K, val: Filters[K]) =>
    setFilters((f) => ({ ...f, [key]: val }));

  const db = useDebounce(filters.breed, 300);
  const dl = useDebounce(filters.location, 300);
  const active = hasActiveFilters(filters);

  const queryParams = {
    breed: db || undefined,
    location: dl || undefined,
    listingType: filters.listingType && filters.listingType !== "all" ? filters.listingType : undefined,
    minPrice: filters.minPrice ? Number(filters.minPrice) : undefined,
    maxPrice: filters.maxPrice ? Number(filters.maxPrice) : undefined,
    sex: filters.sex && filters.sex !== "all" ? filters.sex : undefined,
    ageUnit: filters.ageUnit && filters.ageUnit !== "all" ? filters.ageUnit : undefined,
    minAge: filters.minAge ? Number(filters.minAge) : undefined,
    maxAge: filters.maxAge ? Number(filters.maxAge) : undefined,
    size: filters.size && filters.size !== "all" ? filters.size : undefined,
    registration: filters.registration || undefined,
    colors: filters.selectedColors.length > 0 ? filters.selectedColors.join(",") : undefined,
    pupBackAccepted: filters.pupBackAccepted ?? undefined,
    limit: 50,
  };

  const { data: pageData, isLoading } = useGetListings(queryParams, {
    query: {
      queryKey: getGetListingsQueryKey(queryParams),
      enabled: active,
    }
  });

  const toggleColor = (color: string) => {
    const cur = filters.selectedColors;
    set("selectedColors", cur.includes(color) ? cur.filter((c) => c !== color) : [...cur, color]);
  };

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
                  placeholder="Search by breed..."
                  className="pl-9 h-11 bg-background border-border rounded-xl"
                  value={filters.breed}
                  onChange={(e) => set("breed", e.target.value)}
                />
              </div>
              <CollapsibleTrigger asChild>
                <Button variant={isOpen ? "secondary" : "outline"} size="icon" className="h-11 w-11 rounded-xl shrink-0 relative">
                  <SlidersHorizontal className="w-4 h-4" />
                  {active && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full" />
                  )}
                </Button>
              </CollapsibleTrigger>
            </div>

            <CollapsibleContent className="space-y-4 pt-2">
              {/* Row 1: Location + Listing Type */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground ml-1">Location</label>
                  <Input placeholder="City or State" className="h-10 bg-background" value={filters.location}
                    onChange={(e) => set("location", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground ml-1">Listing Type</label>
                  <Select value={filters.listingType} onValueChange={(v) => set("listingType", v)}>
                    <SelectTrigger className="h-10 bg-background"><SelectValue placeholder="All types" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All types</SelectItem>
                      {LISTING_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Row 2: Sex + Size */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground ml-1">Sex</label>
                  <Select value={filters.sex} onValueChange={(v) => set("sex", v)}>
                    <SelectTrigger className="h-10 bg-background"><SelectValue placeholder="Any sex" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Any sex</SelectItem>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground ml-1">Size</label>
                  <Select value={filters.size} onValueChange={(v) => set("size", v)}>
                    <SelectTrigger className="h-10 bg-background"><SelectValue placeholder="Any size" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Any size</SelectItem>
                      {SIZE_OPTIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Row 3: Age */}
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground ml-1">Min Age</label>
                  <Input type="number" placeholder="0" className="h-10 bg-background" value={filters.minAge}
                    onChange={(e) => set("minAge", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground ml-1">Max Age</label>
                  <Input type="number" placeholder="Any" className="h-10 bg-background" value={filters.maxAge}
                    onChange={(e) => set("maxAge", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground ml-1">Unit</label>
                  <Select value={filters.ageUnit} onValueChange={(v) => set("ageUnit", v)}>
                    <SelectTrigger className="h-10 bg-background"><SelectValue placeholder="Unit" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Any</SelectItem>
                      <SelectItem value="weeks">Weeks</SelectItem>
                      <SelectItem value="months">Months</SelectItem>
                      <SelectItem value="years">Years</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Row 4: Price */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground ml-1">Min Price ($)</label>
                  <Input type="number" placeholder="$ Any" className="h-10 bg-background" value={filters.minPrice}
                    onChange={(e) => set("minPrice", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground ml-1">Max Price ($)</label>
                  <Input type="number" placeholder="$ Any" className="h-10 bg-background" value={filters.maxPrice}
                    onChange={(e) => set("maxPrice", e.target.value)} />
                </div>
              </div>

              {/* Row 5: Pup Back */}
              <div className="flex items-center gap-3">
                <Button
                  type="button" size="sm" variant={filters.pupBackAccepted === true ? "default" : "outline"}
                  className="rounded-full text-xs h-8"
                  onClick={() => set("pupBackAccepted", filters.pupBackAccepted === true ? null : true)}
                >
                  Pup-Back Accepted
                </Button>
              </div>

              {/* Colors */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground ml-1">Colors / Markings</label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_OPTIONS.map((color) => {
                    const sel = filters.selectedColors.includes(color);
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => toggleColor(color)}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                          sel ? "bg-primary text-primary-foreground border-primary" : "bg-background text-foreground border-border hover:border-primary/40"
                        )}
                      >
                        {color}
                      </button>
                    );
                  })}
                </div>
              </div>

              {active && (
                <Button variant="ghost" size="sm" className="w-full text-muted-foreground flex items-center gap-1.5"
                  onClick={() => setFilters(defaultFilters)}>
                  <X className="w-3.5 h-3.5" /> Clear all filters
                </Button>
              )}
            </CollapsibleContent>
          </Collapsible>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-24 bg-background">
          {!active ? (
            <div className="flex flex-col items-center justify-center py-24 px-6 text-center text-muted-foreground">
              <SearchIcon className="w-14 h-14 mb-4 opacity-20" />
              <h3 className="text-lg font-serif font-bold text-foreground mb-1">Find your perfect pup</h3>
              <p className="text-sm">Enter a breed name or tap <span className="font-medium">⊞ Filters</span> to narrow results.</p>
            </div>
          ) : isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : pageData?.listings?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 px-6 text-center text-muted-foreground">
              <Filter className="w-12 h-12 mb-4 opacity-20" />
              <h3 className="text-lg font-serif font-bold text-foreground mb-1">No matches found</h3>
              <p className="text-sm">Try adjusting your filters.</p>
              <Button variant="outline" className="mt-6" onClick={() => setFilters(defaultFilters)}>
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
