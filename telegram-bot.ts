import TelegramBot from "node-telegram-bot-api";
import { storage } from "./storage";
import type { Announcement } from "@shared/schema";
import path from "path";

let bot: TelegramBot | null = null;

export async function startTelegramBot() {
  try {
    const botTokenSetting = await storage.getBotSetting("bot_token");
    const token = botTokenSetting?.value || process.env.TELEGRAM_BOT_TOKEN || "7757005461:AAExVWcuNpMxmp-46zoCz5Az53QMGPVwxRg";
    
    bot = new TelegramBot(token, { polling: true });
    
    console.log("🤖 Telegram bot started successfully");

    // Handle /start command
    bot.onText(/\/start(?:\s+(.+))?/, async (msg, match) => {
      const chatId = msg.chat.id;
      const referrerId = match?.[1] ? parseInt(match[1]) : null;
      
      try {
        await handleStartCommand(chatId, msg.from!, referrerId);
      } catch (error) {
        console.error("Error handling /start command:", error);
        bot?.sendMessage(chatId, "❌ An error occurred. Please try again later.");
      }
    });

    // Handle callback queries
    bot.on("callback_query", async (query) => {
      try {
        await handleCallbackQuery(query);
      } catch (error) {
        console.error("Error handling callback query:", error);
      }
    });

    // Handle text messages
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

async function handleStartCommand(chatId: number, from: TelegramBot.User, referrerId: number | null) {
  const telegramId = from.id.toString();
  
  // Check if user already exists
  let user = await storage.getUserByTelegramId(telegramId);
  
  if (!user) {
    // Create new user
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
      isActive: true,
    });

    // Process referral if valid
    if (referrerId && referrerId !== from.id) {
      const referrer = await storage.getUser(referrerId);
      if (referrer) {
        const referralRewardSetting = await storage.getBotSetting("referral_reward");
        const referralReward = parseFloat(referralRewardSetting?.value || "0.1");
        
        // Check if user joined all required channels
        const hasJoinedAllChannels = await checkChannelMembership(chatId);
        
        if (hasJoinedAllChannels) {
          await storage.updateUser(referrer.id, {
            referrals: referrer.referrals + 1,
            balance: referrer.balance + referralReward,
          });

          // Notify referrer
          try {
            await bot?.sendMessage(referrer.telegramId, 
              `🎉 New Referral!\n\n` +
              `You earned $${referralReward.toFixed(2)} for referring a new user!\n\n` +
              `💰 Your balance: $${(referrer.balance + referralReward).toFixed(2)}\n` +
              `👥 Total referrals: ${referrer.referrals + 1}`
            );
          } catch (error) {
            console.error("Failed to notify referrer:", error);
          }
        }
      }
    }
  }

  // Send welcome message with channel verification
  await sendChannelVerificationMessage(chatId, user);
}

async function sendChannelVerificationMessage(chatId: number, user: any) {
  const channels = await storage.getAllRequiredChannels();
  
  let channelList = "";
  channels.forEach((channel, index) => {
    channelList += `${index + 1}. ${channel.channelUsername}\n`;
  });

  const message = 
    `🎉 Welcome to our bot!\n\n` +
    `💰 Welcome bonus: $${user.balance.toFixed(2)}\n\n` +
    `📋 Please join all required channels:\n${channelList}\n` +
    `✅ After joining all channels, click the button below to verify and start earning!`;

  const keyboard = {
    inline_keyboard: [[
      { text: "✅ I have joined all channels", callback_data: "verify_channels" }
    ]]
  };

  await bot?.sendMessage(chatId, message, {
    reply_markup: keyboard
  });
}

