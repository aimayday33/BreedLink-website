import { Router } from "express";
import { db } from "@workspace/db";
import { messagesTable, usersTable } from "@workspace/db";
import { eq, or, and, isNull, desc, sql } from "drizzle-orm";

const router = Router();

// Middleware: require auth
function requireAuth(req: any, res: any, next: any) {
  if (!(req.session as any)?.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  next();
}

// POST /api/messages — send a message
router.post("/messages", requireAuth, async (req, res) => {
  const fromUserId = (req.session as any).userId as number;
  const { toUserId, listingId, body } = req.body;
  if (!toUserId || !body) {
    res.status(400).json({ error: "toUserId and body are required" });
    return;
  }
  if (fromUserId === toUserId) {
    res.status(400).json({ error: "Cannot message yourself" });
    return;
  }
  const [msg] = await db
    .insert(messagesTable)
    .values({
      fromUserId,
      toUserId,
      listingId: listingId ?? null,
      body,
    })
    .returning();
  res.status(201).json(formatMessage(msg));
});

// GET /api/messages/inbox — conversation summaries
router.get("/messages/inbox", requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as number;

  // Get all messages involving current user
  const msgs = await db
    .select({
      id: messagesTable.id,
      fromUserId: messagesTable.fromUserId,
      toUserId: messagesTable.toUserId,
      body: messagesTable.body,
      readAt: messagesTable.readAt,
      createdAt: messagesTable.createdAt,
      listingId: messagesTable.listingId,
    })
    .from(messagesTable)
    .where(
      or(
        eq(messagesTable.fromUserId, userId),
        eq(messagesTable.toUserId, userId),
      ),
    )
    .orderBy(desc(messagesTable.createdAt));

  // Group into conversations by other user
  const convMap = new Map<
    number,
    {
      otherUserId: number;
      lastMessage: string;
      lastMessageAt: string;
      unreadCount: number;
      listingId: number | null;
    }
  >();

  for (const msg of msgs) {
    const otherUserId =
      msg.fromUserId === userId ? msg.toUserId : msg.fromUserId;
    if (!convMap.has(otherUserId)) {
      convMap.set(otherUserId, {
        otherUserId,
        lastMessage: msg.body,
        lastMessageAt: msg.createdAt.toISOString(),
        unreadCount: 0,
        listingId: msg.listingId ?? null,
      });
    }
    // Count unread incoming messages
    if (msg.toUserId === userId && !msg.readAt) {
      const conv = convMap.get(otherUserId)!;
      conv.unreadCount += 1;
    }
  }

  // Fetch usernames for other users
  const otherUserIds = [...convMap.keys()];
  if (otherUserIds.length === 0) {
    res.json([]);
    return;
  }

  const users = await db
    .select({ id: usersTable.id, username: usersTable.username })
    .from(usersTable)
    .where(sql`${usersTable.id} = ANY(${sql.raw(`ARRAY[${otherUserIds.join(",")}]::int[]`)})`);

  const userMap = new Map(users.map((u) => [u.id, u.username]));

  const conversations = [...convMap.values()].map((c) => ({
    ...c,
    otherUsername: userMap.get(c.otherUserId) ?? "Unknown",
    listingBreed: null as string | null,
  }));

  res.json(conversations);
});

// GET /api/messages/unread-count
router.get("/messages/unread-count", requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as number;
  const [result] = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(messagesTable)
    .where(
      and(eq(messagesTable.toUserId, userId), isNull(messagesTable.readAt)),
    );
  res.json({ count: result?.count ?? 0 });
});

// GET /api/messages/conversation/:userId
router.get("/messages/conversation/:userId", requireAuth, async (req, res) => {
  const myId = (req.session as any).userId as number;
  const otherId = parseInt(req.params.userId);
  if (isNaN(otherId)) {
    res.status(400).json({ error: "Invalid userId" });
    return;
  }

  // Mark incoming messages as read
  await db
    .update(messagesTable)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(messagesTable.fromUserId, otherId),
        eq(messagesTable.toUserId, myId),
        isNull(messagesTable.readAt),
      ),
    );

  const msgs = await db
    .select()
    .from(messagesTable)
    .where(
      or(
        and(
          eq(messagesTable.fromUserId, myId),
          eq(messagesTable.toUserId, otherId),
        ),
        and(
          eq(messagesTable.fromUserId, otherId),
          eq(messagesTable.toUserId, myId),
        ),
      ),
    )
    .orderBy(messagesTable.createdAt);

  res.json(msgs.map(formatMessage));
});

// PATCH /api/messages/:id/read
router.patch("/messages/:id/read", requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as number;
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [updated] = await db
    .update(messagesTable)
    .set({ readAt: new Date() })
    .where(and(eq(messagesTable.id, id), eq(messagesTable.toUserId, userId)))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Message not found" });
    return;
  }
  res.json(formatMessage(updated));
});

function formatMessage(msg: any) {
  return {
    id: msg.id,
    fromUserId: msg.fromUserId,
    toUserId: msg.toUserId,
    listingId: msg.listingId ?? null,
    body: msg.body,
    readAt: msg.readAt ? msg.readAt.toISOString() : null,
    createdAt: msg.createdAt.toISOString(),
  };
}

export default router;
