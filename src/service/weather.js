const axios = require("axios");

const { OPENWEATHER_API_KEY } = require("../config/app.config");

// const API_KEY = process.env.OPENWEATHER_API_KEY;

// Клас для роботи з OpenWeather API
class WeatherService {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseUrl = "https://api.openweathermap.org";
  }

  // Отримання координат за назвою міста
  async getCoordinates(cityName, limit = 1) {
    try {
      const response = await axios.get(`${this.baseUrl}/geo/1.0/direct`, {
        params: {
          q: cityName,
          limit,
          appid: this.apiKey,
        },
        timeout: 10000,
      });

      if (response.data.length === 0) {
        throw new Error("Місто не знайдено");
      }

      return response.data.map((city) => ({
        name: city.name,
        country: city.country,
        state: city.state || null,
        lat: city.lat,
        lon: city.lon,
      }));
    } catch (error) {
      if (error.response) {
        // console.log(error)
        throw new Error(`Помилка API геокодингу: ${error.response.status}`);
      }
      throw new Error(`Помилка отримання координат: ${error.message}`);
    }
  }

  // Отримання поточної погоди за координатами
  async getCurrentWeather(lat, lon, units = "metric", lang = "ua") {
    try {
      const response = await axios.get(`${this.baseUrl}/data/2.5/weather`, {
        params: {
          lat,
          lon,
          appid: this.apiKey,
          units,
          lang,
        },
        timeout: 10000,
      });

      const data = response.data;

      return {
        location: {
          city: data.name,
          country: data.sys.country,
          coordinates: {
            lat: data.coord.lat,
            lon: data.coord.lon,
          },
        },
        weather: {
          main: data.weather[0].main,
          description: data.weather[0].description,
          icon: data.weather[0].icon,
        },
        temperature: {
          current: Math.round(data.main.temp),
          feels_like: Math.round(data.main.feels_like),
          min: Math.round(data.main.temp_min),
          max: Math.round(data.main.temp_max),
        },
        humidity: data.main.humidity,
        pressure: data.main.pressure,
        wind: {
          speed: data.wind?.speed || 0,
          direction: data.wind?.deg || 0,
        },
        visibility: data.visibility ? Math.round(data.visibility / 1000) : null,
        clouds: data.clouds.all,
        sunrise: new Date(data.sys.sunrise * 1000).toISOString(),
        sunset: new Date(data.sys.sunset * 1000).toISOString(),
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (error.response) {
        throw new Error(`Помилка API погоди: ${error.response.status}`);
      }
      throw new Error(`Помилка отримання погоди: ${error.message}`);
    }
  }

  // Новий метод для отримання погоди на весь день
  async getDayForecast(lat, lon, units = "metric", lang = "ua") {
    try {
      const response = await axios.get(`${this.baseUrl}/data/2.5/forecast`, {
        params: {
          lat,
          lon,
          appid: this.apiKey,
          units,
          lang,
        },
        timeout: 10000,
      });

      const data = response.data;
      
      // Отримуємо поточну дату в UTC
      const today = new Date();
      const todayDateString = today.toISOString().split('T')[0]; // YYYY-MM-DD
      
      // Фільтруємо записи тільки для поточного дня
      const todayForecasts = data.list.filter(item => {
        const itemDate = new Date(item.dt * 1000);
        const itemDateString = itemDate.toISOString().split('T')[0];
        return itemDateString === todayDateString;
      });

      // Якщо немає прогнозів на сьогодні, беремо найближчі
      const forecastsToUse = todayForecasts.length > 0 ? todayForecasts : data.list.slice(0, 8);
      
      // Знаходимо мін/макс температуру за день
      const temperatures = forecastsToUse.map(item => item.main.temp);
      const minTemp = Math.round(Math.min(...temperatures));
      const maxTemp = Math.round(Math.max(...temperatures));
      
      // Беремо останній прогноз дня для визначення основних показників
      const lastForecast = forecastsToUse[forecastsToUse.length - 1];
      
      // Рахуємо середню вологість та тиск
      const avgHumidity = Math.round(
        forecastsToUse.reduce((sum, item) => sum + item.main.humidity, 0) / forecastsToUse.length
      );
      const avgPressure = Math.round(
        forecastsToUse.reduce((sum, item) => sum + item.main.pressure, 0) / forecastsToUse.length
      );
      
      // Максимальна ймовірність опадів за день
      const maxPop = Math.max(...forecastsToUse.map(item => item.pop || 0));

      return {
        location: {
          city: data.city.name,
          country: data.city.country,
          coordinates: {
            lat: data.city.coord.lat,
            lon: data.city.coord.lon,
          },
        },
        weather: {
          main: lastForecast.weather[0].main,
          description: lastForecast.weather[0].description,
          icon: lastForecast.weather[0].icon,
        },
        temperature: {
          current: Math.round(lastForecast.main.temp),
          feels_like: Math.round(lastForecast.main.feels_like),
          min: minTemp,
          max: maxTemp,
        },
        humidity: avgHumidity,
        pressure: avgPressure,
        wind: {
          speed: lastForecast.wind?.speed || 0,
          direction: lastForecast.wind?.deg || 0,
        },
        clouds: lastForecast.clouds.all,
        pop: Math.round(maxPop * 100), // ймовірність опадів у відсотках
        hourlyForecasts: forecastsToUse.map(item => ({
          time: new Date(item.dt * 1000).toLocaleTimeString('uk-UA', { 
            hour: '2-digit', 
            minute: '2-digit' 
          }),
          temperature: Math.round(item.main.temp),
          weather: item.weather[0].main,
          description: item.weather[0].description,
          pop: Math.round((item.pop || 0) * 100),
        })),
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (error.response) {
        throw new Error(`Помилка API прогнозу дня: ${error.response.status}`);
      }
      throw new Error(`Помилка отримання прогнозу дня: ${error.message}`);
    }
  }

  // Отримання прогнозу на 5 днів
  async getForecast(lat, lon, units = "metric", lang = "ua") {
    try {
      const response = await axios.get(`${this.baseUrl}/data/2.5/forecast`, {
        params: {
          lat,
          lon,
          appid: this.apiKey,
          units,
          lang,
        },
        timeout: 10000,
      });

      const data = response.data;

      console.log("Forecast data:", data);

      return {
        location: {
          city: data.city.name,
          country: data.city.country,
          coordinates: {
            lat: data.city.coord.lat,
            lon: data.city.coord.lon,
          },
        },
        forecast: data.list.map((item) => ({
          datetime: new Date(item.dt * 1000).toISOString(),
          weather: {
            main: item.weather[0].main,
            description: item.weather[0].description,
            icon: item.weather[0].icon,
          },
          temperature: {
            current: Math.round(item.main.temp),
            feels_like: Math.round(item.main.feels_like),
            min: Math.round(item.main.temp_min),
            max: Math.round(item.main.temp_max),
          },
          humidity: item.main.humidity,
          pressure: item.main.pressure,
          wind: {
            speed: item.wind?.speed || 0,
            direction: item.wind?.deg || 0,
          },
          clouds: item.clouds.all,
          pop: Math.round(item.pop * 100), // ймовірність опадів у відсотках
        })),
      };
    } catch (error) {
      if (error.response) {
        throw new Error(`Помилка API прогнозу: ${error.response.status}`);
      }
      throw new Error(`Помилка отримання прогнозу: ${error.message}`);
    }
  }
}

module.exports = new WeatherService(OPENWEATHER_API_KEY);