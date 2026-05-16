import { 
  type User, type InsertUser, type Withdrawal, type InsertWithdrawal,
  type Announcement, type InsertAnnouncement, type BotSettings, type InsertBotSettings,
  type RequiredChannel, type InsertRequiredChannel,
  type TgeRequest, type InsertTgeRequest, type PresaleRequest, type InsertPresaleRequest
} from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByTelegramId(telegramId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<User>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  getUserStats(): Promise<{
    totalUsers: number;
    activeToday: number;
    totalReferrals: number;
    totalPaidOut: number;
  }>;
  getReferralLeaderboard(limit?: number): Promise<Array<User & { rank: number }>>;

  createWithdrawal(withdrawal: InsertWithdrawal): Promise<Withdrawal>;
  getWithdrawal(id: number): Promise<Withdrawal | undefined>;
  getAllWithdrawals(): Promise<Withdrawal[]>;
  updateWithdrawalStatus(id: number, status: string, adminNotes?: string): Promise<Withdrawal | undefined>;
  getPendingWithdrawals(): Promise<Withdrawal[]>;

  createTgeRequest(request: InsertTgeRequest): Promise<TgeRequest>;
  getTgeRequest(id: number): Promise<TgeRequest | undefined>;
  getAllTgeRequests(): Promise<TgeRequest[]>;
  getPendingTgeRequests(): Promise<TgeRequest[]>;
  updateTgeRequestStatus(id: number, status: string, adminNotes?: string): Promise<TgeRequest | undefined>;

  createPresaleRequest(request: InsertPresaleRequest): Promise<PresaleRequest>;
  getPresaleRequest(id: number): Promise<PresaleRequest | undefined>;
  getAllPresaleRequests(): Promise<PresaleRequest[]>;
  getPendingPresaleRequests(): Promise<PresaleRequest[]>;
  updatePresaleRequestStatus(id: number, status: string, adminNotes?: string): Promise<PresaleRequest | undefined>;

  createAnnouncement(announcement: InsertAnnouncement): Promise<Announcement>;
  getAnnouncement(id: number): Promise<Announcement | undefined>;
  getAllAnnouncements(): Promise<Announcement[]>;
  updateAnnouncementRecipientCount(id: number, count: number): Promise<void>;

  getBotSetting(key: string): Promise<BotSettings | undefined>;
  setBotSetting(setting: InsertBotSettings): Promise<BotSettings>;
  getAllBotSettings(): Promise<BotSettings[]>;

  createRequiredChannel(channel: InsertRequiredChannel): Promise<RequiredChannel>;
  getAllRequiredChannels(): Promise<RequiredChannel[]>;
  deleteRequiredChannel(id: number): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<number, any> = new Map();
  private withdrawals: Map<number, any> = new Map();
  private tgeRequests: Map<number, any> = new Map();
  private presaleRequests: Map<number, any> = new Map();
  private announcements: Map<number, any> = new Map();
  private botSettings: Map<string, any> = new Map();
  private requiredChannels: Map<number, any> = new Map();
  
  private currentUserId = 1;
  private currentWithdrawalId = 1;
  private currentTgeRequestId = 1;
  private currentPresaleRequestId = 1;
  private currentAnnouncementId = 1;
  private currentBotSettingsId = 1;
  private currentChannelId = 1;

  constructor() {
    this.initializeDefaults();
  }

  private initializeDefaults() {
    const settings = [
      { key: "bot_token", value: "7757005461:AAExVWcuNpMxmp-46zoCz5Az53QMGPVwxRg" },
      { key: "bot_username", value: "@YourTeleBot" },
      { key: "welcome_bonus", value: "0.10" },
      { key: "referral_reward", value: "0.10" },
      { key: "min_withdrawal", value: "1.00" },
      { key: "auto_approve_withdrawals", value: "manual" },
      { key: "admin_email", value: "Gtech@panel" },
      { key: "admin_password", value: "GtechProject" },
    ];

    settings.forEach(setting => {
      const botSetting = {
        id: this.currentBotSettingsId++,
        key: setting.key,
        value: setting.value,
        updatedAt: new Date(),
      };
      this.botSettings.set(setting.key, botSetting);
    });

    const channels = ["@Restrictionlesschat", "@botfypay", "@Crpto_Hnter", "@groupofincom"];
    channels.forEach(username => {
      const channel = {
        id: this.currentChannelId++,
        channelUsername: username,
        channelTitle: username,
        isActive: true,
        addedAt: new Date(),
      };
      this.requiredChannels.set(channel.id, channel);
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByTelegramId(telegramId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((user: any) => user.telegramId === telegramId);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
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
      isActive: insertUser.isActive !== undefined ? insertUser.isActive : true,
      tgeJoined: insertUser.tgeJoined || false,
      presaleJoined: insertUser.presaleJoined || false,
      joinedAt: new Date(),
      lastActive: new Date(),
    };
    this.users.set(user.id, user);
    return user as User;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updatedUser = { ...user, ...updates, lastActive: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser as User;
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values()).sort((a: any, b: any) => 
      b.joinedAt.getTime() - a.joinedAt.getTime()
    );
  }

  async getUserStats(): Promise<{
    totalUsers: number;
    activeToday: number;
    totalReferrals: number;
    totalPaidOut: number;
  }> {
    const users = Array.from(this.users.values());
    const withdrawals = Array.from(this.withdrawals.values());
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return {
      totalUsers: users.length,
      activeToday: users.filter((user: any) => user.lastActive >= today).length,
      totalReferrals: users.reduce((sum: number, user: any) => sum + (user.referrals || 0), 0),
      totalPaidOut: withdrawals
        .filter((w: any) => w.status === "approved")
        .reduce((sum: number, w: any) => sum + w.amount, 0),
    };
  }

  async getReferralLeaderboard(limit = 20): Promise<Array<User & { rank: number }>> {
    const users = Array.from(this.users.values())
      .filter((u: any) => u.referrals > 0)
      .sort((a: any, b: any) => b.referrals - a.referrals)
      .slice(0, limit);
    return users.map((user: any, index: number) => ({ ...user, rank: index + 1 }));
  }

  async createWithdrawal(insertWithdrawal: InsertWithdrawal): Promise<Withdrawal> {
    const withdrawal = {
      id: this.currentWithdrawalId++,
      userId: insertWithdrawal.userId,
      amount: insertWithdrawal.amount,
      wallet: insertWithdrawal.wallet,
      status: insertWithdrawal.status || "pending",
      requestedAt: new Date(),
      processedAt: null,
      adminNotes: null,
    };
    this.withdrawals.set(withdrawal.id, withdrawal);
    return withdrawal as Withdrawal;
  }

  async getWithdrawal(id: number): Promise<Withdrawal | undefined> {
    return this.withdrawals.get(id);
  }

  async getAllWithdrawals(): Promise<Withdrawal[]> {
    return Array.from(this.withdrawals.values()).sort((a: any, b: any) => 
      b.requestedAt.getTime() - a.requestedAt.getTime()
    );
  }

  async updateWithdrawalStatus(id: number, status: string, adminNotes?: string): Promise<Withdrawal | undefined> {
    const withdrawal = this.withdrawals.get(id);
    if (!withdrawal) return undefined;
    const updatedWithdrawal = {
      ...withdrawal,
      status,
      adminNotes: adminNotes || withdrawal.adminNotes,
      processedAt: new Date(),
    };
    this.withdrawals.set(id, updatedWithdrawal);
    return updatedWithdrawal as Withdrawal;
  }

  async getPendingWithdrawals(): Promise<Withdrawal[]> {
    return Array.from(this.withdrawals.values()).filter((w: any) => w.status === "pending");
  }

  async createTgeRequest(insertRequest: InsertTgeRequest): Promise<TgeRequest> {
    const request = {
      id: this.currentTgeRequestId++,
      userId: insertRequest.userId,
      oxapayTrack: insertRequest.oxapayTrack || null,
      txHash: insertRequest.txHash || null,
      status: insertRequest.status || "pending",
      createdAt: new Date(),
      reviewedAt: null,
      adminNotes: null,
    };
    this.tgeRequests.set(request.id, request);
    return request as TgeRequest;
  }

  async getTgeRequest(id: number): Promise<TgeRequest | undefined> {
    return this.tgeRequests.get(id);
  }

  async getAllTgeRequests(): Promise<TgeRequest[]> {
    return Array.from(this.tgeRequests.values()).sort((a: any, b: any) =>
      b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async getPendingTgeRequests(): Promise<TgeRequest[]> {
    return Array.from(this.tgeRequests.values()).filter((r: any) => r.status === "pending");
  }

  async updateTgeRequestStatus(id: number, status: string, adminNotes?: string): Promise<TgeRequest | undefined> {
    const request = this.tgeRequests.get(id);
    if (!request) return undefined;
    const updated = { ...request, status, adminNotes: adminNotes || request.adminNotes, reviewedAt: new Date() };
    this.tgeRequests.set(id, updated);
    return updated as TgeRequest;
  }

  async createPresaleRequest(insertRequest: InsertPresaleRequest): Promise<PresaleRequest> {
    const request = {
      id: this.currentPresaleRequestId++,
      userId: insertRequest.userId,
      oxapayTrack: insertRequest.oxapayTrack || null,
      txHash: insertRequest.txHash || null,
      status: insertRequest.status || "pending",
      createdAt: new Date(),
      reviewedAt: null,
      adminNotes: null,
    };
    this.presaleRequests.set(request.id, request);
    return request as PresaleRequest;
  }

  async getPresaleRequest(id: number): Promise<PresaleRequest | undefined> {
    return this.presaleRequests.get(id);
  }

  async getAllPresaleRequests(): Promise<PresaleRequest[]> {
    return Array.from(this.presaleRequests.values()).sort((a: any, b: any) =>
      b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async getPendingPresaleRequests(): Promise<PresaleRequest[]> {
    return Array.from(this.presaleRequests.values()).filter((r: any) => r.status === "pending");
  }

  async updatePresaleRequestStatus(id: number, status: string, adminNotes?: string): Promise<PresaleRequest | undefined> {
    const request = this.presaleRequests.get(id);
    if (!request) return undefined;
    const updated = { ...request, status, adminNotes: adminNotes || request.adminNotes, reviewedAt: new Date() };
    this.presaleRequests.set(id, updated);
    return updated as PresaleRequest;
  }

  async createAnnouncement(insertAnnouncement: InsertAnnouncement): Promise<Announcement> {
    const announcement = {
      id: this.currentAnnouncementId++,
      content: insertAnnouncement.content,
      messageType: insertAnnouncement.messageType || "text",
      mediaUrl: insertAnnouncement.mediaUrl || null,
      buttonText: insertAnnouncement.buttonText || null,
      buttonUrl: insertAnnouncement.buttonUrl || null,
      pinMessage: insertAnnouncement.pinMessage || false,
      disableNotification: insertAnnouncement.disableNotification || false,
      sentAt: new Date(),
      recipientCount: 0,
    };
    this.announcements.set(announcement.id, announcement);
    return announcement as Announcement;
  }

  async getAnnouncement(id: number): Promise<Announcement | undefined> {
    return this.announcements.get(id);
  }

  async getAllAnnouncements(): Promise<Announcement[]> {
    return Array.from(this.announcements.values()).sort((a: any, b: any) => 
      b.sentAt.getTime() - a.sentAt.getTime()
    );
  }

  async updateAnnouncementRecipientCount(id: number, count: number): Promise<void> {
    const announcement = this.announcements.get(id);
    if (announcement) {
      announcement.recipientCount = count;
      this.announcements.set(id, announcement);
    }
  }

  async getBotSetting(key: string): Promise<BotSettings | undefined> {
    return this.botSettings.get(key);
  }

  async setBotSetting(insertSetting: InsertBotSettings): Promise<BotSettings> {
    const existing = this.botSettings.get(insertSetting.key);
    const setting = {
      id: existing?.id || this.currentBotSettingsId++,
      key: insertSetting.key,
      value: insertSetting.value,
      updatedAt: new Date(),
    };
    this.botSettings.set(setting.key, setting);
    return setting as BotSettings;
  }

  async getAllBotSettings(): Promise<BotSettings[]> {
    return Array.from(this.botSettings.values());
  }

  async createRequiredChannel(insertChannel: InsertRequiredChannel): Promise<RequiredChannel> {
    const channel = {
      id: this.currentChannelId++,
      channelUsername: insertChannel.channelUsername,
      channelTitle: insertChannel.channelTitle || null,
      isActive: insertChannel.isActive !== undefined ? insertChannel.isActive : true,
      addedAt: new Date(),
    };
    this.requiredChannels.set(channel.id, channel);
    return channel as RequiredChannel;
  }

  async getAllRequiredChannels(): Promise<RequiredChannel[]> {
    return Array.from(this.requiredChannels.values()).filter((c: any) => c.isActive);
  }

  async deleteRequiredChannel(id: number): Promise<void> {
    this.requiredChannels.delete(id);
  }
}

export const storage = new MemStorage();
