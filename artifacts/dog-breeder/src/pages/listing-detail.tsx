import React from "react";
import { useParams, useLocation } from "wouter";
import { useGetListing, getGetListingQueryKey, useToggleFavorite, useReportListing, getGetRecentListingsQueryKey } from "@workspace/api-client-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Heart, ChevronLeft, MapPin, Share2, AlertTriangle, ShieldCheck, Dog, User, Phone, Mail, Loader2, MessageCircle } from "lucide-react";
import { formatAge, getListingTypeColor, getDogPlaceholderGradient } from "@/lib/utils/dog";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";

export default function ListingDetail() {
  const { id } = useParams();
  const listingId = id ? parseInt(id, 10) : 0;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();

  const { data: listing, isLoading } = useGetListing(listingId, {
    query: { enabled: !!listingId, queryKey: getGetListingQueryKey(listingId) }
  });

  const toggleFav = useToggleFavorite();
  const handleFavorite = () => {
    if (!listing) return;
    if (!isAuthenticated) { setLocation("/login"); return; }
    toggleFav.mutate(
      { id: listing.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetListingQueryKey(listingId) });
          queryClient.invalidateQueries({ queryKey: getGetRecentListingsQueryKey({ limit: 20 }) });
        }
      }
    );
  };

  const handleShare = () => {
    if (navigator.share && listing) {
      navigator.share({
        title: `${listing.breed} from ${listing.breederName}`,
        text: `Check out this ${listing.breed} on PawList!`,
        url: window.location.href,
      }).catch(() => {});
    }
  };

  const reportMutation = useReportListing();
  const [reportReason, setReportReason] = React.useState("");
  const [reportOpen, setReportOpen] = React.useState(false);

  const handleReport = () => {
    if (!listing) return;
    reportMutation.mutate(
      { id: listing.id, data: { reason: "User reported", details: reportReason } },
      {
        onSuccess: () => {
          setReportOpen(false);
          setReportReason("");
          toast({ title: "Listing reported", description: "Thank you for keeping our community safe." });
        }
      }
    );
  };

  if (isLoading) {
    return (
      <AppShell hideNav>
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppShell>
    );
  }

  if (!listing) {
    return (
      <AppShell hideNav>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <Dog className="w-16 h-16 text-muted-foreground opacity-20 mb-4" />
          <h2 className="text-xl font-serif font-bold text-foreground">Listing not found</h2>
          <Button onClick={() => setLocation("/")} variant="outline" className="mt-4">Back to Feed</Button>
        </div>
      </AppShell>
    );
  }

  const colorsDisplay = listing.colors?.length > 0 ? listing.colors.join(", ") : null;

  return (
    <AppShell hideNav>
      <div className="flex-1 overflow-y-auto bg-background pb-24 relative">
        {/* Header Photo */}
        <div className="w-full aspect-[4/5] relative bg-black shrink-0">
          <div className="absolute top-0 left-0 right-0 p-4 z-10 flex justify-between items-start pt-safe">
            <Button variant="ghost" size="icon" className="rounded-full bg-black/20 backdrop-blur-md text-white border-0 hover:bg-black/40 h-10 w-10" onClick={() => setLocation("/")}>
              <ChevronLeft className="w-6 h-6" />
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" size="icon" className="rounded-full bg-black/20 backdrop-blur-md text-white border-0 hover:bg-black/40 h-10 w-10" onClick={handleShare}>
                <Share2 className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost" size="icon"
                className={`rounded-full backdrop-blur-md border-0 h-10 w-10 ${listing.isFavorited ? 'bg-primary text-white hover:bg-primary/90' : 'bg-black/20 text-white hover:bg-black/40'}`}
                onClick={handleFavorite}
              >
                <Heart className="w-5 h-5" fill={listing.isFavorited ? "currentColor" : "none"} />
              </Button>
            </div>
          </div>

          {listing.photoUrl ? (
            <img src={listing.photoUrl} alt={listing.breed} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center" style={{ background: getDogPlaceholderGradient(listing.breed) }}>
              <span className="text-white/50 text-8xl font-serif">{listing.breed.charAt(0)}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent top-1/2" />
        </div>

        {/* Content */}
        <div className="px-5 -mt-20 relative z-10">
          <div className="flex flex-wrap gap-2 mb-3">
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${getListingTypeColor(listing.listingType)}`}>
              {listing.listingType}
            </span>
            <span className="px-3 py-1 rounded-full bg-accent text-accent-foreground text-xs font-bold uppercase tracking-wider shadow-sm">
              {formatAge(listing.ageValue, listing.ageUnit)}
            </span>
            {listing.pupBackAccepted && (
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wider shadow-sm flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Pup-back
              </span>
            )}
          </div>

          <div className="flex justify-between items-start mb-4">
            <h1 className="text-4xl font-serif font-bold text-foreground leading-tight">{listing.breed}</h1>
            {listing.price !== null && (
              <div className="text-right shrink-0 ml-4 bg-primary/10 text-primary px-3 py-1.5 rounded-xl">
                <span className="text-xl font-bold">${Number(listing.price).toLocaleString()}</span>
              </div>
            )}
          </div>

          {(listing.showCity || listing.showState) && (
            <div className="flex items-center text-muted-foreground gap-1.5 mb-6">
              <MapPin className="w-4 h-4 shrink-0 text-primary" />
              <span className="font-medium text-foreground">
                {listing.showCity ? listing.city : ""}
                {listing.showCity && listing.showState ? ", " : ""}
                {listing.showState ? listing.state : ""}
              </span>
            </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="bg-card p-3 rounded-2xl border border-border shadow-sm flex flex-col justify-center items-center text-center">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Sex</span>
              <span className="font-serif text-lg text-foreground">{listing.sex}</span>
            </div>
            {colorsDisplay && (
              <div className="bg-card p-3 rounded-2xl border border-border shadow-sm flex flex-col justify-center items-center text-center">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Colors</span>
                <span className="font-serif text-sm text-foreground text-center leading-tight">{colorsDisplay}</span>
              </div>
            )}
            {listing.size && (
              <div className="bg-card p-3 rounded-2xl border border-border shadow-sm flex flex-col justify-center items-center text-center">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Size</span>
                <span className="font-serif text-lg text-foreground">{listing.size}</span>
              </div>
            )}
            {listing.weightLbs !== null && (
              <div className="bg-card p-3 rounded-2xl border border-border shadow-sm flex flex-col justify-center items-center text-center">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Weight</span>
                <span className="font-serif text-lg text-foreground">{listing.weightLbs} lbs</span>
              </div>
            )}
          </div>

          <div className="mb-8">
            <h3 className="font-serif font-bold text-xl text-foreground mb-3">About</h3>
            <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{listing.bio}</p>
          </div>

          {(listing.traits || listing.registration) && (
            <div className="mb-8 space-y-4">
              {listing.traits && (
                <div>
                  <h3 className="font-serif font-bold text-xl text-foreground mb-2">Traits</h3>
                  <div className="flex flex-wrap gap-2">
                    {listing.traits.split(',').map(t => t.trim()).map(t => (
                      <span key={t} className="px-3 py-1.5 bg-card border border-border rounded-lg text-sm text-foreground shadow-sm">{t}</span>
                    ))}
                  </div>
                </div>
              )}
              {listing.registration && (
                <div>
                  <h3 className="font-serif font-bold text-xl text-foreground mb-2">Registration</h3>
                  <p className="text-muted-foreground">{listing.registration}</p>
                </div>
              )}
            </div>
          )}

          {/* Pup Back Terms */}
          {listing.pupBackAccepted && (listing.pupBackTerms || listing.pupBackPickOfLitter || listing.pupBackCashRequired) && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 mb-6">
              <h3 className="font-serif font-bold text-lg text-emerald-900 mb-3 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5" /> Pup-Back Terms
              </h3>
              <div className="space-y-2 text-sm text-emerald-900">
                {listing.pupBackPickOfLitter && (
                  <div className="flex items-start gap-2">
                    <span className="font-semibold whitespace-nowrap">Pick Required:</span>
                    <span>{listing.pupBackPickOfLitter}</span>
                  </div>
                )}
                {listing.pupBackCashRequired && (
                  <div className="flex items-start gap-2">
                    <span className="font-semibold whitespace-nowrap">Cash Also Required:</span>
                    <span>Yes{listing.pupBackCashAmount ? ` — $${Number(listing.pupBackCashAmount).toLocaleString()}` : ""}</span>
                  </div>
                )}
                {listing.pupBackTerms && (
                  <div>
                    <span className="font-semibold block mb-1">Details:</span>
                    <p className="text-emerald-800 leading-relaxed">{listing.pupBackTerms}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Breeder Card */}
          <div className="bg-card rounded-2xl p-5 border border-border shadow-sm mb-4">
            <h3 className="font-serif font-bold text-xl text-foreground mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-primary" /> Breeder
            </h3>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 rounded-full bg-accent flex items-center justify-center shrink-0">
                <span className="font-serif font-bold text-2xl text-accent-foreground">{listing.breederName.charAt(0)}</span>
              </div>
              <div>
                <h4 className="font-bold text-foreground">{listing.breederName}</h4>
                <p className="text-sm text-muted-foreground">Verified Breeder</p>
              </div>
            </div>

            {/* Message button */}
            <Button
              className="w-full mb-3 flex items-center gap-2 rounded-xl"
              onClick={() => {
                if (!isAuthenticated) { setLocation("/login"); return; }
                setLocation(`/inbox/${listing.userId}`);
              }}
            >
              <MessageCircle className="w-4 h-4" /> Message Breeder
            </Button>

            <div className="space-y-3">
              {listing.showEmail && (
                <a href={`mailto:${listing.contactEmail}`} className="flex items-center gap-3 w-full p-3 rounded-xl bg-background border border-border hover:bg-accent/50 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div className="text-left overflow-hidden">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Email</p>
                    <p className="font-medium text-foreground truncate">{listing.contactEmail}</p>
                  </div>
                </a>
              )}
              {listing.showPhone && listing.contactPhone && (
                <a href={`tel:${listing.contactPhone}`} className="flex items-center gap-3 w-full p-3 rounded-xl bg-background border border-border hover:bg-accent/50 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-primary" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Phone</p>
                    <p className="font-medium text-foreground">{listing.contactPhone}</p>
                  </div>
                </a>
              )}
              {!listing.showEmail && !listing.showPhone && (
                <p className="text-sm text-muted-foreground text-center py-2">Contact details are private — use the Message button above.</p>
              )}
            </div>
          </div>

          <div className="flex justify-center mb-8">
            <Dialog open={reportOpen} onOpenChange={setReportOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" className="text-muted-foreground hover:text-destructive flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" /> Report this listing
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[360px] rounded-2xl">
                <DialogHeader>
                  <DialogTitle className="font-serif text-xl text-foreground">Report Listing</DialogTitle>
                  <DialogDescription>Is there something wrong with this listing? Let us know.</DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <Textarea
                    placeholder="Details about the issue..."
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="min-h-[100px]"
                  />
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setReportOpen(false)}>Cancel</Button>
                  <Button variant="destructive" onClick={handleReport} disabled={!reportReason.trim() || reportMutation.isPending}>
                    {reportMutation.isPending ? "Reporting..." : "Submit Report"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