async function handleCallbackQuery(query: TelegramBot.CallbackQuery) {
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

async function handleChannelVerification(chatId: number, userId: number) {
  const hasJoined = await checkChannelMembership(userId);
  
  if (hasJoined) {
    await showMainMenu(chatId, userId);
  } else {
    await bot?.sendMessage(chatId,
      "❌ Please join all required channels first!\n\n" +
      "Make sure you've joined every channel listed above, then try again."
    );
  }
}

async function checkChannelMembership(userId: number): Promise<boolean> {
  try {
    const channels = await storage.getAllRequiredChannels();
    
    for (const channel of channels) {
      try {
        const member = await bot?.getChatMember(channel.channelUsername, userId);
        if (!member || (member.status !== "member" && member.status !== "administrator" && member.status !== "creator")) {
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

async function showMainMenu(chatId: number, userId: number) {
  const user = await storage.getUserByTelegramId(userId.toString());
  if (!user) return;

  const referralLink = `https://t.me/${await getBotUsername()}?start=${user.id}`;
  
  const message = 
    `🎉 Welcome ${user.firstName || 'User'}!\n\n` +
    `💰 Balance: $${user.balance.toFixed(2)}\n` +
    `👥 Referrals: ${user.referrals}\n` +
    `💵 Earn $0.10 per referral\n\n` +
    `🔗 Your referral link:\n${referralLink}\n\n` +
    `💡 Minimum withdrawal: $1.00`;

  const keyboard = {
    inline_keyboard: [
      [
        { text: "💰 Balance", callback_data: "balance" },
        { text: "👥 Referrals", callback_data: "referrals" }
      ],
      [
        { text: "💸 Withdraw", callback_data: "withdraw" }
      ]
    ]
  };

  await bot?.sendMessage(chatId, message, {
    reply_markup: keyboard
  });
}

async function showBalance(chatId: number, userId: number) {
  const user = await storage.getUserByTelegramId(userId.toString());
  if (!user) return;

  const message = 
    `💰 Your Balance\n\n` +
    `Current Balance: $${user.balance.toFixed(2)}\n` +
    `Total Earned: $${(user.referrals * 0.1 + 0.1).toFixed(2)}\n` +
    `Welcome Bonus: $0.10\n` +
    `Referral Earnings: $${(user.referrals * 0.1).toFixed(2)}`;

  const keyboard = {
    inline_keyboard: [[
      { text: "🔙 Back to Menu", callback_data: "main_menu" }
    ]]
  };

  await bot?.sendMessage(chatId, message, {
    reply_markup: keyboard
  });
}

async function showReferrals(chatId: number, userId: number) {
  const user = await storage.getUserByTelegramId(userId.toString());
  if (!user) return;

  const referralLink = `https://t.me/${await getBotUsername()}?start=${user.id}`;
  
  const message = 
    `👥 Referral System\n\n` +
    `Total Referrals: ${user.referrals}\n` +
    `Referral Earnings: $${(user.referrals * 0.1).toFixed(2)}\n` +
    `Earn per referral: $0.10\n\n` +
    `🔗 Share your link:\n${referralLink}\n\n` +
    `💡 Your referrals must join all required channels to count!`;

  const keyboard = {
    inline_keyboard: [[
      { text: "🔙 Back to Menu", callback_data: "main_menu" }
    ]]
  };

  await bot?.sendMessage(chatId, message, {
    reply_markup: keyboard
  });
}

async function showWithdrawOptions(chatId: number, userId: number) {
  const user = await storage.getUserByTelegramId(userId.toString());
  if (!user) return;

  const minWithdrawalSetting = await storage.getBotSetting("min_withdrawal");
  const minWithdrawal = parseFloat(minWithdrawalSetting?.value || "1.00");

  if (user.balance >= minWithdrawal) {
    const message = 
      `💸 Withdrawal Request\n\n` +
      `Available Balance: $${user.balance.toFixed(2)}\n` +
      `Minimum Withdrawal: $${minWithdrawal.toFixed(2)}\n\n` +
      `Please send your USDT wallet address:`;

    await bot?.sendMessage(chatId, message);
    
    // Set user state to awaiting wallet
    // In a real implementation, you'd store this in a session/state management system
  } else {
    const needed = minWithdrawal - user.balance;
    const referralsNeeded = Math.ceil(needed / 0.1);
    
    const message = 
      `❌ Insufficient Balance\n\n` +
      `Current Balance: $${user.balance.toFixed(2)}\n` +
      `Minimum Withdrawal: $${minWithdrawal.toFixed(2)}\n` +
      `Amount Needed: $${needed.toFixed(2)}\n\n` +
      `👥 Refer ${referralsNeeded} more friends to withdraw!`;

    const keyboard = {
      inline_keyboard: [[
        { text: "🔙 Back to Menu", callback_data: "main_menu" }
      ]]
    };

    await bot?.sendMessage(chatId, message, {
      reply_markup: keyboard
    });
  }
}

async function handleWithdrawRequest(chatId: number, userId: number, callbackData: string) {
  // This function handles withdrawal confirmation
  await bot?.sendMessage(chatId, "Please send your USDT wallet address:");
}

async function handleTextMessage(msg: TelegramBot.Message) {
  const chatId = msg.chat.id;
  const userId = msg.from?.id;
  const text = msg.text;
  
  if (!userId || !text) return;

  // Check if this looks like a wallet address (simple validation)
  if (text.length > 20 && (text.startsWith("T") || text.startsWith("0x") || text.includes("usdt"))) {
    await handleWalletSubmission(chatId, userId, text);
  }
}

async function handleWalletSubmission(chatId: number, userId: number, wallet: string) {
  const user = await storage.getUserByTelegramId(userId.toString());
  if (!user) return;

  const minWithdrawalSetting = await storage.getBotSetting("min_withdrawal");
  const minWithdrawal = parseFloat(minWithdrawalSetting?.value || "1.00");

  if (user.balance >= minWithdrawal) {
    // Create withdrawal request
    await storage.createWithdrawal({
      userId: user.id,
      amount: user.balance,
      wallet: wallet,
      status: "pending",
    });

    // Update user wallet
    await storage.updateUser(user.id, { wallet });

    const message = 
      `✅ *Withdrawal Request Submitted*\n\n` +
      `Amount: $${user.balance.toFixed(2)}\n` +
      `Wallet: \`${wallet}\`\n\n` +
      `⏳ Please wait 24-48 hours for processing.\n` +
      `You will be notified when your payment is sent.`;

    await bot?.sendMessage(chatId, message, { parse_mode: "Markdown" });
  }
}

export async function sendAnnouncementToUsers(announcement: Announcement): Promise<number> {
  if (!bot) {
    throw new Error("Bot not initialized");
  }

  const users = await storage.getAllUsers();
  let sentCount = 0;

  for (const user of users) {
    try {
      if (announcement.messageType === "text") {
        const keyboard = announcement.buttonUrl ? {
          inline_keyboard: [[
            { text: announcement.buttonText || "Visit Link", url: announcement.buttonUrl }
          ]]
        } : undefined;

        await bot.sendMessage(user.telegramId, announcement.content, {
          parse_mode: "Markdown",
          reply_markup: keyboard,
          disable_notification: announcement.disableNotification,
        });
      } else if (announcement.mediaUrl) {
        const mediaPath = path.join(process.cwd(), announcement.mediaUrl);
        
        switch (announcement.messageType) {
          case "photo":
            await bot.sendPhoto(user.telegramId, mediaPath, {
              caption: announcement.content,
              parse_mode: "Markdown",
              disable_notification: announcement.disableNotification,
            });
            break;
          case "video":
            await bot.sendVideo(user.telegramId, mediaPath, {
              caption: announcement.content,
              parse_mode: "Markdown",
              disable_notification: announcement.disableNotification,
            });
            break;
          case "audio":
            await bot.sendAudio(user.telegramId, mediaPath, {
              caption: announcement.content,
              parse_mode: "Markdown",
              disable_notification: announcement.disableNotification,
            });
            break;
          case "document":
            await bot.sendDocument(user.telegramId, mediaPath, {
              caption: announcement.content,
              parse_mode: "Markdown",
              disable_notification: announcement.disableNotification,
            });
            break;
        }
      }
      
      sentCount++;
      
      // Add delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`Failed to send announcement to user ${user.telegramId}:`, error);
    }
  }

  return sentCount;
}

async function getBotUsername(): Promise<string> {
  try {
    const botUsernameSetting = await storage.getBotSetting("bot_username");
    return botUsernameSetting?.value?.replace("@", "") || "YourTeleBot";
  } catch (error) {
    return "YourTeleBot";
  }
}
