import React, { useRef, useState } from "react";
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
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useQueryClient } from "@tanstack/react-query";
import { usePhotoUpload } from "@/hooks/use-photo-upload";
import { COLOR_OPTIONS, PUP_BACK_PICK_OPTIONS } from "@/lib/utils/dog";
import { Camera, X, Loader2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

const LISTING_TYPES = [
  "Puppy for Sale", "Adult Dog for Sale", "Stud Service",
  "Female for Breeding", "Pair for Sale", "Upcoming Litter"
] as const;

const SIZE_OPTIONS = ["Small", "Medium", "Large", "Extra-Large"] as const;
const REGISTRATION_OPTIONS = ["AKC", "UKC", "ABKC", "CKC", "NAPR", "None", "Other"] as const;

const schema = z.object({
  breederName: z.string().min(2, "Required"),
  contactEmail: z.string().email("Invalid email"),
  contactPhone: z.string().optional(),
  breed: z.string().min(2, "Required"),
  colors: z.array(z.string()).min(1, "Select at least one color"),
  ageValue: z.coerce.number().min(0, "Required"),
  ageUnit: z.string().min(1, "Required"),
  sex: z.string().min(1, "Required"),
  price: z.coerce.number().optional(),
  city: z.string().min(2, "Required"),
  state: z.string().min(2, "Required"),
  zip: z.string().optional(),
  listingType: z.string().min(1, "Required"),
  bio: z.string().min(10, "Tell us a bit about the dog(s)"),
  photoUrl: z.string().optional(),
  size: z.string().optional(),
  weightLbs: z.coerce.number().optional(),
  traits: z.string().optional(),
  registration: z.string().optional(),
  pupBackAccepted: z.boolean().default(false),
  pupBackCashRequired: z.boolean().default(false),
  pupBackCashAmount: z.coerce.number().optional(),
  pupBackPickOfLitter: z.string().optional(),
  pupBackTerms: z.string().optional(),
  showEmail: z.boolean().default(true),
  showPhone: z.boolean().default(true),
  showCity: z.boolean().default(true),
  showState: z.boolean().default(true),
  showZip: z.boolean().default(false),
});

type FormValues = z.infer<typeof schema>;

export default function AddListing() {
  const { isLoading: authLoading } = useRequireAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createMutation = useCreateListing();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const { uploadFile, isUploading, progress } = usePhotoUpload({
    onError: () => toast({ variant: "destructive", title: "Upload failed", description: "Could not upload photo." }),
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      breederName: "", contactEmail: "", contactPhone: "",
      breed: "", colors: [], ageValue: 0, ageUnit: "months",
      sex: "Male", city: "", state: "", zip: "",
      listingType: "Puppy for Sale", bio: "", photoUrl: "",
      size: "", traits: "", registration: "",
      pupBackAccepted: false, pupBackCashRequired: false,
      pupBackCashAmount: undefined, pupBackPickOfLitter: "", pupBackTerms: "",
      showEmail: true, showPhone: true, showCity: true, showState: true, showZip: false,
    },
  });

  const pupBackAccepted = form.watch("pupBackAccepted");
  const pupBackCashRequired = form.watch("pupBackCashRequired");

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Local preview
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    // Upload
    const result = await uploadFile(file);
    if (result) {
      form.setValue("photoUrl", result.url);
    }
  };

  const toggleColor = (color: string) => {
    const current = form.getValues("colors");
    if (current.includes(color)) {
      form.setValue("colors", current.filter((c) => c !== color), { shouldValidate: true });
    } else {
      form.setValue("colors", [...current, color], { shouldValidate: true });
    }
  };

  const onSubmit = (values: FormValues) => {
    createMutation.mutate(
      {
        data: {
          ...values,
          price: values.price || undefined,
          weightLbs: values.weightLbs || undefined,
          photoUrl: values.photoUrl || undefined,
          pupBackCashAmount: values.pupBackCashAmount || undefined,
          pupBackPickOfLitter: values.pupBackPickOfLitter || undefined,
          pupBackTerms: values.pupBackTerms || undefined,
          zip: values.zip || undefined,
        }
      },
      {
        onSuccess: (newListing) => {
          queryClient.invalidateQueries({ queryKey: getGetRecentListingsQueryKey({ limit: 20 }) });
          queryClient.invalidateQueries({ queryKey: getGetListingsQueryKey() });
          toast({ title: "Listing published!" });
          setLocation(`/listings/${newListing.id}`);
        },
        onError: () => {
          toast({ variant: "destructive", title: "Failed to create listing", description: "Please check your inputs and try again." });
        }
      }
    );
  };

  if (authLoading) return null;

  const selectedColors = form.watch("colors");

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto">
        <header className="px-4 pt-12 pb-4 sticky top-0 bg-background/80 backdrop-blur-xl z-10 border-b border-border">
          <h1 className="text-3xl font-serif font-bold text-foreground">Add Listing</h1>
          <p className="text-muted-foreground text-sm mt-1">Share a furry friend with the community</p>
        </header>

        <div className="p-4 pb-32">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

              {/* Photo Upload */}
              <div className="bg-card p-4 rounded-2xl border border-border shadow-sm">
                <h3 className="font-serif font-semibold text-lg text-primary mb-3">Photo</h3>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className={cn(
                    "w-full aspect-video rounded-xl border-2 border-dashed transition-colors flex flex-col items-center justify-center gap-3 relative overflow-hidden",
                    photoPreview ? "border-primary/40" : "border-border hover:border-primary/50"
                  )}
                >
                  {photoPreview ? (
                    <>
                      <img src={photoPreview} alt="Preview" className="absolute inset-0 w-full h-full object-cover rounded-xl" />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center rounded-xl opacity-0 hover:opacity-100 transition-opacity">
                        <span className="text-white text-sm font-medium">Change photo</span>
                      </div>
                    </>
                  ) : isUploading ? (
                    <>
                      <Loader2 className="w-8 h-8 text-primary animate-spin" />
                      <span className="text-sm text-muted-foreground">Uploading... {progress}%</span>
                    </>
                  ) : (
                    <>
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <Camera className="w-8 h-8 text-primary" />
                      </div>
                      <span className="text-sm font-medium text-foreground">Insert photo here</span>
                      <span className="text-xs text-muted-foreground">Tap to upload from your device</span>
                    </>
                  )}
                </button>
                {photoPreview && !isUploading && (
                  <button
                    type="button"
                    onClick={() => { setPhotoPreview(null); form.setValue("photoUrl", ""); }}
                    className="mt-2 flex items-center gap-1.5 text-xs text-destructive hover:text-destructive/80"
                  >
                    <X className="w-3 h-3" /> Remove photo
                  </button>
                )}
              </div>

              {/* Basic Info */}
              <div className="space-y-4 bg-card p-4 rounded-2xl border border-border shadow-sm">
                <h3 className="font-serif font-semibold text-lg text-primary">Basic Info</h3>

                <FormField control={form.control} name="breed" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Breed</FormLabel>
                    <FormControl><Input placeholder="e.g. Golden Retriever" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="listingType" render={({ field }) => (
                  <FormItem>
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

                {/* Age */}
                <div className="grid grid-cols-2 gap-3">
                  <FormField control={form.control} name="ageValue" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Age</FormLabel>
                      <FormControl><Input type="number" min="0" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="ageUnit" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unit</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="weeks">Weeks</SelectItem>
                          <SelectItem value="months">Months</SelectItem>
                          <SelectItem value="years">Years</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <FormField control={form.control} name="sex" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sex</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="Male">Male</SelectItem>
                          <SelectItem value="Female">Female</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="price" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price ($)</FormLabel>
                      <FormControl><Input type="number" placeholder="Optional" {...field} /></FormControl>
                    </FormItem>
                  )} />
                </div>

                {/* Color multi-select */}
                <FormField control={form.control} name="colors" render={() => (
                  <FormItem>
                    <FormLabel>Colors / Markings</FormLabel>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {COLOR_OPTIONS.map((color) => {
                        const selected = selectedColors.includes(color);
                        return (
                          <button
                            key={color}
                            type="button"
                            onClick={() => toggleColor(color)}
                            className={cn(
                              "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                              selected
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-background text-foreground border-border hover:border-primary/50"
                            )}
                          >
                            {color}
                          </button>
                        );
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              {/* Details */}
              <div className="space-y-4 bg-card p-4 rounded-2xl border border-border shadow-sm">
                <h3 className="font-serif font-semibold text-lg text-primary">Details</h3>
                <FormField control={form.control} name="bio" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bio</FormLabel>
                    <FormControl><Textarea placeholder="Tell the community about this dog..." className="min-h-[100px]" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-3">
                  <FormField control={form.control} name="size" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Size</FormLabel>
                      <Select value={field.value ?? ""} onValueChange={field.onChange}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {SIZE_OPTIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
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
                    <Select value={field.value ?? ""} onValueChange={field.onChange}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {REGISTRATION_OPTIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )} />
              </div>

              {/* Contact & Location */}
              <div className="space-y-4 bg-card p-4 rounded-2xl border border-border shadow-sm">
                <h3 className="font-serif font-semibold text-lg text-primary">Contact & Location</h3>
                <FormField control={form.control} name="breederName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Breeder Name / Kennel</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="contactEmail" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl><Input type="email" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="contactPhone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl><Input type="tel" placeholder="Optional" {...field} /></FormControl>
                  </FormItem>
                )} />
                <div className="grid grid-cols-3 gap-3">
                  <FormField control={form.control} name="city" render={({ field }) => (
                    <FormItem className="col-span-1">
                      <FormLabel>City</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="state" render={({ field }) => (
                    <FormItem>
                      <FormLabel>State</FormLabel>
                      <FormControl><Input placeholder="TX" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="zip" render={({ field }) => (
                    <FormItem>
                      <FormLabel>ZIP</FormLabel>
                      <FormControl><Input placeholder="Optional" {...field} /></FormControl>
                    </FormItem>
                  )} />
                </div>

                {/* Privacy toggles */}
                <div className="border border-border rounded-xl p-3 space-y-3 bg-background/50">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Privacy Controls</p>
                  {([
                    ["showEmail", "Show email publicly?"],
                    ["showPhone", "Show phone publicly?"],
                    ["showCity", "Show city publicly?"],
                    ["showState", "Show state publicly?"],
                    ["showZip", "Show ZIP publicly?"],
                  ] as const).map(([name, label]) => (
                    <FormField key={name} control={form.control} name={name} render={({ field }) => (
                      <FormItem className="flex items-center justify-between">
                        <FormLabel className="text-sm font-normal text-foreground cursor-pointer">{label}</FormLabel>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )} />
                  ))}
                </div>
              </div>

              {/* Pup Back */}
              <div className="bg-card p-4 rounded-2xl border border-border shadow-sm space-y-4">
                <h3 className="font-serif font-semibold text-lg text-primary">Pup Back</h3>
                <FormField control={form.control} name="pupBackAccepted" render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base font-serif">Pup-Back Accepted?</FormLabel>
                      <p className="text-xs text-muted-foreground">Will you accept a puppy back from a breeding pair?</p>
                    </div>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </FormItem>
                )} />

                {pupBackAccepted && (
                  <div className="space-y-4 border-t border-border pt-4">
                    <FormField control={form.control} name="pupBackCashRequired" render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg">
                        <FormLabel className="font-normal">Is cash also required with the pup back?</FormLabel>
                        <FormControl><Switch checked={field.value ?? false} onCheckedChange={field.onChange} /></FormControl>
                      </FormItem>
                    )} />

                    {pupBackCashRequired && (
                      <FormField control={form.control} name="pupBackCashAmount" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cash Amount Required ($)</FormLabel>
                          <FormControl><Input type="number" placeholder="e.g. 500" {...field} /></FormControl>
                        </FormItem>
                      )} />
                    )}

                    <FormField control={form.control} name="pupBackPickOfLitter" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pick of Litter Required</FormLabel>
                        <Select value={field.value ?? ""} onValueChange={field.onChange}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select pick" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {PUP_BACK_PICK_OPTIONS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="pupBackTerms" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pup Back Terms / Details</FormLabel>
                        <FormControl><Textarea placeholder="Describe any additional pup back terms..." className="min-h-[80px]" {...field} /></FormControl>
                      </FormItem>
                    )} />
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full h-14 text-lg font-serif rounded-xl" disabled={createMutation.isPending || isUploading}>
                {createMutation.isPending ? "Publishing..." : isUploading ? `Uploading photo... ${progress}%` : "Publish Listing"}
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </AppShell>
  );
}
