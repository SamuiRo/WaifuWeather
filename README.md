# 🌤️ WaifuWeather

A feature-rich Telegram weather bot that provides current weather conditions and 5-day forecasts with animated GIFs and automated daily weather updates.

## ✨ Features

- 🌡️ **Current Weather**: Get real-time weather data for any city worldwide
- 📅 **5-Day Forecast**: Detailed weather predictions with precipitation chances
- 🎬 **Animated GIFs**: Weather-appropriate animations based on conditions and temperature
- ⏰ **Scheduled Updates**: Automatic daily weather reports at 7:00 AM
- 🔒 **Access Control**: Whitelist system for users and groups
- 🌍 **Multi-language**: Supports Ukrainian interface with international city support
- 🎯 **Channel Integration**: Automated posting to Telegram channels

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Telegram Bot Token (from [@BotFather](https://t.me/botfather))
- OpenWeather API Key (from [OpenWeatherMap](https://openweathermap.org/api))

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/WaifuWeather.git
   cd WaifuWeather
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment file**
   ```bash
   cp .env.example .env
   ```

4. **Configure your environment variables** (see [Configuration](#-configuration))

5. **Add weather GIFs** (see [GIF Setup](#-gif-setup))

6. **Start the bot**
   ```bash
   npm start
   ```

## ⚙️ Configuration

Create a `.env` file in the root directory with the following variables:

```env
# Required
TELEGRAM_BOT_TOKEN=your_bot_token_here
OPENWEATHER_API_KEY=your_openweather_api_key_here

# Optional
CHANNEL_ID=@your_channel_username_or_id
DEFAULT_CITY=Kyiv
CRON_SCHEDULE=0 7 * * *

# Access Control (optional)
WHITELIST_ENABLED=false
WHITELIST_USERS=123456789,987654321
WHITELIST_GROUPS=-1001234567890,-1009876543210
WHITELIST_ADMINS=123456789
```

### Configuration Options

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `TELEGRAM_BOT_TOKEN` | Bot token from @BotFather | - | ✅ |
| `OPENWEATHER_API_KEY` | API key from OpenWeatherMap | - | ✅ |
| `CHANNEL_ID` | Channel/chat ID for daily updates | - | ❌ |
| `DEFAULT_CITY` | Default city for scheduled updates | Kyiv | ❌ |
| `CRON_SCHEDULE` | Cron expression for daily updates | `0 7 * * *` | ❌ |
| `WHITELIST_ENABLED` | Enable access control | `false` | ❌ |
| `WHITELIST_USERS` | Comma-separated user IDs | - | ❌ |
| `WHITELIST_GROUPS` | Comma-separated group/channel IDs | - | ❌ |
| `WHITELIST_ADMINS` | Comma-separated admin user IDs | - | ❌ |

## 🎬 GIF Setup

The bot uses animated GIFs to enhance the weather experience. Create a `src/gifs/` directory and add the following GIF files:

```
src/gifs/
├── hot.gif          # Temperature ≥28°C
├── sunny.gif        # Temperature 20-27°C, clear sky
├── partly_cloudy.gif # Temperature 16-19°C
├── cloudy.gif       # Cloudy conditions
├── rain.gif         # Rain/drizzle
├── thunderstorm.gif # Thunderstorms
├── snow.gif         # Snow (0 to -10°C)
├── blizzard.gif     # Very cold (≤-11°C)
└── fog.gif          # Fog/mist/haze
```

**Note**: The bot will work without GIFs, but animations greatly enhance the user experience!

## 🤖 Bot Commands

### User Commands

- `/start` or `/help` - Show help message and available commands
- `/weather [city]` - Get current weather for specified city
- `/forecast [city]` - Get 5-day weather forecast

**Examples:**
```
/weather London
/weather Kyiv
/forecast New York
/forecast Tokyo
```

### Admin Commands (Whitelist Management)

- `/whitelist_add [user_id/chat_id]` - Add user or chat to whitelist
- `/whitelist_remove [user_id/chat_id]` - Remove from whitelist  
- `/whitelist_status` - Show current whitelist status

**Examples:**
```
/whitelist_add 123456789        # Add user
/whitelist_add -1001234567890   # Add group/channel
/whitelist_remove 123456789     # Remove user
/whitelist_status               # Show status
```

## 📁 Project Structure

```
WaifuWeather/
├── docs/
│   └── ARCHITECTURE.md    # Architecture and data-flow documentation
├── src/
│   ├── config/
│   │   └── app.config.js  # Application configuration
│   ├── service/
│   │   ├── telegram.js    # Telegram bot service
│   │   └── weather.js     # Weather API service
│   ├── utils/
│   │   └── weather-gif.js # Weather-to-GIF selection policy
│   └── gifs/              # Weather animation files
├── test/
│   └── weather-gif.test.js # GIF-selection tests
├── index.js               # Application entry point
├── package.json           # Dependencies and scripts
└── .env                   # Environment variables
```

## 🔧 API Integration

### OpenWeatherMap API

The bot uses the following OpenWeatherMap API endpoints:
- **Geocoding API**: Convert city names to coordinates
- **Current Weather API**: Get real-time weather data
- **5-day Forecast API**: Get weather predictions

### Telegram Bot API

Features utilized:
- Polling for incoming messages
- Message parsing and command handling
- Animation/GIF sending
- Scheduled message posting
- Error handling and logging

## ⏰ Scheduled Updates

The bot automatically sends daily weather updates using cron scheduling:

- **Default**: Every day at 7:00 AM (Europe/Kiev timezone)
- **Customizable**: Use `CRON_SCHEDULE` environment variable
- **Target**: Configured channel or chat via `CHANNEL_ID`

### Cron Schedule Examples

```env
CRON_SCHEDULE=0 7 * * *     # Daily at 7:00 AM
CRON_SCHEDULE=0 8,20 * * *  # Daily at 8:00 AM and 8:00 PM  
CRON_SCHEDULE=0 7 * * 1-5   # Weekdays only at 7:00 AM
```

## 🔒 Access Control

The whitelist system provides flexible access management:

### Access Levels

1. **Open Access**: `WHITELIST_ENABLED=false` - Anyone can use the bot
2. **Restricted Access**: `WHITELIST_ENABLED=true` - Only whitelisted users/groups
3. **Admin Access**: Admins can manage whitelist regardless of restrictions

### ID Types

- **User IDs**: Positive numbers (e.g., `123456789`)
- **Group/Channel IDs**: Negative numbers (e.g., `-1001234567890`)
- **Usernames**: For channels, use `@channelname` format in `CHANNEL_ID`

## 🚀 Deployment

### Local Development

```bash
npm install
npm start
```

### Production Deployment

#### Using PM2
```bash
npm install -g pm2
pm2 start index.js --name "waifuweather"
pm2 save
pm2 startup
```

#### Using Docker
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
CMD ["node", "index.js"]
```

#### Environment Variables for Production

Ensure all required environment variables are properly set in your production environment.

## 🛠️ Development

### Adding New Features

The modular architecture makes it easy to extend functionality:

1. **Weather Service** (`src/service/weather.js`): Add new weather data sources
2. **Telegram Service** (`src/service/telegram.js`): Add new bot commands
3. **Configuration** (`src/config/app.config.js`): Add new configuration options

### Testing

```bash
# Run automated checks
npm test

# Test Telegram bot (requires valid token)
npm start
```

## 🐛 Troubleshooting

### Common Issues

**Bot doesn't respond**
- Verify `TELEGRAM_BOT_TOKEN` is correct
- Check bot permissions in target chats
- Ensure bot is added to groups/channels

**Weather data not loading**
- Verify `OPENWEATHER_API_KEY` is valid and active
- Check API quota limits
- Ensure internet connectivity

**GIFs not showing**
- Verify GIF files exist in `src/gifs/` directory
- Check file names match exactly (case-sensitive)
- Ensure GIF files are valid and not corrupted

**Scheduled messages not working**
- Verify `CHANNEL_ID` is correct
- Check bot permissions in target channel
- Ensure cron schedule format is valid

### Debug Mode

Enable detailed logging:
```bash
DEBUG=* node index.js
```

## 📝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style

- Use meaningful variable names
- Add comments for complex logic
- Follow existing code formatting
- Test your changes thoroughly

## 📄 License

This project is licensed under the GNU General Public License v3.0 - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [OpenWeatherMap](https://openweathermap.org/) for weather data API
- [Telegram Bot API](https://core.telegram.org/bots/api) for bot functionality
- [node-telegram-bot-api](https://github.com/yagop/node-telegram-bot-api) for Telegram integration
- [node-cron](https://github.com/node-cron/node-cron) for scheduling functionality

## 📞 Support

- Create an [Issue](https://github.com/yourusername/WaifuWeather/issues) for bug reports or feature requests
- Check existing issues before creating new ones
- Provide detailed information including error messages and steps to reproduce

## 🔮 Roadmap

- [ ] Weather alerts and notifications
- [ ] Custom location favorites
- [ ] Weather maps integration
- [ ] Multi-language support
- [ ] Weather statistics and history
- [ ] Integration with more weather providers
- [ ] Web dashboard for administration

---

**Made with ❤️ for weather enthusiasts and Telegram users**
