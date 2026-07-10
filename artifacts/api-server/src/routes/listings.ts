import { Router } from "express";
import { db } from "@workspace/db";
import { listingsTable, favoritesTable, reportsTable } from "@workspace/db";
import { eq, and, ilike, gte, lte, desc, sql, inArray } from "drizzle-orm";
import {
  CreateListingBody,
  UpdateListingBody,
  GetListingsQueryParams,
} from "@workspace/api-zod";

const router = Router();

/** Convert comma-separated colors string to array */
function parseColors(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

/** Convert colors array to comma-separated string for DB storage */
function serializeColors(arr: string[] | undefined | null): string {
  if (!arr || arr.length === 0) return "";
  return arr.join(",");
}

function formatListing(listing: any, favoritedIds: Set<number>) {
  return {
    id: listing.id,
    userId: listing.userId,
    breederName: listing.breederName,
    contactEmail: listing.contactEmail,
    contactPhone: listing.contactPhone ?? null,
    breed: listing.breed,
    colors: parseColors(listing.colors),
    ageValue: listing.ageValue ?? 0,
    ageUnit: listing.ageUnit ?? "months",
    sex: listing.sex,
    price: listing.price !== null ? parseFloat(listing.price) : null,
    city: listing.city,
    state: listing.state,
    zip: listing.zip ?? null,
    listingType: listing.listingType,
    bio: listing.bio,
    photoUrl: listing.photoUrl ?? null,
    size: listing.size ?? null,
    weightLbs:
      listing.weightLbs !== null ? parseFloat(listing.weightLbs) : null,
    traits: listing.traits ?? null,
    registration: listing.registration ?? null,
    pupBackAccepted: listing.pupBackAccepted,
    pupBackCashRequired: listing.pupBackCashRequired ?? null,
    pupBackCashAmount: listing.pupBackCashAmount
      ? parseFloat(listing.pupBackCashAmount)
      : null,
    pupBackPickOfLitter: listing.pupBackPickOfLitter ?? null,
    pupBackTerms: listing.pupBackTerms ?? null,
    showEmail: listing.showEmail ?? true,
    showPhone: listing.showPhone ?? true,
    showCity: listing.showCity ?? true,
    showState: listing.showState ?? true,
    showZip: listing.showZip ?? false,
    isApproved: listing.isApproved ?? true,
    isFavorited: favoritedIds.has(listing.id),
    createdAt: listing.createdAt.toISOString(),
    updatedAt: listing.updatedAt.toISOString(),
  };
}

async function getFavoritedIds(userId: number | undefined): Promise<Set<number>> {
  if (!userId) return new Set();
  const favs = await db
    .select({ listingId: favoritesTable.listingId })
    .from(favoritesTable)
    .where(eq(favoritesTable.userId, userId));
  return new Set(favs.map((f) => f.listingId));
}

// GET /api/listings
router.get("/listings", async (req, res) => {
  const userId = (req.session as any)?.userId;
  const parsed = GetListingsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query parameters" });
    return;
  }
  const {
    breed,
    location,
    listingType,
    minAge,
    maxAge,
    ageUnit,
    minPrice,
    maxPrice,
    colors,
    sex,
    size,
    registration,
    pupBackAccepted,
    page = 1,
    limit = 20,
  } = parsed.data;

  const conditions: any[] = [eq(listingsTable.isApproved, true)];
  if (breed) conditions.push(ilike(listingsTable.breed, `%${breed}%`));
  if (listingType) conditions.push(eq(listingsTable.listingType, listingType));
  if (sex) conditions.push(eq(listingsTable.sex, sex));
  if (size) conditions.push(eq(listingsTable.size, size));
  if (registration)
    conditions.push(ilike(listingsTable.registration, `%${registration}%`));
  if (pupBackAccepted !== undefined)
    conditions.push(eq(listingsTable.pupBackAccepted, pupBackAccepted));
  if (minAge !== undefined)
    conditions.push(gte(listingsTable.ageValue, minAge));
  if (maxAge !== undefined)
    conditions.push(lte(listingsTable.ageValue, maxAge));
  if (ageUnit)
    conditions.push(eq(listingsTable.ageUnit, ageUnit));
  if (minPrice !== undefined)
    conditions.push(
      gte(sql`CAST(${listingsTable.price} AS numeric)`, minPrice),
    );
  if (maxPrice !== undefined)
    conditions.push(
      lte(sql`CAST(${listingsTable.price} AS numeric)`, maxPrice),
    );
  if (location) {
    conditions.push(
      sql`(${ilike(listingsTable.city, `%${location}%`)} OR ${ilike(listingsTable.state, `%${location}%`)})`,
    );
  }
  // colors is a comma-separated filter like "Black,Merle" — match any of them
  if (colors) {
    const colorList = colors.split(",").map((c: string) => c.trim()).filter(Boolean);
    if (colorList.length > 0) {
      const colorConditions = colorList.map((c: string) =>
        ilike(listingsTable.colors, `%${c}%`),
      );
      conditions.push(sql`(${colorConditions.reduce((a: any, b: any) => sql`${a} OR ${b}`)})`);
    }
  }

  const offset = (page - 1) * limit;
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, countResult] = await Promise.all([
    db
      .select()
      .from(listingsTable)
      .where(where)
      .orderBy(desc(listingsTable.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(listingsTable)
      .where(where),
  ]);

  const total = countResult[0]?.count ?? 0;
  const favoritedIds = await getFavoritedIds(userId);

  res.json({
    listings: rows.map((l) => formatListing(l, favoritedIds)),
    total,
    page,
    limit,
    hasMore: offset + rows.length < total,
  });
});

// GET /api/listings/recent
router.get("/listings/recent", async (req, res) => {
  const userId = (req.session as any)?.userId;
  const limit = parseInt(req.query.limit as string) || 10;
  const rows = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.isApproved, true))
    .orderBy(desc(listingsTable.createdAt))
    .limit(limit);
  const favoritedIds = await getFavoritedIds(userId);
  res.json(rows.map((l) => formatListing(l, favoritedIds)));
});

