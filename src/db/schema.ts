import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  name: text('name').notNull(),
  avatar: text('avatar').notNull(),
  status: text('status').default('Hey there! I am using ChatFly.'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  senderUid: text('sender_uid').notNull(),
  receiverId: text('receiver_id').notNull(), // Can be user uid or group uid
  text: text('text'),
  type: text('type').default('text'), // 'text', 'image', 'video', 'voice', 'file'
  mediaUrl: text('media_url'),
  fileName: text('file_name'),
  fileSize: text('file_size'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const statuses = pgTable('statuses', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  mediaUrl: text('media_url').notNull(),
  timeText: text('time_text').notNull(), // e.g. "Just now", "10m ago"
  views: integer('views').default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

// Relationships
export const usersRelations = relations(users, ({ many }) => ({
  statuses: many(statuses),
}));

export const statusesRelations = relations(statuses, ({ one }) => ({
  user: one(users, {
    fields: [statuses.userUid],
    references: [users.uid],
  }),
}));
