const TelegramBot = require("node-telegram-bot-api");
const cron = require("node-cron");
const path = require("path");
const fs = require("fs");
const weatherService = require("./weather");

const {
  TELEGRAM_BOT_TOKEN,
  CHANNEL_ID,
  CRON_SCHEDULE,
  DEFAULT_CITY,
  WHITELIST_ENABLED,
  WHITELIST_USERS,
  WHITELIST_GROUPS,
  WHITELIST_ADMINS,
} = require("../config/app.config");

class TelegramWeatherBot {
  constructor() {
    this.bot = new TelegramBot(TELEGRAM_BOT_TOKEN, { polling: true });
    this.ensureGifsDirectory(); // Створюємо папку для гіфок якщо її немає
    this.setupEventHandlers();
    this.setupCommands();
    this.scheduleDailyWeather();
  }

  setupEventHandlers() {
    this.bot.on("error", (error) => {
      console.error("❌ Помилка бота:", error.message);
    });

    this.bot.on("polling_error", (error) => {
      console.error("❌ Помилка polling:", error.message);
    });

    console.log("✅ Telegram bot запущено успішно!");
  }

  setupCommands() {
    // Видаляємо неіснуючий middleware this.bot.use()

    // Команда для отримання поточної погоди
    this.bot.onText(/\/weather (.+)/, async (msg, match) => {
      // Перевіряємо доступ на початку кожної команди
      if (!this.isAccessAllowed(msg)) {
        this.handleUnauthorizedAccess(msg);
        return;
      }

      const chatId = msg.chat.id;
      const cityName = match[1];

      try {
        await this.sendWeatherForCity(chatId, cityName);
      } catch (error) {
        console.error("Помилка при отриманні погоди:", error.message);
        this.bot.sendMessage(chatId, `❌ Помилка: ${error.message}`);
      }
    });

    // Команда для отримання прогнозу на 5 днів
    this.bot.onText(/\/forecast (.+)/, async (msg, match) => {
      // Перевіряємо доступ
      if (!this.isAccessAllowed(msg)) {
        this.handleUnauthorizedAccess(msg);
        return;
      }

      const chatId = msg.chat.id;
      const cityName = match[1];

      try {
        await this.sendForecastForCity(chatId, cityName);
      } catch (error) {
        console.error("Помилка при отриманні прогнозу:", error.message);
        this.bot.sendMessage(chatId, `❌ Помилка: ${error.message}`);
      }
    });

    // Команди для адміністраторів
    this.bot.onText(/\/whitelist_add (.+)/, async (msg, match) => {
      // Перевіряємо доступ та права адміністратора
      if (!this.isAccessAllowed(msg)) {
        this.handleUnauthorizedAccess(msg);
        return;
      }

      if (this.isAdmin(msg.from.id)) {
        await this.handleWhitelistAdd(msg, match[1]);
      } else {
        this.bot.sendMessage(
          msg.chat.id,
          "🚫 Тільки адміністратори можуть використовувати цю команду"
        );
      }
    });

    this.bot.onText(/\/whitelist_remove (.+)/, async (msg, match) => {
      // Перевіряємо доступ та права адміністратора
      if (!this.isAccessAllowed(msg)) {
        this.handleUnauthorizedAccess(msg);
        return;
      }

      if (this.isAdmin(msg.from.id)) {
        await this.handleWhitelistRemove(msg, match[1]);
      } else {
        this.bot.sendMessage(
          msg.chat.id,
          "🚫 Тільки адміністратори можуть використовувати цю команду"
        );
      }
    });

    this.bot.onText(/\/whitelist_status/, async (msg) => {
      // Перевіряємо доступ та права адміністратора
      if (!this.isAccessAllowed(msg)) {
        this.handleUnauthorizedAccess(msg);
        return;
      }

      if (this.isAdmin(msg.from.id)) {
        await this.handleWhitelistStatus(msg);
      } else {
        this.bot.sendMessage(
          msg.chat.id,
          "🚫 Тільки адміністратори можуть використовувати цю команду"
        );
      }
    });

    // Команда допомоги
    this.bot.onText(/\/start|\/help/, (msg) => {
      // Перевіряємо доступ
      if (!this.isAccessAllowed(msg)) {
        this.handleUnauthorizedAccess(msg);
        return;
      }

      const chatId = msg.chat.id;
      const isAdmin = this.isAdmin(msg.from.id);

      let helpMessage = `
🌤️ *Привіт! Я бот погоди*

*Доступні команди:*
• \`/weather [місто]\` - поточна погода
• \`/forecast [місто]\` - прогноз на 5 днів
• \`/help\` - ця довідка

*Приклади:*
• \`/weather Київ\`
• \`/weather London\`
• \`/forecast Львів\`

Щоранку о 7:00 я автоматично надсилаю прогноз погоди для міста ${DEFAULT_CITY}.
      `;

      if (isAdmin) {
        helpMessage += `

*Команди адміністратора:*
• \`/whitelist_add [user_id/chat_id]\` - додати до whitelist
• \`/whitelist_remove [user_id/chat_id]\` - видалити з whitelist
• \`/whitelist_status\` - статус whitelist
        `;
      }

      if (WHITELIST_ENABLED) {
        helpMessage += `\n\n⚠️ *Увага:* Бот працює в режимі обмеженого доступу.`;
      }

      this.bot.sendMessage(chatId, helpMessage, { parse_mode: "Markdown" });
    });
  }

