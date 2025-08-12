const TelegramWeatherBot = require('./src/service/telegram');

console.log('🚀 Запуск Telegram Weather Bot...');

// Перевіряємо наявність необхідних змінних середовища
const requiredEnvVars = ['TELEGRAM_BOT_TOKEN', 'OPENWEATHER_API_KEY'];
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error('❌ Відсутні обов\'язкові змінні середовища:', missingVars.join(', '));
  console.error('Створіть файл .env з наступними змінними:');
  console.error('TELEGRAM_BOT_TOKEN=your_bot_token');
  console.error('OPENWEATHER_API_KEY=your_api_key');
  console.error('CHANNEL_ID=your_channel_id (опціонально)');
  console.error('DEFAULT_CITY=Київ (опціонально)');
  console.error('CRON_SCHEDULE="0 7 * * *" (опціонально)');
  process.exit(1);
}

// Створюємо екземпляр бота
const bot = new TelegramWeatherBot();

// Обробка сигналів завершення
process.on('SIGINT', () => {
  console.log('\n🛑 Отримано сигнал SIGINT, завершуємо роботу...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Отримано сигнал SIGTERM, завершуємо роботу...');
  process.exit(0);
});

// Обробка необроблених помилок
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Необроблене відхилення Promise:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Необроблена помилка:', error);
  process.exit(1);
});

console.log('✅ Telegram Weather Bot запущено успішно!');
console.log('📋 Доступні команди:');
console.log('   /weather [місто] - поточна погода');
console.log('   /forecast [місто] - прогноз на 5 днів');
console.log('   /help - довідка');

// Експортуємо bot для використання в інших модулях
module.exports = bot;