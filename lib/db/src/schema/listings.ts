import {
  pgTable,
  serial,
  text,
  integer,
  numeric,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const listingsTable = pgTable("listings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  breederName: text("breeder_name").notNull(),
  contactEmail: text("contact_email").notNull(),
  contactPhone: text("contact_phone"),
  breed: text("breed").notNull(),
  // colors stored as comma-separated list (e.g. "Black,Tan points")
  colors: text("colors").notNull().default(""),
  ageValue: integer("age_value").notNull().default(0),
  ageUnit: text("age_unit").notNull().default("months"), // weeks | months | years
  sex: text("sex").notNull(), // 'Male' | 'Female'
  price: numeric("price", { precision: 10, scale: 2 }),
  city: text("city").notNull(),
  state: text("state").notNull(),
  zip: text("zip"),
  listingType: text("listing_type").notNull(),
  // Stud Service | Female for Breeding | Puppy for Sale | Adult Dog for Sale | Pair for Sale | Upcoming Litter
  bio: text("bio").notNull(),
  photoUrl: text("photo_url"),
  size: text("size"), // small | medium | large | extra-large
  weightLbs: numeric("weight_lbs", { precision: 6, scale: 2 }),
  traits: text("traits"), // comma-separated list
  registration: text("registration"), // AKC | UKC | ABKC | None | etc
  pupBackAccepted: boolean("pup_back_accepted").notNull().default(false),
  pupBackCashRequired: boolean("pup_back_cash_required").default(false),
  pupBackCashAmount: numeric("pup_back_cash_amount", { precision: 10, scale: 2 }),
  pupBackPickOfLitter: text("pup_back_pick_of_litter"), // 1st pick | 2nd pick | 3rd pick | Breeder's choice | Seller's choice | Negotiable | Other
  pupBackTerms: text("pup_back_terms"),
  // Privacy controls
  showEmail: boolean("show_email").notNull().default(true),
  showPhone: boolean("show_phone").notNull().default(true),
  showCity: boolean("show_city").notNull().default(true),
  showState: boolean("show_state").notNull().default(true),
  showZip: boolean("show_zip").notNull().default(false),
  // Approval / scam controls
  isApproved: boolean("is_approved").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertListingSchema = createInsertSchema(listingsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertListing = z.infer<typeof insertListingSchema>;
export type Listing = typeof listingsTable.$inferSelect;