  async sendWeatherForCity(chatId, cityName) {
    const message = await this.bot.sendMessage(chatId, "🔍 Шукаю погоду...");

    try {
      // Отримуємо координати міста
      const coordinates = await weatherService.getCoordinates(cityName);
      if (!coordinates || coordinates.length === 0) {
        throw new Error("Місто не знайдено");
      }

      const { lat, lon } = coordinates[0];

      // Отримуємо поточну погоду
      const weather = await weatherService.getCurrentWeather(lat, lon);

      const weatherMessage = this.formatWeatherMessage(weather);
      const gifPath = this.getWeatherGif(weather);

      // Видаляємо попереднє повідомлення
      await this.bot.deleteMessage(chatId, message.message_id);

      // Надсилаємо гіфку з текстом
      if (gifPath) {
        await this.bot.sendAnimation(
          chatId,
          gifPath,
          {
            caption: weatherMessage,
            parse_mode: "Markdown",
          },
          {
            contentType: "image/gif",
          }
        );
      } else {
        // Якщо гіфка не знайдена, надсилаємо просто текст
        await this.bot.sendMessage(chatId, weatherMessage, {
          parse_mode: "Markdown",
        });
      }
    } catch (error) {
      await this.bot.editMessageText(`❌ Помилка: ${error.message}`, {
        chat_id: chatId,
        message_id: message.message_id,
      });
      throw error;
    }
  }

  // Новий метод для надсилання погоди на весь день
  async sendDayForecastForCity(chatId, cityName) {
    const message = await this.bot.sendMessage(
      chatId,
      "🔍 Отримую прогноз на день..."
    );

    try {
      // Отримуємо координати міста
      const coordinates = await weatherService.getCoordinates(cityName);
      if (!coordinates || coordinates.length === 0) {
        throw new Error("Місто не знайдено");
      }

      const { lat, lon } = coordinates[0];

      // Отримуємо прогноз на день
      const dayForecast = await weatherService.getDayForecast(lat, lon);

      const dayForecastMessage = this.formatDayForecastMessage(dayForecast);
      const gifPath = this.getWeatherGif(dayForecast);

      // Видаляємо попереднє повідомлення
      await this.bot.deleteMessage(chatId, message.message_id);

      // Надсилаємо гіфку з текстом
      if (gifPath) {
        await this.bot.sendAnimation(
          chatId,
          gifPath,
          {
            caption: dayForecastMessage,
            parse_mode: "Markdown",
          },
          {
            contentType: "image/gif",
          }
        );
      } else {
        // Якщо гіфка не знайдена, надсилаємо просто текст
        await this.bot.sendMessage(chatId, dayForecastMessage, {
          parse_mode: "Markdown",
        });
      }
    } catch (error) {
      await this.bot.editMessageText(`⌫ Помилка: ${error.message}`, {
        chat_id: chatId,
        message_id: message.message_id,
      });
      throw error;
    }
  }

