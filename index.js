// server/index.ts
import express3 from "express";

// server/routes.ts
import express from "express";
import { createServer } from "http";

// server/storage.ts
var MemStorage = class {
  users = /* @__PURE__ */ new Map();
  withdrawals = /* @__PURE__ */ new Map();
  tgeRequests = /* @__PURE__ */ new Map();
  presaleRequests = /* @__PURE__ */ new Map();
  announcements = /* @__PURE__ */ new Map();
  botSettings = /* @__PURE__ */ new Map();
  requiredChannels = /* @__PURE__ */ new Map();
  currentUserId = 1;
  currentWithdrawalId = 1;
  currentTgeRequestId = 1;
  currentPresaleRequestId = 1;
  currentAnnouncementId = 1;
  currentBotSettingsId = 1;
  currentChannelId = 1;
  constructor() {
    this.initializeDefaults();
  }
  initializeDefaults() {
    const settings = [
      { key: "bot_token", value: "7757005461:AAExVWcuNpMxmp-46zoCz5Az53QMGPVwxRg" },
      { key: "bot_username", value: "@YourTeleBot" },
      { key: "welcome_bonus", value: "0.10" },
      { key: "referral_reward", value: "0.10" },
      { key: "min_withdrawal", value: "1.00" },
      { key: "auto_approve_withdrawals", value: "manual" },
      { key: "admin_email", value: "Gtech@panel" },
      { key: "admin_password", value: "GtechProject" }
    ];
    settings.forEach((setting) => {
      const botSetting = {
        id: this.currentBotSettingsId++,
        key: setting.key,
        value: setting.value,
        updatedAt: /* @__PURE__ */ new Date()
      };
      this.botSettings.set(setting.key, botSetting);
    });
    const channels = ["@Restrictionlesschat", "@botfypay", "@Crpto_Hnter", "@groupofincom"];
    channels.forEach((username) => {
      const channel = {
        id: this.currentChannelId++,
        channelUsername: username,
        channelTitle: username,
        isActive: true,
        addedAt: /* @__PURE__ */ new Date()
      };
      this.requiredChannels.set(channel.id, channel);
    });
  }
  async getUser(id) {
    return this.users.get(id);
  }
  async getUserByTelegramId(telegramId) {
    return Array.from(this.users.values()).find((user) => user.telegramId === telegramId);
  }
  async createUser(insertUser) {
    const user = {
      id: this.currentUserId++,
      telegramId: insertUser.telegramId,
      username: insertUser.username || null,
      firstName: insertUser.firstName || null,
      lastName: insertUser.lastName || null,
      balance: insertUser.balance || 0.1,
      referrals: insertUser.referrals || 0,
      referredBy: insertUser.referredBy || null,
      wallet: insertUser.wallet || null,
      isActive: insertUser.isActive !== void 0 ? insertUser.isActive : true,
      tgeJoined: insertUser.tgeJoined || false,
      presaleJoined: insertUser.presaleJoined || false,
      joinedAt: /* @__PURE__ */ new Date(),
      lastActive: /* @__PURE__ */ new Date()
    };
    this.users.set(user.id, user);
    return user;
  }
  async updateUser(id, updates) {
    const user = this.users.get(id);
    if (!user) return void 0;
    const updatedUser = { ...user, ...updates, lastActive: /* @__PURE__ */ new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }
  async getAllUsers() {
    return Array.from(this.users.values()).sort(
      (a, b) => b.joinedAt.getTime() - a.joinedAt.getTime()
    );
  }
  async getUserStats() {
    const users2 = Array.from(this.users.values());
    const withdrawals2 = Array.from(this.withdrawals.values());
    const today = /* @__PURE__ */ new Date();
    today.setHours(0, 0, 0, 0);
    return {
      totalUsers: users2.length,
      activeToday: users2.filter((user) => user.lastActive >= today).length,
      totalReferrals: users2.reduce((sum, user) => sum + (user.referrals || 0), 0),
      totalPaidOut: withdrawals2.filter((w) => w.status === "approved").reduce((sum, w) => sum + w.amount, 0)
    };
  }
  async getReferralLeaderboard(limit = 20) {
    const users2 = Array.from(this.users.values()).filter((u) => u.referrals > 0).sort((a, b) => b.referrals - a.referrals).slice(0, limit);
    return users2.map((user, index) => ({ ...user, rank: index + 1 }));
  }
  async createWithdrawal(insertWithdrawal) {
    const withdrawal = {
      id: this.currentWithdrawalId++,
      userId: insertWithdrawal.userId,
      amount: insertWithdrawal.amount,
      wallet: insertWithdrawal.wallet,
      status: insertWithdrawal.status || "pending",
      requestedAt: /* @__PURE__ */ new Date(),
      processedAt: null,
      adminNotes: null
    };
    this.withdrawals.set(withdrawal.id, withdrawal);
    return withdrawal;
  }
  async getWithdrawal(id) {
    return this.withdrawals.get(id);
  }
  async getAllWithdrawals() {
    return Array.from(this.withdrawals.values()).sort(
      (a, b) => b.requestedAt.getTime() - a.requestedAt.getTime()
    );
  }
  async updateWithdrawalStatus(id, status, adminNotes) {
    const withdrawal = this.withdrawals.get(id);
    if (!withdrawal) return void 0;
    const updatedWithdrawal = {
      ...withdrawal,
      status,
      adminNotes: adminNotes || withdrawal.adminNotes,
      processedAt: /* @__PURE__ */ new Date()
    };
    this.withdrawals.set(id, updatedWithdrawal);
    return updatedWithdrawal;
  }
  async getPendingWithdrawals() {
    return Array.from(this.withdrawals.values()).filter((w) => w.status === "pending");
  }
  async createTgeRequest(insertRequest) {
    const request = {
      id: this.currentTgeRequestId++,
      userId: insertRequest.userId,
      oxapayTrack: insertRequest.oxapayTrack || null,
      txHash: insertRequest.txHash || null,
      status: insertRequest.status || "pending",
      createdAt: /* @__PURE__ */ new Date(),
      reviewedAt: null,
      adminNotes: null
    };
    this.tgeRequests.set(request.id, request);
    return request;
  }
  async getTgeRequest(id) {
    return this.tgeRequests.get(id);
  }
  async getAllTgeRequests() {
    return Array.from(this.tgeRequests.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }
  async getPendingTgeRequests() {
    return Array.from(this.tgeRequests.values()).filter((r) => r.status === "pending");
  }
  async updateTgeRequestStatus(id, status, adminNotes) {
    const request = this.tgeRequests.get(id);
    if (!request) return void 0;
    const updated = { ...request, status, adminNotes: adminNotes || request.adminNotes, reviewedAt: /* @__PURE__ */ new Date() };
    this.tgeRequests.set(id, updated);
    return updated;
  }
  async createPresaleRequest(insertRequest) {
    const request = {
      id: this.currentPresaleRequestId++,
      userId: insertRequest.userId,
      oxapayTrack: insertRequest.oxapayTrack || null,
      txHash: insertRequest.txHash || null,
      status: insertRequest.status || "pending",
      createdAt: /* @__PURE__ */ new Date(),
      reviewedAt: null,
      adminNotes: null
    };
    this.presaleRequests.set(request.id, request);
    return request;
  }
  async getPresaleRequest(id) {
    return this.presaleRequests.get(id);
  }
  async getAllPresaleRequests() {
    return Array.from(this.presaleRequests.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }
  async getPendingPresaleRequests() {
    return Array.from(this.presaleRequests.values()).filter((r) => r.status === "pending");
  }
  async updatePresaleRequestStatus(id, status, adminNotes) {
    const request = this.presaleRequests.get(id);
    if (!request) return void 0;
    const updated = { ...request, status, adminNotes: adminNotes || request.adminNotes, reviewedAt: /* @__PURE__ */ new Date() };
    this.presaleRequests.set(id, updated);
    return updated;
  }
  async createAnnouncement(insertAnnouncement) {
    const announcement = {
      id: this.currentAnnouncementId++,
      content: insertAnnouncement.content,
      messageType: insertAnnouncement.messageType || "text",
      mediaUrl: insertAnnouncement.mediaUrl || null,
      buttonText: insertAnnouncement.buttonText || null,
      buttonUrl: insertAnnouncement.buttonUrl || null,
      pinMessage: insertAnnouncement.pinMessage || false,
      disableNotification: insertAnnouncement.disableNotification || false,
      sentAt: /* @__PURE__ */ new Date(),
      recipientCount: 0
    };
    this.announcements.set(announcement.id, announcement);
    return announcement;
  }
  async getAnnouncement(id) {
    return this.announcements.get(id);
  }
  async getAllAnnouncements() {
    return Array.from(this.announcements.values()).sort(
      (a, b) => b.sentAt.getTime() - a.sentAt.getTime()
    );
  }
  async updateAnnouncementRecipientCount(id, count) {
    const announcement = this.announcements.get(id);
    if (announcement) {
      announcement.recipientCount = count;
      this.announcements.set(id, announcement);
    }
  }
  async getBotSetting(key) {
    return this.botSettings.get(key);
  }
  async setBotSetting(insertSetting) {
    const existing = this.botSettings.get(insertSetting.key);
    const setting = {
      id: existing?.id || this.currentBotSettingsId++,
      key: insertSetting.key,
      value: insertSetting.value,
      updatedAt: /* @__PURE__ */ new Date()
    };
    this.botSettings.set(setting.key, setting);
    return setting;
  }
  async getAllBotSettings() {
    return Array.from(this.botSettings.values());
  }
  async createRequiredChannel(insertChannel) {
    const channel = {
      id: this.currentChannelId++,
      channelUsername: insertChannel.channelUsername,
      channelTitle: insertChannel.channelTitle || null,
      isActive: insertChannel.isActive !== void 0 ? insertChannel.isActive : true,
      addedAt: /* @__PURE__ */ new Date()
    };
    this.requiredChannels.set(channel.id, channel);
    return channel;
  }
  async getAllRequiredChannels() {
    return Array.from(this.requiredChannels.values()).filter((c) => c.isActive);
  }
  async deleteRequiredChannel(id) {
    this.requiredChannels.delete(id);
  }
};
var storage = new MemStorage();

// shared/schema.ts
import { pgTable, text, serial, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
var users = pgTable("users", {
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
  lastActive: timestamp("last_active").notNull().defaultNow()
});
var withdrawals = pgTable("withdrawals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  amount: real("amount").notNull(),
  wallet: text("wallet").notNull(),
  status: text("status").notNull().default("pending"),
  requestedAt: timestamp("requested_at").notNull().defaultNow(),
  processedAt: timestamp("processed_at"),
  adminNotes: text("admin_notes")
});
var tgeRequests = pgTable("tge_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  oxapayTrack: text("oxapay_track"),
  txHash: text("tx_hash"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  adminNotes: text("admin_notes")
});
var presaleRequests = pgTable("presale_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  oxapayTrack: text("oxapay_track"),
  txHash: text("tx_hash"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  adminNotes: text("admin_notes")
});
var announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  messageType: text("message_type").notNull().default("text"),
  mediaUrl: text("media_url"),
  buttonText: text("button_text"),
  buttonUrl: text("button_url"),
  pinMessage: boolean("pin_message").notNull().default(false),
  disableNotification: boolean("disable_notification").notNull().default(false),
  sentAt: timestamp("sent_at").notNull().defaultNow(),
  recipientCount: integer("recipient_count").notNull().default(0)
});
var botSettings = pgTable("bot_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow()
});
var requiredChannels = pgTable("required_channels", {
  id: serial("id").primaryKey(),
  channelUsername: text("channel_username").notNull().unique(),
  channelTitle: text("channel_title"),
  isActive: boolean("is_active").notNull().default(true),
  addedAt: timestamp("added_at").notNull().defaultNow()
});
var insertUserSchema = createInsertSchema(users).omit({
  id: true,
  joinedAt: true,
  lastActive: true
});
var insertWithdrawalSchema = createInsertSchema(withdrawals).omit({
  id: true,
  requestedAt: true,
  processedAt: true
});
var insertTgeRequestSchema = createInsertSchema(tgeRequests).omit({
  id: true,
  createdAt: true,
  reviewedAt: true
});
var insertPresaleRequestSchema = createInsertSchema(presaleRequests).omit({
  id: true,
  createdAt: true,
  reviewedAt: true
});
var insertAnnouncementSchema = createInsertSchema(announcements).omit({
  id: true,
  sentAt: true,
  recipientCount: true
});
var insertBotSettingsSchema = createInsertSchema(botSettings).omit({
  id: true,
  updatedAt: true
});
var insertRequiredChannelSchema = createInsertSchema(requiredChannels).omit({
  id: true,
  addedAt: true
});

