import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import { users, messages, statuses } from './src/db/schema.ts';
import { eq, or, and, desc } from 'drizzle-orm';
import { requireAuth, AuthRequest } from './src/middleware/auth.ts';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // --- API ROUTES ---

  // Sync user profile from Firebase into Cloud SQL PostgreSQL
  app.post('/api/users/sync', requireAuth, async (req: AuthRequest, res) => {
    const { uid, email, name, avatar, status } = req.body;
    try {
      if (!uid || !email) {
        return res.status(400).json({ error: 'Missing required field UID or Email' });
      }

      const result = await db.insert(users)
        .values({
          uid,
          email,
          name: name || 'User',
          avatar: avatar || 'https://picsum.photos/seed/default/200/200',
          status: status || 'Hey there! I am using ChatFly.',
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email,
            name: name || 'User',
            avatar: avatar || 'https://picsum.photos/seed/default/200/200',
            status: status || 'Hey there! I am using ChatFly.',
          },
        })
        .returning();

      res.json(result[0]);
    } catch (error: any) {
      console.error('Database query failed in user sync:', error);
      res.status(500).json({ error: 'Database query failed. Please try again later.' });
    }
  });

  // Fetch conversations/messages between current logged-in user and other user
  app.get('/api/messages/:receiverId', requireAuth, async (req: AuthRequest, res) => {
    const receiverId = req.params.receiverId as string;
    const currentUid = req.user.uid as string;

    try {
      // Find all messages between currentUid and receiverId
      const chatMessages = await db.select()
        .from(messages)
        .where(
          or(
            and(eq(messages.senderUid, currentUid), eq(messages.receiverId, receiverId)),
            and(eq(messages.senderUid, receiverId), eq(messages.receiverId, currentUid))
          )
        )
        .orderBy(messages.createdAt);

      res.json(chatMessages);
    } catch (error: any) {
      console.error('Database query failed in fetch messages:', error);
      res.status(500).json({ error: 'Database query failed. Please try again later.' });
    }
  });

  // Save/log a message to Cloud SQL
  app.post('/api/messages', requireAuth, async (req: AuthRequest, res) => {
    const currentUid = req.user.uid;
    const { receiverId, text, type, mediaUrl, fileName, fileSize } = req.body;

    try {
      if (!receiverId) {
        return res.status(400).json({ error: 'Missing receiverId' });
      }

      const result = await db.insert(messages)
        .values({
          senderUid: currentUid,
          receiverId,
          text: text || '',
          type: type || 'text',
          mediaUrl: mediaUrl || null,
          fileName: fileName || null,
          fileSize: fileSize || null,
        })
        .returning();

      res.json(result[0]);
    } catch (error: any) {
      console.error('Database query failed in save message:', error);
      res.status(500).json({ error: 'Database query failed. Please try again later.' });
    }
  });

  // Save stories/statuses to Cloud SQL
  app.post('/api/statuses', requireAuth, async (req: AuthRequest, res) => {
    const currentUid = req.user.uid;
    const { mediaUrl, timeText } = req.body;

    try {
      if (!mediaUrl) {
        return res.status(400).json({ error: 'Missing mediaUrl for status' });
      }

      const result = await db.insert(statuses)
        .values({
          userUid: currentUid,
          mediaUrl,
          timeText: timeText || 'Just now',
          views: 0,
        })
        .returning();

      res.json(result[0]);
    } catch (error: any) {
      console.error('Database query failed in list/save status:', error);
      res.status(500).json({ error: 'Database query failed. Please try again later.' });
    }
  });

  // Fetch all active user statuses with their profiles
  app.get('/api/statuses', requireAuth, async (req: AuthRequest, res) => {
    try {
      const activeStatuses = await db.select({
        id: statuses.id,
        userUid: statuses.userUid,
        mediaUrl: statuses.mediaUrl,
        timeText: statuses.timeText,
        views: statuses.views,
        createdAt: statuses.createdAt,
        userName: users.name,
        userAvatar: users.avatar,
      })
      .from(statuses)
      .innerJoin(users, eq(statuses.userUid, users.uid))
      .orderBy(desc(statuses.createdAt));

      res.json(activeStatuses);
    } catch (error: any) {
      console.error('Database query failed in fetch statuses:', error);
      res.status(500).json({ error: 'Database query failed. Please try again later.' });
    }
  });

  // Get active users list from Cloud SQL
  app.get('/api/users', requireAuth, async (req: AuthRequest, res) => {
    try {
      const allUsers = await db.select().from(users);
      res.json(allUsers);
    } catch (error: any) {
      console.error('Database query failed in get users list:', error);
      res.status(500).json({ error: 'Database query failed. Please try again later.' });
    }
  });

  // Find a registered user by email (e.g. for Add Contact)
  app.get('/api/users/by-email/:email', requireAuth, async (req: AuthRequest, res) => {
    const emailToSearch = req.params.email as string;
    try {
      const foundUsers = await db.select()
        .from(users)
        .where(eq(users.email, emailToSearch.trim().toLowerCase()));
      
      if (foundUsers.length === 0) {
        return res.status(404).json({ error: 'User not found. Make sure they are registered with this email.' });
      }
      res.json(foundUsers[0]);
    } catch (error: any) {
      console.error('Database query failed in find user by email:', error);
      res.status(500).json({ error: 'Database search query failed.' });
    }
  });

  // Delete current user's profile and message meta logs from Cloud SQL
  app.delete('/api/users/me', requireAuth, async (req: AuthRequest, res) => {
    const currentUid = req.user.uid;
    try {
      await db.delete(statuses).where(eq(statuses.userUid, currentUid));
      await db.delete(messages).where(
        or(
          eq(messages.senderUid, currentUid),
          eq(messages.receiverId, currentUid)
        )
      );
      await db.delete(users).where(eq(users.uid, currentUid));
      res.json({ success: true, message: 'Account synchronized logs purged successfully.' });
    } catch (error: any) {
      console.error('Database query failed in user deletion endpoint:', error);
      res.status(500).json({ error: 'Database purge failed. Please try again later.' });
    }
  });

  // --- VITE MIDDLEWARE SETUP ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
