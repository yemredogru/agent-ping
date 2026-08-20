import axios from 'axios';
import { config } from './config.js';

/**
 * Publisher handles Telegram alert communications, supporting actual API calls
 * when credentials exist, and fallback simulation reporting.
 */
export class Publisher {
  /**
   * Publishes Telegram announcements.
   * @param {string} messageText - The message string to broadcast
   */
  async publish(messageText) {
    const isMock = config.mockMode || config.telegram.botToken === 'mock-telegram-token' || !config.telegram.botToken;

    console.log(`[Publisher] Posting to Telegram...`);
    console.log(`--------------------------------------------------`);
    console.log(messageText);
    console.log(`--------------------------------------------------`);

    if (isMock) {
      console.log(`[Publisher] [MOCK MODE] Telegram post simulated successfully.`);
      return { status: 'SIMULATED', url: 'https://t.me/mock_channel/123' };
    }

    try {
      console.log(`[Publisher] Sending message to Telegram channel...`);
      const response = await axios.post(
        `https://api.telegram.org/bot${config.telegram.botToken}/sendMessage`,
        {
          chat_id: config.telegram.chatId,
          text: messageText,
          parse_mode: 'Markdown'
        }
      );
      console.log(`[Publisher] Telegram Bot API post success.`);
      return { status: 'SUCCESS', messageId: response.data.result.message_id };
    } catch (err) {
      console.error(`[Publisher] Failed publishing to Telegram.`, err.response?.data || err.message);
      return { status: 'FAILED', error: err.response?.data || err.message };
    }
  }
}