// server/telegram-bot.ts
import TelegramBot from "node-telegram-bot-api";
import path from "path";
var bot = null;
async function startTelegramBot() {
  try {
    const botTokenSetting = await storage.getBotSetting("bot_token");
    const token = botTokenSetting?.value || process.env.TELEGRAM_BOT_TOKEN || "7757005461:AAExVWcuNpMxmp-46zoCz5Az53QMGPVwxRg";
    bot = new TelegramBot(token, { polling: true });
    console.log("\u{1F916} Telegram bot started successfully");
    bot.onText(/\/start(?:\s+(.+))?/, async (msg, match) => {
      const chatId = msg.chat.id;
      const referrerId = match?.[1] ? parseInt(match[1]) : null;
      try {
        await handleStartCommand(chatId, msg.from, referrerId);
      } catch (error) {
        console.error("Error handling /start command:", error);
        bot?.sendMessage(chatId, "\u274C An error occurred. Please try again later.");
      }
    });
    bot.on("callback_query", async (query) => {
      try {
        await handleCallbackQuery(query);
      } catch (error) {
        console.error("Error handling callback query:", error);
      }
    });
    bot.on("message", async (msg) => {
      if (msg.text && !msg.text.startsWith("/")) {
        try {
          await handleTextMessage(msg);
        } catch (error) {
          console.error("Error handling text message:", error);
        }
      }
    });
  } catch (error) {
    console.error("Failed to start Telegram bot:", error);
  }
}
async function handleStartCommand(chatId, from, referrerId) {
  const telegramId = from.id.toString();
  let user = await storage.getUserByTelegramId(telegramId);
  if (!user) {
    const welcomeBonusSetting = await storage.getBotSetting("welcome_bonus");
    const welcomeBonus = parseFloat(welcomeBonusSetting?.value || "0.1");
    user = await storage.createUser({
      telegramId,
      username: from.username || null,
      firstName: from.first_name || null,
      lastName: from.last_name || null,
      balance: welcomeBonus,
      referrals: 0,
      referredBy: referrerId,
      wallet: null,
      isActive: true
    });
    if (referrerId && referrerId !== from.id) {
      const referrer = await storage.getUser(referrerId);
      if (referrer) {
        const referralRewardSetting = await storage.getBotSetting("referral_reward");
        const referralReward = parseFloat(referralRewardSetting?.value || "0.1");
        const hasJoinedAllChannels = await checkChannelMembership(chatId);
        if (hasJoinedAllChannels) {
          await storage.updateUser(referrer.id, {
            referrals: referrer.referrals + 1,
            balance: referrer.balance + referralReward
          });
          try {
            await bot?.sendMessage(
              referrer.telegramId,
              `\u{1F389} New Referral!

You earned $${referralReward.toFixed(2)} for referring a new user!

\u{1F4B0} Your balance: $${(referrer.balance + referralReward).toFixed(2)}
\u{1F465} Total referrals: ${referrer.referrals + 1}`
            );
          } catch (error) {
            console.error("Failed to notify referrer:", error);
          }
        }
      }
    }
  }
  await sendChannelVerificationMessage(chatId, user);
}
async function sendChannelVerificationMessage(chatId, user) {
  const channels = await storage.getAllRequiredChannels();
  let channelList = "";
  channels.forEach((channel, index) => {
    channelList += `${index + 1}. ${channel.channelUsername}
`;
  });
  const message = `\u{1F389} Welcome to our bot!

\u{1F4B0} Welcome bonus: $${user.balance.toFixed(2)}

\u{1F4CB} Please join all required channels:
${channelList}
\u2705 After joining all channels, click the button below to verify and start earning!`;
  const keyboard = {
    inline_keyboard: [[
      { text: "\u2705 I have joined all channels", callback_data: "verify_channels" }
    ]]
  };
  await bot?.sendMessage(chatId, message, {
    reply_markup: keyboard
  });
}
async function handleCallbackQuery(query) {
  const chatId = query.message?.chat.id;
  const userId = query.from.id;
  if (!chatId) return;
  await bot?.answerCallbackQuery(query.id);
  switch (query.data) {
    case "verify_channels":
      await handleChannelVerification(chatId, userId);
      break;
    case "main_menu":
      await showMainMenu(chatId, userId);
      break;
    case "balance":
      await showBalance(chatId, userId);
      break;
    case "referrals":
      await showReferrals(chatId, userId);
      break;
    case "withdraw":
      await showWithdrawOptions(chatId, userId);
      break;
    default:
      if (query.data?.startsWith("withdraw_")) {
        await handleWithdrawRequest(chatId, userId, query.data);
      }
      break;
  }
}
async function handleChannelVerification(chatId, userId) {
  const hasJoined = await checkChannelMembership(userId);
  if (hasJoined) {
    await showMainMenu(chatId, userId);
  } else {
    await bot?.sendMessage(
      chatId,
      "\u274C Please join all required channels first!\n\nMake sure you've joined every channel listed above, then try again."
    );
  }
}
async function checkChannelMembership(userId) {
  try {
    const channels = await storage.getAllRequiredChannels();
    for (const channel of channels) {
      try {
        const member = await bot?.getChatMember(channel.channelUsername, userId);
        if (!member || member.status !== "member" && member.status !== "administrator" && member.status !== "creator") {
          return false;
        }
      } catch (error) {
        console.error(`Failed to check membership for ${channel.channelUsername}:`, error);
        return false;
      }
    }
    return true;
  } catch (error) {
    console.error("Error checking channel membership:", error);
    return false;
  }
}
async function showMainMenu(chatId, userId) {
  const user = await storage.getUserByTelegramId(userId.toString());
  if (!user) return;
  const referralLink = `https://t.me/${await getBotUsername()}?start=${user.id}`;
  const message = `\u{1F389} Welcome ${user.firstName || "User"}!

\u{1F4B0} Balance: $${user.balance.toFixed(2)}
\u{1F465} Referrals: ${user.referrals}
\u{1F4B5} Earn $0.10 per referral

\u{1F517} Your referral link:
${referralLink}

\u{1F4A1} Minimum withdrawal: $1.00`;
  const keyboard = {
    inline_keyboard: [
      [
        { text: "\u{1F4B0} Balance", callback_data: "balance" },
        { text: "\u{1F465} Referrals", callback_data: "referrals" }
      ],
      [
        { text: "\u{1F4B8} Withdraw", callback_data: "withdraw" }
      ]
    ]
  };
  await bot?.sendMessage(chatId, message, {
    reply_markup: keyboard
  });
}
async function showBalance(chatId, userId) {
  const user = await storage.getUserByTelegramId(userId.toString());
  if (!user) return;
  const message = `\u{1F4B0} Your Balance

Current Balance: $${user.balance.toFixed(2)}
Total Earned: $${(user.referrals * 0.1 + 0.1).toFixed(2)}
Welcome Bonus: $0.10
Referral Earnings: $${(user.referrals * 0.1).toFixed(2)}`;
  const keyboard = {
    inline_keyboard: [[
      { text: "\u{1F519} Back to Menu", callback_data: "main_menu" }
    ]]
  };
  await bot?.sendMessage(chatId, message, {
    reply_markup: keyboard
  });
}
async function showReferrals(chatId, userId) {
  const user = await storage.getUserByTelegramId(userId.toString());
  if (!user) return;
  const referralLink = `https://t.me/${await getBotUsername()}?start=${user.id}`;
  const message = `\u{1F465} Referral System

Total Referrals: ${user.referrals}
Referral Earnings: $${(user.referrals * 0.1).toFixed(2)}
Earn per referral: $0.10

\u{1F517} Share your link:
${referralLink}

\u{1F4A1} Your referrals must join all required channels to count!`;
  const keyboard = {
    inline_keyboard: [[
      { text: "\u{1F519} Back to Menu", callback_data: "main_menu" }
    ]]
  };
  await bot?.sendMessage(chatId, message, {
    reply_markup: keyboard
  });
}
async function showWithdrawOptions(chatId, userId) {
  const user = await storage.getUserByTelegramId(userId.toString());
  if (!user) return;
  const minWithdrawalSetting = await storage.getBotSetting("min_withdrawal");
  const minWithdrawal = parseFloat(minWithdrawalSetting?.value || "1.00");
  if (user.balance >= minWithdrawal) {
    const message = `\u{1F4B8} Withdrawal Request

Available Balance: $${user.balance.toFixed(2)}
Minimum Withdrawal: $${minWithdrawal.toFixed(2)}

Please send your USDT wallet address:`;
    await bot?.sendMessage(chatId, message);
  } else {
    const needed = minWithdrawal - user.balance;
    const referralsNeeded = Math.ceil(needed / 0.1);
    const message = `\u274C Insufficient Balance

Current Balance: $${user.balance.toFixed(2)}
Minimum Withdrawal: $${minWithdrawal.toFixed(2)}
Amount Needed: $${needed.toFixed(2)}

\u{1F465} Refer ${referralsNeeded} more friends to withdraw!`;
    const keyboard = {
      inline_keyboard: [[
        { text: "\u{1F519} Back to Menu", callback_data: "main_menu" }
      ]]
    };
    await bot?.sendMessage(chatId, message, {
      reply_markup: keyboard
    });
  }
}
async function handleWithdrawRequest(chatId, userId, callbackData) {
  await bot?.sendMessage(chatId, "Please send your USDT wallet address:");
}
async function handleTextMessage(msg) {
  const chatId = msg.chat.id;
  const userId = msg.from?.id;
  const text2 = msg.text;
  if (!userId || !text2) return;
  if (text2.length > 20 && (text2.startsWith("T") || text2.startsWith("0x") || text2.includes("usdt"))) {
    await handleWalletSubmission(chatId, userId, text2);
  }
}
async function handleWalletSubmission(chatId, userId, wallet) {
  const user = await storage.getUserByTelegramId(userId.toString());
  if (!user) return;
  const minWithdrawalSetting = await storage.getBotSetting("min_withdrawal");
  const minWithdrawal = parseFloat(minWithdrawalSetting?.value || "1.00");
  if (user.balance >= minWithdrawal) {
    await storage.createWithdrawal({
      userId: user.id,
      amount: user.balance,
      wallet,
      status: "pending"
    });
    await storage.updateUser(user.id, { wallet });
    const message = `\u2705 *Withdrawal Request Submitted*

Amount: $${user.balance.toFixed(2)}
Wallet: \`${wallet}\`

\u23F3 Please wait 24-48 hours for processing.
You will be notified when your payment is sent.`;
    await bot?.sendMessage(chatId, message, { parse_mode: "Markdown" });
  }
}
async function sendAnnouncementToUsers(announcement) {
  if (!bot) {
    throw new Error("Bot not initialized");
  }
  const users2 = await storage.getAllUsers();
  let sentCount = 0;
  for (const user of users2) {
    try {
      if (announcement.messageType === "text") {
        const keyboard = announcement.buttonUrl ? {
          inline_keyboard: [[
            { text: announcement.buttonText || "Visit Link", url: announcement.buttonUrl }
          ]]
        } : void 0;
        await bot.sendMessage(user.telegramId, announcement.content, {
          parse_mode: "Markdown",
          reply_markup: keyboard,
          disable_notification: announcement.disableNotification
        });
      } else if (announcement.mediaUrl) {
        const mediaPath = path.join(process.cwd(), announcement.mediaUrl);
        switch (announcement.messageType) {
          case "photo":
            await bot.sendPhoto(user.telegramId, mediaPath, {
              caption: announcement.content,
              parse_mode: "Markdown",
              disable_notification: announcement.disableNotification
            });
            break;
          case "video":
            await bot.sendVideo(user.telegramId, mediaPath, {
              caption: announcement.content,
              parse_mode: "Markdown",
              disable_notification: announcement.disableNotification
            });
            break;
          case "audio":
            await bot.sendAudio(user.telegramId, mediaPath, {
              caption: announcement.content,
              parse_mode: "Markdown",
              disable_notification: announcement.disableNotification
            });
            break;
          case "document":
            await bot.sendDocument(user.telegramId, mediaPath, {
              caption: announcement.content,
              parse_mode: "Markdown",
              disable_notification: announcement.disableNotification
            });
            break;
        }
      }
      sentCount++;
      await new Promise((resolve) => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`Failed to send announcement to user ${user.telegramId}:`, error);
    }
  }
  return sentCount;
}
async function getBotUsername() {
  try {
    const botUsernameSetting = await storage.getBotSetting("bot_username");
    return botUsernameSetting?.value?.replace("@", "") || "YourTeleBot";
  } catch (error) {
    return "YourTeleBot";
  }
}