  async sendForecastForCity(chatId, cityName) {
    const message = await this.bot.sendMessage(chatId, "🔍 Отримую прогноз...");

    try {
      // Отримуємо координати міста
      const coordinates = await weatherService.getCoordinates(cityName);
      if (!coordinates || coordinates.length === 0) {
        throw new Error("Місто не знайдено");
      }

      const { lat, lon } = coordinates[0];

      // Отримуємо прогноз
      const forecast = await weatherService.getForecast(lat, lon);

      const forecastMessage = this.formatForecastMessage(forecast);

      await this.bot.editMessageText(forecastMessage, {
        chat_id: chatId,
        message_id: message.message_id,
        parse_mode: "Markdown",
      });
    } catch (error) {
      await this.bot.editMessageText(`❌ Помилка: ${error.message}`, {
        chat_id: chatId,
        message_id: message.message_id,
      });
      throw error;
    }
  }

  formatWeatherMessage(weather) {
    const {
      location,
      weather: weatherData,
      temperature,
      humidity,
      pressure,
      wind,
      clouds,
    } = weather;

    const weatherIcon = this.getWeatherIcon(weatherData.main);
    const windDirection = this.getWindDirection(wind.direction);

    return `
${weatherIcon} *Погода в ${location.city}, ${location.country}*

🌡️ *Температура:* ${temperature.current}°C (відчувається як ${
      temperature.feels_like
    }°C)
📊 *Мін/Макс:* ${temperature.min}°C / ${temperature.max}°C
☁️ *Опис:* ${weatherData.description}

💧 *Вологість:* ${humidity}%
🌪️ *Тиск:* ${pressure} гПа
💨 *Вітер:* ${wind.speed} м/с ${windDirection}
☁️ *Хмарність:* ${clouds}%

📅 *Оновлено:* ${new Date(weather.timestamp).toLocaleString("uk-UA")}
    `.trim();
  }

  // Новий метод для форматування денного прогнозу
  formatDayForecastMessage(dayForecast) {
    const {
      location,
      weather: weatherData,
      temperature,
      humidity,
      pressure,
      wind,
      clouds,
      pop,
      hourlyForecasts,
    } = dayForecast;

    const weatherIcon = this.getWeatherIcon(weatherData.main);
    const windDirection = this.getWindDirection(wind.direction);

    let message = `
${weatherIcon} *Погода на день в ${location.city}, ${location.country}*

🌡️ *Температура:* ${temperature.min}°C / ${temperature.max}°C
☁️ *Опис:* ${weatherData.description}
💧 *Вологість:* ${humidity}%
🌪️ *Тиск:* ${pressure} гПа
💨 *Вітер:* ${wind.speed} м/с ${windDirection}
☁️ *Хмарність:* ${clouds}%`;

    if (pop > 0) {
      message += `\n🌧️ *Ймовірність опадів:* ${pop}%`;
    }

    // Додаємо погодинний прогноз якщо є дані
    if (hourlyForecasts && hourlyForecasts.length > 0) {
      message += `\n\n⏰ *Погодинний прогноз:*`;
      hourlyForecasts.slice(0, 6).forEach((hourly) => {
        const hourIcon = this.getWeatherIcon(hourly.weather);
        message += `\n${hourly.time}: ${hourIcon} ${hourly.temperature}°C`;
        if (hourly.pop > 0) {
          message += ` (☔ ${hourly.pop}%)`;
        }
      });
    }

    message += `\n\n📅 *Оновлено:* ${new Date(
      dayForecast.timestamp
    ).toLocaleString("uk-UA")}`;

    return message.trim();
  }

