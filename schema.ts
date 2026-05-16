import { pgTable, text, serial, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users: any = pgTable("users", {
  id: serial("id").primaryKey(),
  telegramId: text("telegram_id").notNull().unique(),
  username: text("username"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  balance: real("balance").notNull().default(0.1),
  referrals: integer("referrals").notNull().default(0),
  referredBy: integer("referred_by").references(() => users.id),
  wallet: text("wallet"),
  isActive: boolean("is_active").notNull().default(true),
  tgeJoined: boolean("tge_joined").notNull().default(false),
  presaleJoined: boolean("presale_joined").notNull().default(false),
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
  lastActive: timestamp("last_active").notNull().defaultNow(),
});

export const withdrawals = pgTable("withdrawals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  amount: real("amount").notNull(),
  wallet: text("wallet").notNull(),
  status: text("status").notNull().default("pending"),
  requestedAt: timestamp("requested_at").notNull().defaultNow(),
  processedAt: timestamp("processed_at"),
  adminNotes: text("admin_notes"),
});

export const tgeRequests = pgTable("tge_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  oxapayTrack: text("oxapay_track"),
  txHash: text("tx_hash"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  adminNotes: text("admin_notes"),
});

export const presaleRequests = pgTable("presale_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  oxapayTrack: text("oxapay_track"),
  txHash: text("tx_hash"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  adminNotes: text("admin_notes"),
});

export const announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  messageType: text("message_type").notNull().default("text"),
  mediaUrl: text("media_url"),
  buttonText: text("button_text"),
  buttonUrl: text("button_url"),
  pinMessage: boolean("pin_message").notNull().default(false),
  disableNotification: boolean("disable_notification").notNull().default(false),
  sentAt: timestamp("sent_at").notNull().defaultNow(),
  recipientCount: integer("recipient_count").notNull().default(0),
});

export const botSettings = pgTable("bot_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const requiredChannels = pgTable("required_channels", {
  id: serial("id").primaryKey(),
  channelUsername: text("channel_username").notNull().unique(),
  channelTitle: text("channel_title"),
  isActive: boolean("is_active").notNull().default(true),
  addedAt: timestamp("added_at").notNull().defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  joinedAt: true,
  lastActive: true,
});

export const insertWithdrawalSchema = createInsertSchema(withdrawals).omit({
  id: true,
  requestedAt: true,
  processedAt: true,
});

export const insertTgeRequestSchema = createInsertSchema(tgeRequests).omit({
  id: true,
  createdAt: true,
  reviewedAt: true,
});

export const insertPresaleRequestSchema = createInsertSchema(presaleRequests).omit({
  id: true,
  createdAt: true,
  reviewedAt: true,
});

export const insertAnnouncementSchema = createInsertSchema(announcements).omit({
  id: true,
  sentAt: true,
  recipientCount: true,
});

export const insertBotSettingsSchema = createInsertSchema(botSettings).omit({
  id: true,
  updatedAt: true,
});

export const insertRequiredChannelSchema = createInsertSchema(requiredChannels).omit({
  id: true,
  addedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Withdrawal = typeof withdrawals.$inferSelect;
export type InsertWithdrawal = z.infer<typeof insertWithdrawalSchema>;
export type TgeRequest = typeof tgeRequests.$inferSelect;
export type InsertTgeRequest = z.infer<typeof insertTgeRequestSchema>;
export type PresaleRequest = typeof presaleRequests.$inferSelect;
export type InsertPresaleRequest = z.infer<typeof insertPresaleRequestSchema>;
export type Announcement = typeof announcements.$inferSelect;
export type InsertAnnouncement = z.infer<typeof insertAnnouncementSchema>;
export type BotSettings = typeof botSettings.$inferSelect;
export type InsertBotSettings = z.infer<typeof insertBotSettingsSchema>;
export type RequiredChannel = typeof requiredChannels.$inferSelect;
export type InsertRequiredChannel = z.infer<typeof insertRequiredChannelSchema>;