// server/routes.ts
import multer from "multer";
import path3 from "path";
import fs3 from "fs";
import crypto from "crypto";

// server/db-manager.ts
import initSqlJs from "sql.js";

// server/supabase-client.ts
import { createClient } from "@supabase/supabase-js";
import ws from "ws";
import fs from "fs";
import path2 from "path";
var supabaseUrl = process.env.SUPABASE_URL || "";
var supabaseKey = process.env.SUPABASE_KEY || "";
var supabase = createClient(supabaseUrl, supabaseKey, {
  realtime: { transport: ws }
});
var BUCKET_NAME = "bot-databases";
var DB_FILE_NAME = "bot_data.db";
var LOCAL_CACHE_PATH = path2.join(process.cwd(), "uploads", "bot_data.db");
var uploadsDir = path2.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
async function ensureBucketExists() {
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some((b) => b.name === BUCKET_NAME);
    if (!exists) {
      await supabase.storage.createBucket(BUCKET_NAME, {
        public: false,
        fileSizeLimit: 100 * 1024 * 1024
      });
    }
  } catch {
  }
}
async function uploadDbToSupabase(fileBuffer) {
  await ensureBucketExists();
  const { error } = await supabase.storage.from(BUCKET_NAME).upload(DB_FILE_NAME, fileBuffer, {
    upsert: true,
    contentType: "application/octet-stream"
  });
  if (error) throw new Error(`Supabase upload failed: ${error.message}`);
  fs.writeFileSync(LOCAL_CACHE_PATH, fileBuffer);
}
async function downloadDbFromSupabase() {
  if (fs.existsSync(LOCAL_CACHE_PATH)) {
    return fs.readFileSync(LOCAL_CACHE_PATH);
  }
  try {
    const { data, error } = await supabase.storage.from(BUCKET_NAME).download(DB_FILE_NAME);
    if (error || !data) return null;
    const arrayBuf = await data.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    fs.writeFileSync(LOCAL_CACHE_PATH, buf);
    return buf;
  } catch {
    return null;
  }
}
async function getDbMetaFromSupabase() {
  try {
    const { data } = await supabase.storage.from(BUCKET_NAME).list("", {
      search: DB_FILE_NAME
    });
    if (!data || data.length === 0) return null;
    const file = data.find((f) => f.name === DB_FILE_NAME);
    if (!file) return null;
    return {
      uploadedAt: file.updated_at || file.created_at || (/* @__PURE__ */ new Date()).toISOString(),
      sizeBytes: file.metadata?.size || 0
    };
  } catch {
    return null;
  }
}
function isDbCachedLocally() {
  return fs.existsSync(LOCAL_CACHE_PATH);
}