// GET /api/listings/:id
router.get("/listings/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const userId = (req.session as any)?.userId;
  const [listing] = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.id, id))
    .limit(1);
  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  const favoritedIds = await getFavoritedIds(userId);
  res.json(formatListing(listing, favoritedIds));
});

// POST /api/listings
router.post("/listings", async (req, res) => {
  const userId = (req.session as any)?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const parsed = CreateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  const [listing] = await db
    .insert(listingsTable)
    .values({
      userId,
      breederName: data.breederName,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      breed: data.breed,
      colors: serializeColors(data.colors),
      ageValue: data.ageValue,
      ageUnit: data.ageUnit,
      sex: data.sex,
      price: data.price?.toString(),
      city: data.city,
      state: data.state,
      zip: data.zip,
      listingType: data.listingType,
      bio: data.bio,
      photoUrl: data.photoUrl,
      size: data.size,
      weightLbs: data.weightLbs?.toString(),
      traits: data.traits,
      registration: data.registration,
      pupBackAccepted: data.pupBackAccepted ?? false,
      pupBackCashRequired: data.pupBackCashRequired ?? false,
      pupBackCashAmount: data.pupBackCashAmount?.toString(),
      pupBackPickOfLitter: data.pupBackPickOfLitter,
      pupBackTerms: data.pupBackTerms,
      showEmail: data.showEmail ?? true,
      showPhone: data.showPhone ?? true,
      showCity: data.showCity ?? true,
      showState: data.showState ?? true,
      showZip: data.showZip ?? false,
      isApproved: true,
    })
    .returning();
  res.status(201).json(formatListing(listing, new Set()));
});

