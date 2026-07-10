import React from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateListing, getGetRecentListingsQueryKey, getGetListingsQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { AppShell } from "@/components/layout/app-shell";
import { useRequireAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useQueryClient } from "@tanstack/react-query";

const LISTING_TYPES = [
  "Puppy for Sale",
  "Adult Dog for Sale",
  "Stud Service",
  "Female for Breeding",
  "Pair for Sale",
  "Upcoming Litter"
] as const;

const createListingSchema = z.object({
  breederName: z.string().min(2, "Required"),
  contactEmail: z.string().email("Invalid email"),
  contactPhone: z.string().optional(),
  breed: z.string().min(2, "Required"),
  color: z.string().min(2, "Required"),
  ageMonths: z.coerce.number().min(0, "Required"),
  sex: z.string().min(1, "Required"),
  price: z.coerce.number().optional(),
  city: z.string().min(2, "Required"),
  state: z.string().min(2, "Required"),
  listingType: z.string().min(1, "Required"),
  bio: z.string().min(10, "Tell us a bit about the dog(s)"),
  photoUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  size: z.string().optional(),
  weightLbs: z.coerce.number().optional(),
  traits: z.string().optional(),
  registration: z.string().optional(),
  pupBackAccepted: z.boolean().default(false),
});

export default function AddListing() {
  const { isLoading: authLoading } = useRequireAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createMutation = useCreateListing();

  const form = useForm<z.infer<typeof createListingSchema>>({
    resolver: zodResolver(createListingSchema),
    defaultValues: {
      breederName: "",
      contactEmail: "",
      contactPhone: "",
      breed: "",
      color: "",
      ageMonths: 0,
      sex: "Male",
      city: "",
      state: "",
      listingType: "Puppy for Sale",
      bio: "",
      photoUrl: "",
      size: "",
      traits: "",
      registration: "",
      pupBackAccepted: false,
    },
  });

  const onSubmit = (values: z.infer<typeof createListingSchema>) => {
    createMutation.mutate(
      { data: { ...values, photoUrl: values.photoUrl || undefined, price: values.price || undefined, weightLbs: values.weightLbs || undefined } },
      {
        onSuccess: (newListing) => {
          queryClient.invalidateQueries({ queryKey: getGetRecentListingsQueryKey({ limit: 20 }) });
          queryClient.invalidateQueries({ queryKey: getGetListingsQueryKey() });
          toast({ title: "Listing created!" });
          setLocation(`/listings/${newListing.id}`);
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Failed to create listing",
            description: "Please check your inputs and try again.",
          });
        }
      }
    );
  };

  if (authLoading) return null;

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto">
        <header className="px-4 pt-12 pb-4 sticky top-0 bg-background/80 backdrop-blur-xl z-10 border-b border-border">
          <h1 className="text-3xl font-serif font-bold text-foreground">Add Listing</h1>
          <p className="text-muted-foreground text-sm mt-1">Share a furry friend with the community</p>
        </header>

        <div className="p-4 pb-24">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="space-y-4 bg-card p-4 rounded-2xl border border-border shadow-sm">
                <h3 className="font-serif font-semibold text-lg text-primary">Basic Info</h3>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="breed" render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Breed</FormLabel>
                      <FormControl><Input placeholder="e.g. Golden Retriever" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="listingType" render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Listing Type</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {LISTING_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="ageMonths" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Age (Months)</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="sex" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sex</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select sex" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="Male">Male</SelectItem>
                          <SelectItem value="Female">Female</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="color" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color</FormLabel>
                      <FormControl><Input placeholder="e.g. Fawn" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="price" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price ($)</FormLabel>
                      <FormControl><Input type="number" placeholder="Optional" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </div>

              <div className="space-y-4 bg-card p-4 rounded-2xl border border-border shadow-sm">
                <h3 className="font-serif font-semibold text-lg text-primary">Details</h3>
                <FormField control={form.control} name="bio" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bio</FormLabel>
                    <FormControl><Textarea placeholder="Tell the community about this dog..." className="min-h-[100px]" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="photoUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Photo URL</FormLabel>
                    <FormControl><Input placeholder="https://..." {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="size" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Size</FormLabel>
                      <FormControl><Input placeholder="e.g. Large" {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="weightLbs" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Weight (lbs)</FormLabel>
                      <FormControl><Input type="number" placeholder="Optional" {...field} /></FormControl>
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="traits" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Traits</FormLabel>
                    <FormControl><Input placeholder="e.g. Good with kids, high energy" {...field} /></FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="registration" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Registration</FormLabel>
                    <FormControl><Input placeholder="e.g. AKC" {...field} /></FormControl>
                  </FormItem>
                )} />
              </div>

              <div className="space-y-4 bg-card p-4 rounded-2xl border border-border shadow-sm">
                <h3 className="font-serif font-semibold text-lg text-primary">Contact & Location</h3>
                <FormField control={form.control} name="breederName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Breeder Name / Kennel</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="contactEmail" render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Email</FormLabel>
                      <FormControl><Input type="email" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="contactPhone" render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Phone</FormLabel>
                      <FormControl><Input type="tel" placeholder="Optional" {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="city" render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="state" render={({ field }) => (
                    <FormItem>
                      <FormLabel>State</FormLabel>
                      <FormControl><Input placeholder="e.g. TX" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </div>

              <div className="bg-card p-4 rounded-2xl border border-border shadow-sm">
                <FormField control={form.control} name="pupBackAccepted" render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base font-serif">Pup-Back Accepted</FormLabel>
                      <p className="text-xs text-muted-foreground">Will you accept a puppy back from a breeding pair?</p>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )} />
              </div>

              <Button type="submit" className="w-full h-14 text-lg font-serif rounded-xl" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Publishing..." : "Publish Listing"}
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </AppShell>
  );
}