// server/db-manager.ts
import fs2 from "fs";
var SQL = null;
async function getSQL() {
  if (!SQL) SQL = await initSqlJs();
  return SQL;
}
async function openDb() {
  try {
    const buf = await downloadDbFromSupabase();
    if (!buf) return null;
    const sql = await getSQL();
    return new sql.Database(buf);
  } catch {
    return null;
  }
}
function saveDb(db) {
  const data = db.export();
  const buf = Buffer.from(data);
  fs2.writeFileSync(LOCAL_CACHE_PATH, buf);
  uploadDbToSupabase(buf).catch(() => {
  });
}
function queryAll(db, sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    if (params.length) stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  } catch {
    return [];
  }
}
function queryOne(db, sql, params = []) {
  return queryAll(db, sql, params)[0] || null;
}
function unixToDate(ts) {
  if (!ts) return /* @__PURE__ */ new Date();
  const n = typeof ts === "string" ? parseInt(ts) : ts;
  return new Date(n * 1e3);
}
function isDbUploaded() {
  return isDbCachedLocally();
}
async function dbGetStats() {
  const db = await openDb();
  if (!db) return null;
  const total = queryOne(db, "SELECT COUNT(*) as c FROM users")?.c || 0;
  const tday = Math.floor(Date.now() / 1e3) - 86400;
  const active = queryOne(db, "SELECT COUNT(*) as c FROM users WHERE last_mine >= ?", [tday])?.c || 0;
  const referrals = queryOne(db, "SELECT COALESCE(SUM(referral_count),0) as s FROM users")?.s || 0;
  const paid = queryOne(db, "SELECT COALESCE(SUM(amount_usdt),0) as s FROM withdrawals WHERE status='approved'")?.s || 0;
  const totalBalance = queryOne(db, "SELECT COALESCE(SUM(balance),0) as s FROM users")?.s || 0;
  const pendingTge = queryOne(db, "SELECT COUNT(*) as c FROM tge_requests WHERE status='pending'")?.c || 0;
  const pendingPresale = queryOne(db, "SELECT COUNT(*) as c FROM presale_requests WHERE status='pending'")?.c || 0;
  const pendingWd = queryOne(db, "SELECT COUNT(*) as c FROM withdrawals WHERE status='pending'")?.c || 0;
  db.close();
  return {
    totalUsers: total,
    activeToday: active,
    totalReferrals: referrals,
    totalPaidOut: parseFloat(paid) || 0,
    totalBalance: parseFloat(totalBalance) || 0,
    pendingTge,
    pendingPresale,
    pendingWithdrawals: pendingWd
  };
}
async function dbGetUsers() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(db, "SELECT * FROM users ORDER BY joined_at DESC");
  db.close();
  return rows.map(mapUser);
}
async function dbGetLeaderboard(limit = 20) {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(db, "SELECT * FROM users WHERE referral_count > 0 ORDER BY referral_count DESC LIMIT ?", [limit]);
  db.close();
  return rows.map((r, i) => ({ ...mapUser(r), rank: i + 1 }));
}
async function dbGetTgeRequests() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(
    db,
    "SELECT t.*, u.username, u.full_name, u.balance FROM tge_requests t LEFT JOIN users u ON t.user_id=u.user_id ORDER BY t.created_at DESC"
  );
  db.close();
  return rows.map(mapTge);
}
async function dbGetPendingTgeRequests() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(
    db,
    "SELECT t.*, u.username, u.full_name, u.balance FROM tge_requests t LEFT JOIN users u ON t.user_id=u.user_id WHERE t.status='pending' ORDER BY t.created_at"
  );
  db.close();
  return rows.map(mapTge);
}
async function dbUpdateTgeStatus(id, status) {
  const db = await openDb();
  if (!db) return false;
  db.run("UPDATE tge_requests SET status=?, reviewed_at=? WHERE id=?", [status, Math.floor(Date.now() / 1e3), id]);
  if (status === "approved") {
    const req = queryOne(db, "SELECT user_id FROM tge_requests WHERE id=?", [id]);
    if (req) db.run("UPDATE users SET tge_joined=1 WHERE user_id=?", [req.user_id]);
  }
  saveDb(db);
  db.close();
  return true;
}
async function dbGetPresaleRequests() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(
    db,
    "SELECT p.*, u.username, u.full_name FROM presale_requests p LEFT JOIN users u ON p.user_id=u.user_id ORDER BY p.created_at DESC"
  );
  db.close();
  return rows.map(mapPresale);
}
async function dbGetPendingPresaleRequests() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(
    db,
    "SELECT p.*, u.username, u.full_name FROM presale_requests p LEFT JOIN users u ON p.user_id=u.user_id WHERE p.status='pending' ORDER BY p.created_at"
  );
  db.close();
  return rows.map(mapPresale);
}
async function dbUpdatePresaleStatus(id, status) {
  const db = await openDb();
  if (!db) return false;
  db.run("UPDATE presale_requests SET status=?, reviewed_at=? WHERE id=?", [status, Math.floor(Date.now() / 1e3), id]);
  if (status === "approved") {
    const req = queryOne(db, "SELECT user_id FROM presale_requests WHERE id=?", [id]);
    if (req) {
      db.run("UPDATE users SET presale_joined=1 WHERE user_id=?", [req.user_id]);
      db.run("UPDATE users SET balance=balance+600 WHERE user_id=?", [req.user_id]);
    }
  }
  saveDb(db);
  db.close();
  return true;
}
async function dbGetWithdrawals() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(
    db,
    "SELECT w.*, u.username, u.full_name FROM withdrawals w LEFT JOIN users u ON w.user_id=u.user_id ORDER BY w.created_at DESC"
  );
  db.close();
  return rows.map(mapWithdrawal);
}
async function dbGetPendingWithdrawals() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(
    db,
    "SELECT w.*, u.username, u.full_name FROM withdrawals w LEFT JOIN users u ON w.user_id=u.user_id WHERE w.status='pending' ORDER BY w.created_at"
  );
  db.close();
  return rows.map(mapWithdrawal);
}
async function dbUpdateWithdrawalStatus(id, status) {
  const db = await openDb();
  if (!db) return false;
  db.run("UPDATE withdrawals SET status=?, reviewed_at=? WHERE id=?", [status, Math.floor(Date.now() / 1e3), id]);
  saveDb(db);
  db.close();
  return true;
}
function mapUser(r) {
  const nameParts = (r.full_name || "").trim().split(" ");
  return {
    id: r.user_id,
    telegramId: String(r.user_id),
    username: r.username || null,
    firstName: nameParts[0] || null,
    lastName: nameParts.slice(1).join(" ") || null,
    balance: parseFloat(r.balance) || 0,
    referrals: r.referral_count || 0,
    referredBy: r.referred_by || null,
    wallet: null,
    isActive: r.verified === 1 || r.verified === "1",
    tgeJoined: r.tge_joined === 1 || r.tge_joined === "1",
    presaleJoined: r.presale_joined === 1 || r.presale_joined === "1",
    joinedAt: unixToDate(r.joined_at),
    lastActive: unixToDate(r.last_mine || r.joined_at),
    withdrawalPercent: r.withdrawal_percent || 0
  };
}
function mapTge(r) {
  return {
    id: r.id,
    userId: r.user_id,
    username: r.username || null,
    fullName: r.full_name || null,
    userBalance: parseFloat(r.balance) || 0,
    oxapayTrack: r.oxapay_track || null,
    txHash: null,
    status: r.status || "pending",
    createdAt: unixToDate(r.created_at),
    reviewedAt: r.reviewed_at ? unixToDate(r.reviewed_at) : null,
    adminNotes: null
  };
}
function mapPresale(r) {
  return {
    id: r.id,
    userId: r.user_id,
    username: r.username || null,
    fullName: r.full_name || null,
    oxapayTrack: r.oxapay_track || null,
    txHash: r.tx_hash || null,
    status: r.status || "pending",
    createdAt: unixToDate(r.created_at),
    reviewedAt: r.reviewed_at ? unixToDate(r.reviewed_at) : null,
    adminNotes: null
  };
}
function mapWithdrawal(r) {
  return {
    id: r.id,
    userId: r.user_id,
    username: r.username || null,
    fullName: r.full_name || null,
    type: r.type || "usdt",
    amountGtc: parseFloat(r.amount_gtc) || 0,
    amount: parseFloat(r.amount_usdt) || 0,
    wallet: r.bnb_address || "",
    status: r.status || "pending",
    requestedAt: unixToDate(r.created_at),
    processedAt: r.reviewed_at ? unixToDate(r.reviewed_at) : null,
    adminNotes: null
  };
}

