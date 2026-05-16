import { apiRequest } from "./queryClient";

export interface UserStats {
  totalUsers: number;
  activeToday: number;
  totalReferrals: number;
  totalPaidOut: number;
}

export interface User {
  id: number;
  telegramId: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  balance: number;
  referrals: number;
  referredBy?: number;
  wallet?: string;
  isActive: boolean;
  tgeJoined: boolean;
  presaleJoined: boolean;
  joinedAt: string;
  lastActive: string;
  rank?: number;
}

export interface Withdrawal {
  id: number;
  userId: number;
  amount: number;
  wallet: string;
  status: string;
  requestedAt: string;
  processedAt?: string;
  adminNotes?: string;
}

export interface TgeRequest {
  id: number;
  userId: number;
  oxapayTrack?: string;
  txHash?: string;
  status: string;
  createdAt: string;
  reviewedAt?: string;
  adminNotes?: string;
  user?: User;
}

export interface PresaleRequest {
  id: number;
  userId: number;
  oxapayTrack?: string;
  txHash?: string;
  status: string;
  createdAt: string;
  reviewedAt?: string;
  adminNotes?: string;
  user?: User;
}

export interface Announcement {
  id: number;
  content: string;
  messageType: string;
  mediaUrl?: string;
  buttonText?: string;
  buttonUrl?: string;
  pinMessage: boolean;
  disableNotification: boolean;
  sentAt: string;
  recipientCount: number;
}

export interface BotSettings {
  id: number;
  key: string;
  value: string;
  updatedAt: string;
}

export interface RequiredChannel {
  id: number;
  channelUsername: string;
  channelTitle?: string;
  isActive: boolean;
  addedAt: string;
}

export const api = {
  // Auth
  login: async (email: string, password: string): Promise<{ token: string; email: string }> => {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      credentials: "include",
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.message || "Login failed");
    }
    return response.json();
  },

  logout: async (): Promise<void> => {
    await apiRequest("POST", "/api/auth/logout");
  },

  getMe: async (): Promise<{ email: string }> => {
    const response = await apiRequest("GET", "/api/auth/me");
    return response.json();
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    await apiRequest("POST", "/api/auth/change-password", { currentPassword, newPassword });
  },

  // Users
  getUserStats: async (): Promise<UserStats> => {
    const response = await apiRequest("GET", "/api/users/stats");
    return response.json();
  },

  getUsers: async (): Promise<User[]> => {
    const response = await apiRequest("GET", "/api/users");
    return response.json();
  },

  getReferralLeaderboard: async (limit = 20): Promise<User[]> => {
    const response = await apiRequest("GET", `/api/users/leaderboard?limit=${limit}`);
    return response.json();
  },

  updateUser: async (id: number, updates: Partial<User>): Promise<User> => {
    const response = await apiRequest("PATCH", `/api/users/${id}`, updates);
    return response.json();
  },

  // Withdrawals
  getWithdrawals: async (): Promise<Withdrawal[]> => {
    const response = await apiRequest("GET", "/api/withdrawals");
    return response.json();
  },

  getPendingWithdrawals: async (): Promise<Withdrawal[]> => {
    const response = await apiRequest("GET", "/api/withdrawals/pending");
    return response.json();
  },

  updateWithdrawalStatus: async (id: number, status: string, adminNotes?: string): Promise<Withdrawal> => {
    const response = await apiRequest("PATCH", `/api/withdrawals/${id}/status`, { status, adminNotes });
    return response.json();
  },

  // TGE Requests
  getTgeRequests: async (): Promise<TgeRequest[]> => {
    const response = await apiRequest("GET", "/api/tge-requests");
    return response.json();
  },

  getPendingTgeRequests: async (): Promise<TgeRequest[]> => {
    const response = await apiRequest("GET", "/api/tge-requests/pending");
    return response.json();
  },

  updateTgeRequestStatus: async (id: number, status: string, adminNotes?: string): Promise<TgeRequest> => {
    const response = await apiRequest("PATCH", `/api/tge-requests/${id}/status`, { status, adminNotes });
    return response.json();
  },

  // Presale Requests
  getPresaleRequests: async (): Promise<PresaleRequest[]> => {
    const response = await apiRequest("GET", "/api/presale-requests");
    return response.json();
  },

  getPendingPresaleRequests: async (): Promise<PresaleRequest[]> => {
    const response = await apiRequest("GET", "/api/presale-requests/pending");
    return response.json();
  },

  updatePresaleRequestStatus: async (id: number, status: string, adminNotes?: string): Promise<PresaleRequest> => {
    const response = await apiRequest("PATCH", `/api/presale-requests/${id}/status`, { status, adminNotes });
    return response.json();
  },

  // Announcements
  getAnnouncements: async (): Promise<Announcement[]> => {
    const response = await apiRequest("GET", "/api/announcements");
    return response.json();
  },

  createAnnouncement: async (formData: FormData): Promise<Announcement> => {
    const token = localStorage.getItem("admin_token");
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const response = await fetch("/api/announcements", {
      method: "POST",
      headers,
      body: formData,
      credentials: "include",
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`${response.status}: ${errorText}`);
    }

    return response.json();
  },

  // Settings
  getBotSettings: async (): Promise<BotSettings[]> => {
    const response = await apiRequest("GET", "/api/settings");
    return response.json();
  },

  updateBotSettings: async (settings: Record<string, string>): Promise<BotSettings[]> => {
    const response = await apiRequest("POST", "/api/settings", settings);
    return response.json();
  },

  // Channels
  getRequiredChannels: async (): Promise<RequiredChannel[]> => {
    const response = await apiRequest("GET", "/api/channels");
    return response.json();
  },

  addRequiredChannel: async (channelUsername: string, channelTitle?: string): Promise<RequiredChannel> => {
    const response = await apiRequest("POST", "/api/channels", { channelUsername, channelTitle });
    return response.json();
  },

  deleteRequiredChannel: async (id: number): Promise<void> => {
    await apiRequest("DELETE", `/api/channels/${id}`);
  },
};
