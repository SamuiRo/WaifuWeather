require('dotenv').config();

module.exports = {
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
  CHANNEL_ID: process.env.CHANNEL_ID,
  OPENWEATHER_API_KEY: process.env.OPENWEATHER_API_KEY,
  CRON_SCHEDULE: process.env.CRON_SCHEDULE || '0 7 * * *', // За замовчуванням 7:00 ранку
  DEFAULT_CITY: process.env.DEFAULT_CITY || 'Київ', // Місто за замовчуванням для ранкових повідомлень
  
  // Whitelist налаштування
  WHITELIST_ENABLED: process.env.WHITELIST_ENABLED === 'true' || false,
  WHITELIST_USERS: process.env.WHITELIST_USERS ? process.env.WHITELIST_USERS.split(',').map(id => id.trim()) : [],
  WHITELIST_GROUPS: process.env.WHITELIST_GROUPS ? process.env.WHITELIST_GROUPS.split(',').map(id => id.trim()) : [],
  WHITELIST_ADMINS: process.env.WHITELIST_ADMINS ? process.env.WHITELIST_ADMINS.split(',').map(id => id.trim()) : [],
};