  formatForecastMessage(forecast) {
    const { location, forecast: forecastData } = forecast;

    let message = `📅 *Прогноз для ${location.city}, ${location.country}*\n\n`;

    // Групуємо прогноз по днях (беремо кожні 8 записів = 1 день)
    const dailyForecast = [];
    for (let i = 0; i < forecastData.length; i += 8) {
      if (forecastData[i]) {
        dailyForecast.push(forecastData[i]);
      }
    }

    dailyForecast.slice(0, 5).forEach((day, index) => {
      const date = new Date(day.datetime);
      const dayName = date.toLocaleDateString("uk-UA", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
      const icon = this.getWeatherIcon(day.weather.main);

      message += `${icon} *${dayName}*\n`;
      message += `   ${day.temperature.min}°/${day.temperature.max}°C, ${day.weather.description}\n`;
      if (day.pop > 0) {
        message += `   🌧️ Опади: ${day.pop}%\n`;
      }
      message += `\n`;
    });

    return message.trim();
  }

  getWeatherIcon(weatherMain) {
    const icons = {
      Clear: "☀️",
      Clouds: "☁️",
      Rain: "🌧️",
      Drizzle: "🌦️",
      Thunderstorm: "⛈️",
      Snow: "🌨️",
      Mist: "🌫️",
      Smoke: "🌫️",
      Haze: "🌫️",
      Dust: "🌫️",
      Fog: "🌫️",
      Sand: "🌫️",
      Ash: "🌫️",
      Squall: "💨",
      Tornado: "🌪️",
    };

    return icons[weatherMain] || "🌤️";
  }

  getWindDirection(degrees) {
    const directions = [
      "Пн",
      "ПнС",
      "С",
      "СП",
      "П",
      "ПдП",
      "Пд",
      "ПдЗ",
      "З",
      "ЗП",
      "Пн",
      "ПнЗ",
    ];

    return directions[Math.round(degrees / 30) % 12];
  }

  getWeatherGif(weather) {
    try {
      const { temperature, weather: weatherData } = weather;
      const temp = temperature.current;
      const condition = weatherData.main;

      let gifName = null;

      // Визначаємо гіфку за температурою та погодними умовами
      if (condition === "Thunderstorm") {
        gifName = "thunderstorm.gif";
      } else if (condition === "Rain" || condition === "Drizzle") {
        gifName = "rain.gif";
      } else if (condition === "Snow") {
        gifName = "snow.gif";
      } else if (
        condition === "Mist" ||
        condition === "Fog" ||
        condition === "Haze"
      ) {
        gifName = "fog.gif";
      } else if (temp >= 28) {
        gifName = "hot.gif";
      } else if (temp >= 20 && temp <= 27) {
        gifName = "sunny.gif";
      } else if (temp >= 16 && temp <= 19) {
        gifName = "partly_cloudy.gif";
      } else if (temp >= 0 && temp <= 10 && condition === "Snow") {
        gifName = "snow.gif";
      } else if (temp <= -11) {
        gifName = "blizzard.gif";
      } else if (condition === "Clouds") {
        gifName = "cloudy.gif";
      } else {
        // За замовчуванням вибираємо гіфку залежно від температури
        if (temp >= 20) {
          gifName = "sunny.gif";
        } else if (temp >= 16) {
          gifName = "partly_cloudy.gif";
        } else if (temp >= 0) {
          gifName = "cloudy.gif";
        } else {
          gifName = "snow.gif";
        }
      }

      // Перевіряємо чи існує файл гіфки
      const gifPath = path.join(process.cwd(), "src", "gifs", gifName);
      if (fs.existsSync(gifPath)) {
        return gifPath;
      } else {
        console.log(`⚠️ Гіфка не знайдена: ${gifPath}`);
        return null;
      }
    } catch (error) {
      console.error("❌ Помилка при виборі гіфки:", error.message);
      return null;
    }
  }

  scheduleDailyWeather() {
    console.log(
      `📅 Налаштовано автоматичну розсилку на ${CRON_SCHEDULE} для міста ${DEFAULT_CITY}`
    );

    cron.schedule(
      CRON_SCHEDULE,
      async () => {
        console.log("⏰ Надсилаю ранковий прогноз погоди...");

        try {
          if (!CHANNEL_ID) {
            console.error("❌ CHANNEL_ID не налаштовано");
            return;
          }

          // await this.sendWeatherForCity(CHANNEL_ID, DEFAULT_CITY);
          await this.sendDayForecastForCity(CHANNEL_ID, DEFAULT_CITY);
          console.log("✅ Ранковий прогноз надіслано успішно");
        } catch (error) {
          console.error(
            "❌ Помилка при надсиланні ранкового прогнозу:",
            error.message
          );
        }
      },
      {
        timezone: "Europe/Kiev",
      }
    );
  }

  // Метод для ручного надсилання у канал (оновлений для використання денного прогнозу)
  async sendDailyWeatherToChannel() {
    try {
      if (!CHANNEL_ID) {
        throw new Error("CHANNEL_ID не налаштовано");
      }

      await this.sendDayForecastForCity(CHANNEL_ID, DEFAULT_CITY);
      console.log("✅ Прогноз надіслано у канал");
    } catch (error) {
      console.error("⌫ Помилка при надсиланні у канал:", error.message);
      throw error;
    }
  }

  // Допоміжний метод для створення папки gifs якщо її немає
  ensureGifsDirectory() {
    const gifsDir = path.join(process.cwd(), "src", "gifs");
    if (!fs.existsSync(gifsDir)) {
      fs.mkdirSync(gifsDir, { recursive: true });
      console.log("📁 Створена папка для гіфок: ./gifs/");
      console.log("📋 Потрібні файли гіфок:");
      console.log("   - hot.gif (температура +28°C і вище)");
      console.log("   - sunny.gif (температура +20...+27°C)");
      console.log("   - partly_cloudy.gif (температура +16...+19°C)");
      console.log("   - thunderstorm.gif (грози)");
      console.log("   - fog.gif (туман)");
      console.log("   - snow.gif (сніг при 0...-10°C)");
      console.log("   - blizzard.gif (температура -11°C і нижче)");
      console.log("   - rain.gif (дощ)");
      console.log("   - cloudy.gif (хмарно)");
    }
  }

  // Перевірка чи дозволено доступ до бота
  isAccessAllowed(msg) {
    // Якщо whitelist вимкнено, дозволяємо всім
    if (!WHITELIST_ENABLED) {
      return true;
    }

    const userId = msg.from.id.toString();
    const chatId = msg.chat.id.toString();

    // Перевіряємо чи користувач є адміністратором
    if (WHITELIST_ADMINS.includes(userId)) {
      return true;
    }

    // Для приватних чатів перевіряємо user whitelist
    if (msg.chat.type === "private") {
      return WHITELIST_USERS.includes(userId);
    }

    // Для групових чатів перевіряємо group whitelist
    if (msg.chat.type === "group" || msg.chat.type === "supergroup") {
      return WHITELIST_GROUPS.includes(chatId);
    }

    return false;
  }

  // Перевірка чи є користувач адміністратором
  isAdmin(userId) {
    return WHITELIST_ADMINS.includes(userId.toString());
  }

  // Обробка неавторизованого доступу
  handleUnauthorizedAccess(msg) {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const username = msg.from.username || "Unknown";

    console.log(
      `🚫 Неавторизований доступ від ${username} (ID: ${userId}, Chat: ${chatId})`
    );

    const message = `🚫 *Доступ обмежено*\n\nВибачте, але цей бот працює в режимі обмеженого доступу.\nДля отримання доступу зверніться до адміністратора.`;

    this.bot.sendMessage(chatId, message, { parse_mode: "Markdown" });
  }

  // Додавання до whitelist
  async handleWhitelistAdd(msg, targetId) {
    const chatId = msg.chat.id;

    if (!targetId) {
      this.bot.sendMessage(chatId, "❌ Вкажіть ID користувача або чату");
      return;
    }

    // Визначаємо тип (позитивний - користувач, негативний - група/канал)
    const isUser = !targetId.startsWith("-");

    if (isUser) {
      if (!WHITELIST_USERS.includes(targetId)) {
        WHITELIST_USERS.push(targetId);
        this.bot.sendMessage(
          chatId,
          `✅ Користувач ${targetId} додано до whitelist`
        );
        console.log(
          `✅ Користувач ${targetId} додано до whitelist адміністратором ${msg.from.id}`
        );
      } else {
        this.bot.sendMessage(
          chatId,
          `⚠️ Користувач ${targetId} вже в whitelist`
        );
      }
    } else {
      if (!WHITELIST_GROUPS.includes(targetId)) {
        WHITELIST_GROUPS.push(targetId);
        this.bot.sendMessage(chatId, `✅ Чат ${targetId} додано до whitelist`);
        console.log(
          `✅ Чат ${targetId} додано до whitelist адміністратором ${msg.from.id}`
        );
      } else {
        this.bot.sendMessage(chatId, `⚠️ Чат ${targetId} вже в whitelist`);
      }
    }
  }

  // Видалення з whitelist
  async handleWhitelistRemove(msg, targetId) {
    const chatId = msg.chat.id;

    if (!targetId) {
      this.bot.sendMessage(chatId, "❌ Вкажіть ID користувача або чату");
      return;
    }

    const isUser = !targetId.startsWith("-");

    if (isUser) {
      const index = WHITELIST_USERS.indexOf(targetId);
      if (index > -1) {
        WHITELIST_USERS.splice(index, 1);
        this.bot.sendMessage(
          chatId,
          `✅ Користувач ${targetId} видалено з whitelist`
        );
        console.log(
          `✅ Користувач ${targetId} видалено з whitelist адміністратором ${msg.from.id}`
        );
      } else {
        this.bot.sendMessage(
          chatId,
          `⚠️ Користувач ${targetId} не знайдено в whitelist`
        );
      }
    } else {
      const index = WHITELIST_GROUPS.indexOf(targetId);
      if (index > -1) {
        WHITELIST_GROUPS.splice(index, 1);
        this.bot.sendMessage(chatId, `✅ Чат ${targetId} видалено з whitelist`);
        console.log(
          `✅ Чат ${targetId} видалено з whitelist адміністратором ${msg.from.id}`
        );
      } else {
        this.bot.sendMessage(
          chatId,
          `⚠️ Чат ${targetId} не знайдено в whitelist`
        );
      }
    }
  }

  // Статус whitelist
  async handleWhitelistStatus(msg) {
    const chatId = msg.chat.id;

    let status = `📋 *Статус Whitelist*\n\n`;
    status += `🔧 Режим: ${
      WHITELIST_ENABLED ? "🟢 Увімкнено" : "🔴 Вимкнено"
    }\n\n`;

    if (WHITELIST_ENABLED) {
      status += `👥 *Дозволені користувачі* (${WHITELIST_USERS.length}):\n`;
      if (WHITELIST_USERS.length > 0) {
        WHITELIST_USERS.forEach((id) => {
          status += `   • \`${id}\`\n`;
        });
      } else {
        status += "   _Порожньо_\n";
      }

      status += `\n🏷️ *Дозволені чати* (${WHITELIST_GROUPS.length}):\n`;
      if (WHITELIST_GROUPS.length > 0) {
        WHITELIST_GROUPS.forEach((id) => {
          status += `   • \`${id}\`\n`;
        });
      } else {
        status += "   _Порожньо_\n";
      }

      status += `\n🛡️ *Адміністратори* (${WHITELIST_ADMINS.length}):\n`;
      if (WHITELIST_ADMINS.length > 0) {
        WHITELIST_ADMINS.forEach((id) => {
          status += `   • \`${id}\`\n`;
        });
      } else {
        status += "   _Порожньо_\n";
      }
    }

    this.bot.sendMessage(chatId, status, { parse_mode: "Markdown" });
  }
}

module.exports = TelegramWeatherBot;