// PATCH /api/listings/:id
router.patch("/listings/:id", async (req, res) => {
  const userId = (req.session as any)?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [existing] = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.id, id))
    .limit(1);
  if (!existing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  if (existing.userId !== userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const parsed = UpdateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const data = parsed.data;
  const updateData: any = { updatedAt: new Date() };
  if (data.breederName !== undefined) updateData.breederName = data.breederName;
  if (data.contactEmail !== undefined) updateData.contactEmail = data.contactEmail;
  if (data.contactPhone !== undefined) updateData.contactPhone = data.contactPhone;
  if (data.breed !== undefined) updateData.breed = data.breed;
  if (data.colors !== undefined) updateData.colors = serializeColors(data.colors);
  if (data.ageValue !== undefined) updateData.ageValue = data.ageValue;
  if (data.ageUnit !== undefined) updateData.ageUnit = data.ageUnit;
  if (data.sex !== undefined) updateData.sex = data.sex;
  if (data.price !== undefined) updateData.price = data.price?.toString();
  if (data.city !== undefined) updateData.city = data.city;
  if (data.state !== undefined) updateData.state = data.state;
  if (data.zip !== undefined) updateData.zip = data.zip;
  if (data.listingType !== undefined) updateData.listingType = data.listingType;
  if (data.bio !== undefined) updateData.bio = data.bio;
  if (data.photoUrl !== undefined) updateData.photoUrl = data.photoUrl;
  if (data.size !== undefined) updateData.size = data.size;
  if (data.weightLbs !== undefined) updateData.weightLbs = data.weightLbs?.toString();
  if (data.traits !== undefined) updateData.traits = data.traits;
  if (data.registration !== undefined) updateData.registration = data.registration;
  if (data.pupBackAccepted !== undefined) updateData.pupBackAccepted = data.pupBackAccepted;
  if (data.pupBackCashRequired !== undefined) updateData.pupBackCashRequired = data.pupBackCashRequired;
  if (data.pupBackCashAmount !== undefined) updateData.pupBackCashAmount = data.pupBackCashAmount?.toString();
  if (data.pupBackPickOfLitter !== undefined) updateData.pupBackPickOfLitter = data.pupBackPickOfLitter;
  if (data.pupBackTerms !== undefined) updateData.pupBackTerms = data.pupBackTerms;
  if (data.showEmail !== undefined) updateData.showEmail = data.showEmail;
  if (data.showPhone !== undefined) updateData.showPhone = data.showPhone;
  if (data.showCity !== undefined) updateData.showCity = data.showCity;
  if (data.showState !== undefined) updateData.showState = data.showState;
  if (data.showZip !== undefined) updateData.showZip = data.showZip;

  const [updated] = await db
    .update(listingsTable)
    .set(updateData)
    .where(eq(listingsTable.id, id))
    .returning();
  const favoritedIds = await getFavoritedIds(userId);
  res.json(formatListing(updated, favoritedIds));
});

// DELETE /api/listings/:id
router.delete("/listings/:id", async (req, res) => {
  const userId = (req.session as any)?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [existing] = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.id, id))
    .limit(1);
  if (!existing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  if (existing.userId !== userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  await db.delete(listingsTable).where(eq(listingsTable.id, id));
  res.json({ message: "Listing deleted" });
});

// POST /api/listings/:id/favorite
router.post("/listings/:id/favorite", async (req, res) => {
  const userId = (req.session as any)?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [targetListing] = await db
    .select({ id: listingsTable.id })
    .from(listingsTable)
    .where(eq(listingsTable.id, id))
    .limit(1);
  if (!targetListing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  const existing = await db
    .select()
    .from(favoritesTable)
    .where(
      and(
        eq(favoritesTable.userId, userId),
        eq(favoritesTable.listingId, id),
      ),
    )
    .limit(1);
  if (existing.length > 0) {
    await db
      .delete(favoritesTable)
      .where(
        and(
          eq(favoritesTable.userId, userId),
          eq(favoritesTable.listingId, id),
        ),
      );
    res.json({ favorited: false });
  } else {
    await db
      .insert(favoritesTable)
      .values({ userId, listingId: id });
    res.json({ favorited: true });
  }
});

// POST /api/listings/:id/report
router.post("/listings/:id/report", async (req, res) => {
  const userId = (req.session as any)?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [targetListing] = await db
    .select({ id: listingsTable.id })
    .from(listingsTable)
    .where(eq(listingsTable.id, id))
    .limit(1);
  if (!targetListing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  const { reason, details } = req.body;
  if (!reason) {
    res.status(400).json({ error: "Reason is required" });
    return;
  }
  await db.insert(reportsTable).values({
    userId,
    listingId: id,
    reason,
    details,
  });
  res.status(201).json({ message: "Report submitted" });
});

// GET /api/favorites
router.get("/favorites", async (req, res) => {
  const userId = (req.session as any)?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const favs = await db
    .select({ listingId: favoritesTable.listingId })
    .from(favoritesTable)
    .where(eq(favoritesTable.userId, userId));
  if (favs.length === 0) {
    res.json([]);
    return;
  }
  const ids = favs.map((f) => f.listingId);
  const rows = await db
    .select()
    .from(listingsTable)
    .where(inArray(listingsTable.id, ids))
    .orderBy(desc(listingsTable.createdAt));
  const favoritedIds = new Set(ids);
  res.json(rows.map((l) => formatListing(l, favoritedIds)));
});

// GET /api/users/:id/listings
router.get("/users/:id/listings", async (req, res) => {
  const targetId = parseInt(req.params.id);
  if (isNaN(targetId)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const userId = (req.session as any)?.userId;
  const rows = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.userId, targetId))
    .orderBy(desc(listingsTable.createdAt));
  const favoritedIds = await getFavoritedIds(userId);
  res.json(rows.map((l) => formatListing(l, favoritedIds)));
});

export default router;
