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
  color: text("color").notNull(),
  ageMonths: integer("age_months").notNull(),
  sex: text("sex").notNull(), // 'male' | 'female'
  price: numeric("price", { precision: 10, scale: 2 }),
  city: text("city").notNull(),
  state: text("state").notNull(),
  listingType: text("listing_type").notNull(),
  // Stud Service | Female for Breeding | Puppy for Sale | Adult Dog for Sale | Pair for Sale | Upcoming Litter
  bio: text("bio").notNull(),
  photoUrl: text("photo_url"),
  size: text("size"), // small | medium | large | extra-large
  weightLbs: numeric("weight_lbs", { precision: 6, scale: 2 }),
  traits: text("traits"), // comma-separated list
  registration: text("registration"), // AKC | UKC | ABKC | None | etc
  pupBackAccepted: boolean("pup_back_accepted").notNull().default(false),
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