// server/routes.ts
var uploadDir = path3.join(process.cwd(), "uploads");
if (!fs3.existsSync(uploadDir)) fs3.mkdirSync(uploadDir, { recursive: true });
var mediaUpload = multer({
  dest: uploadDir,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /jpeg|jpg|png|gif|mp4|mov|avi|mp3|wav|ogg|pdf|doc|docx/.test(
      path3.extname(file.originalname).toLowerCase()
    );
    cb(null, ok);
  }
});
var dbUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const extOk = /\.db$/i.test(file.originalname);
    const mimeOk = [
      "application/octet-stream",
      "application/x-sqlite3",
      "application/vnd.sqlite3",
      ""
    ].includes(file.mimetype);
    if (extOk || mimeOk) cb(null, true);
    else cb(new Error("Only SQLite .db files are allowed"));
  }
});
var TOKEN_SECRET = process.env.TOKEN_SECRET || "gtcbot_admin_secret_2025";
var TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1e3;
function makeToken(role, email) {
  const payload = Buffer.from(JSON.stringify({ role, email, exp: Date.now() + TOKEN_TTL_MS })).toString("base64url");
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("hex");
  return `${payload}.${sig}`;
}
function verifyToken(token, role) {
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return false;
    const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("hex");
    if (sig !== expected) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (data.role !== role) return false;
    if (Date.now() > data.exp) return false;
    return true;
  } catch {
    return false;
  }
}
function getTokenData(token) {
  try {
    const [payload] = token.split(".");
    return JSON.parse(Buffer.from(payload, "base64url").toString());
  } catch {
    return null;
  }
}
function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
  if (!verifyToken(token, "admin")) return res.status(401).json({ message: "Unauthorized" });
  next();
}
function requireManager(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
  if (!verifyToken(token, "manager")) return res.status(401).json({ message: "Unauthorized" });
  next();
}
async function registerRoutes(app2) {
  startTelegramBot();
  app2.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const storedEmail = (await storage.getBotSetting("admin_email"))?.value || "Gtech@panel";
      const storedPassword = (await storage.getBotSetting("admin_password"))?.value || "GtechProject";
      if (email !== storedEmail || password !== storedPassword)
        return res.status(401).json({ message: "Invalid email or password" });
      res.json({ token: makeToken("admin", storedEmail), email: storedEmail });
    } catch {
      res.status(500).json({ message: "Login failed" });
    }
  });
  app2.post("/api/auth/logout", (_req, res) => res.json({ message: "Logged out" }));
  app2.get("/api/auth/me", requireAdmin, async (req, res) => {
    const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
    const data = getTokenData(token);
    res.json({ email: data?.email || "Gtech@panel" });
  });
  app2.post("/api/auth/change-password", requireAdmin, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const stored = (await storage.getBotSetting("admin_password"))?.value || "GtechProject";
      if (currentPassword !== stored)
        return res.status(400).json({ message: "Current password is incorrect" });
      if (!newPassword || newPassword.length < 6)
        return res.status(400).json({ message: "New password must be at least 6 characters" });
      await storage.setBotSetting({ key: "admin_password", value: newPassword });
      res.json({ message: "Password changed successfully" });
    } catch {
      res.status(500).json({ message: "Failed to change password" });
    }
  });
  app2.post("/api/manager/login", (req, res) => {
    const { email, password } = req.body;
    const manEmail = process.env.MANAGER_EMAIL || "premlalh794@gmail.com";
    const manPass = process.env.MANAGER_PASSWORD || "Yashu100";
    if (email !== manEmail || password !== manPass)
      return res.status(401).json({ message: "Invalid manager credentials" });
    res.json({ token: makeToken("manager", email), email });
  });
  app2.post("/api/manager/logout", (_req, res) => res.json({ message: "Logged out" }));
  app2.get("/api/manager/me", requireManager, (req, res) => {
    const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
    const data = getTokenData(token);
    res.json({ email: data?.email });
  });
  app2.post("/api/manager/upload-db", requireManager, (req, res, next) => {
    dbUpload.single("database")(req, res, (err) => {
      if (err) {
        console.error("Multer error:", err.message);
        return res.status(400).json({ message: err.message || "File upload failed" });
      }
      next();
    });
  }, async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file received. Make sure you select a .db file." });
      }
      console.log("Uploading DB file:", req.file.originalname, req.file.size, "bytes");
      await uploadDbToSupabase(req.file.buffer);
      const stats = await dbGetStats();
      res.json({
        message: "Database uploaded and synced successfully",
        stats,
        uploadedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    } catch (error) {
      console.error("DB upload error:", error);
      res.status(500).json({ message: error.message || "Upload failed" });
    }
  });
  app2.get("/api/manager/status", requireManager, async (_req, res) => {
    try {
      const hasDb = isDbUploaded();
      const meta = await getDbMetaFromSupabase().catch(() => null);
      const stats = hasDb ? await dbGetStats().catch(() => null) : null;
      res.json({ hasDatabase: hasDb, meta, stats });
    } catch {
      res.status(500).json({ message: "Failed to get status" });
    }
  });
  app2.get("/api/manager/users", requireManager, async (_req, res) => {
    try {
      res.json(await dbGetUsers());
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/manager/tge-requests", requireManager, async (_req, res) => {
    try {
      res.json(await dbGetTgeRequests());
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/manager/presale-requests", requireManager, async (_req, res) => {
    try {
      res.json(await dbGetPresaleRequests());
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/manager/withdrawals", requireManager, async (_req, res) => {
    try {
      res.json(await dbGetWithdrawals());
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/download/project", requireManager, async (req, res) => {
    try {
      let addDir2 = function(dirPath, zipFolder) {
        let entries;
        try {
          entries = fs3.readdirSync(dirPath, { withFileTypes: true });
        } catch {
          return;
        }
        for (const entry of entries) {
          if (skip.has(entry.name) || entry.name.startsWith(".")) continue;
          const full = path3.join(dirPath, entry.name);
          if (entry.isDirectory()) {
            addDir2(full, zipFolder.folder(entry.name));
          } else {
            try {
              const stat = fs3.statSync(full);
              if (stat.size < 5 * 1024 * 1024) {
                zipFolder.file(entry.name, fs3.readFileSync(full));
              }
            } catch {
            }
          }
        }
      };
      var addDir = addDir2;
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      const root = process.cwd();
      const skip = /* @__PURE__ */ new Set([
        "node_modules",
        ".git",
        "dist",
        ".cache",
        "uploads",
        ".local",
        ".config",
        ".npm",
        ".upm",
        ".replit"
      ]);
      addDir2(root, zip);
      const buf = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 6 } });
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename="gtc-bot-admin-panel.zip"`);
      res.setHeader("Content-Length", buf.length);
      res.send(buf);
    } catch (err) {
      res.status(500).json({ message: err?.message || "Failed to generate zip" });
    }
  });
  app2.use("/api", requireAdmin);
  app2.get("/api/users", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetUsers());
      res.json(await storage.getAllUsers());
    } catch {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });
  app2.get("/api/users/stats", async (_req, res) => {
    try {
      if (isDbUploaded()) {
        const s = await dbGetStats();
        return res.json(s || { totalUsers: 0, activeToday: 0, totalReferrals: 0, totalPaidOut: 0 });
      }
      res.json(await storage.getUserStats());
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/users/leaderboard", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 20;
      if (isDbUploaded()) return res.json(await dbGetLeaderboard(limit));
      res.json(await storage.getReferralLeaderboard(limit));
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(parseInt(req.params.id));
      if (!user) return res.status(404).json({ message: "Not found" });
      res.json(user);
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.patch("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.updateUser(parseInt(req.params.id), req.body);
      if (!user) return res.status(404).json({ message: "Not found" });
      res.json(user);
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/withdrawals", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetWithdrawals());
      res.json(await storage.getAllWithdrawals());
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/withdrawals/pending", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetPendingWithdrawals());
      res.json(await storage.getPendingWithdrawals());
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.patch("/api/withdrawals/:id/status", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, adminNotes } = req.body;
      if (!["approved", "rejected"].includes(status))
        return res.status(400).json({ message: "Invalid status" });
      if (isDbUploaded()) {
        await dbUpdateWithdrawalStatus(id, status);
        return res.json({ id, status, message: "Updated" });
      }
      const w = await storage.updateWithdrawalStatus(id, status, adminNotes);
      if (!w) return res.status(404).json({ message: "Not found" });
      res.json(w);
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/tge-requests", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetTgeRequests());
      const reqs = await storage.getAllTgeRequests();
      const enriched = await Promise.all(reqs.map(async (r) => ({ ...r, user: await storage.getUser(r.userId) })));
      res.json(enriched);
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/tge-requests/pending", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetPendingTgeRequests());
      const reqs = await storage.getPendingTgeRequests();
      const enriched = await Promise.all(reqs.map(async (r) => ({ ...r, user: await storage.getUser(r.userId) })));
      res.json(enriched);
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.patch("/api/tge-requests/:id/status", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, adminNotes } = req.body;
      if (!["approved", "rejected"].includes(status))
        return res.status(400).json({ message: "Invalid status" });
      if (isDbUploaded()) {
        await dbUpdateTgeStatus(id, status);
        return res.json({ id, status, message: "Updated" });
      }
      const r = await storage.updateTgeRequestStatus(id, status, adminNotes);
      if (!r) return res.status(404).json({ message: "Not found" });
      if (status === "approved") await storage.updateUser(r.userId, { tgeJoined: true });
      res.json(r);
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/presale-requests", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetPresaleRequests());
      const reqs = await storage.getAllPresaleRequests();
      const enriched = await Promise.all(reqs.map(async (r) => ({ ...r, user: await storage.getUser(r.userId) })));
      res.json(enriched);
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/presale-requests/pending", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetPendingPresaleRequests());
      const reqs = await storage.getPendingPresaleRequests();
      const enriched = await Promise.all(reqs.map(async (r) => ({ ...r, user: await storage.getUser(r.userId) })));
      res.json(enriched);
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.patch("/api/presale-requests/:id/status", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, adminNotes } = req.body;
      if (!["approved", "rejected"].includes(status))
        return res.status(400).json({ message: "Invalid status" });
      if (isDbUploaded()) {
        await dbUpdatePresaleStatus(id, status);
        return res.json({ id, status, message: "Updated" });
      }
      const r = await storage.updatePresaleRequestStatus(id, status, adminNotes);
      if (!r) return res.status(404).json({ message: "Not found" });
      if (status === "approved") {
        const user = await storage.getUser(r.userId);
        if (user) await storage.updateUser(r.userId, { presaleJoined: true, balance: user.balance + 10 });
      }
      res.json(r);
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/announcements", async (_req, res) => {
    try {
      res.json(await storage.getAllAnnouncements());
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.post("/api/announcements", mediaUpload.single("media"), async (req, res) => {
    try {
      const d = req.body;
      const validated = insertAnnouncementSchema.parse({
        content: d.content,
        messageType: d.messageType || "text",
        mediaUrl: req.file ? `/uploads/${req.file.filename}` : null,
        buttonText: d.buttonText || null,
        buttonUrl: d.buttonUrl || null,
        pinMessage: d.pinMessage === "true",
        disableNotification: d.disableNotification === "true"
      });
      const ann = await storage.createAnnouncement(validated);
      try {
        const count = await sendAnnouncementToUsers(ann);
        await storage.updateAnnouncementRecipientCount(ann.id, count);
      } catch {
      }
      res.json(ann);
    } catch {
      res.status(400).json({ message: "Failed to create announcement" });
    }
  });
  app2.get("/api/settings", async (_req, res) => {
    try {
      const settings = await storage.getAllBotSettings();
      res.json(settings.filter((s) => s.key !== "admin_password"));
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.post("/api/settings", async (req, res) => {
    try {
      const results = [];
      for (const [key, value] of Object.entries(req.body)) {
        if (key === "admin_password") continue;
        const v = insertBotSettingsSchema.parse({ key, value: String(value) });
        results.push(await storage.setBotSetting(v));
      }
      res.json(results);
    } catch {
      res.status(400).json({ message: "Failed" });
    }
  });
  app2.get("/api/db-status", async (_req, res) => {
    try {
      const hasDb = isDbUploaded();
      const meta = await getDbMetaFromSupabase().catch(() => null);
      res.json({ hasDatabase: hasDb, meta });
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.get("/api/channels", async (_req, res) => {
    try {
      res.json(await storage.getAllRequiredChannels());
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.post("/api/channels", async (req, res) => {
    try {
      const { channelUsername, channelTitle } = req.body;
      const v = insertRequiredChannelSchema.parse({ channelUsername, channelTitle: channelTitle || channelUsername, isActive: true });
      res.json(await storage.createRequiredChannel(v));
    } catch {
      res.status(400).json({ message: "Failed" });
    }
  });
  app2.delete("/api/channels/:id", async (req, res) => {
    try {
      await storage.deleteRequiredChannel(parseInt(req.params.id));
      res.json({ message: "Deleted" });
    } catch {
      res.status(500).json({ message: "Failed" });
    }
  });
  app2.use("/uploads", express.static(uploadDir));
  return createServer(app2);
}

// server/vite.ts
import express2 from "express";
import fs4 from "fs";
import path5 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path4 from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path4.resolve(import.meta.dirname, "client", "src"),
      "@shared": path4.resolve(import.meta.dirname, "shared"),
      "@assets": path4.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path4.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path4.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path5.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs4.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path5.resolve(import.meta.dirname, "public");
  if (!fs4.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express2.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path5.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express3();
app.use(express3.json());
app.use(express3.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const start = Date.now();
  const path6 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path6.startsWith("/api")) {
      let logLine = `${req.method} ${path6} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = 5e3;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
})();
