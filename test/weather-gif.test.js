const assert = require("assert");
const { selectWeatherGifName } = require("../src/utils/weather-gif");

function dailyForecast({ min, max, conditions }) {
  return {
    weather: { main: conditions[conditions.length - 1] },
    temperature: { min, max, current: max },
    hourlyForecasts: conditions.map((weather) => ({ weather })),
  };
}

assert.strictEqual(
  selectWeatherGifName(dailyForecast({ min: 12, max: 28, conditions: ["Clear"] })),
  "hot.gif"
);
assert.strictEqual(
  selectWeatherGifName(dailyForecast({ min: 12, max: 20, conditions: ["Clear"] })),
  "sunny.gif"
);
assert.strictEqual(
  selectWeatherGifName(dailyForecast({ min: 10, max: 16, conditions: ["Clear"] })),
  "partly_cloudy.gif"
);
assert.strictEqual(
  selectWeatherGifName(dailyForecast({ min: 8, max: 15, conditions: ["Clouds"] })),
  "cloudy.gif"
);
assert.strictEqual(
  selectWeatherGifName(dailyForecast({ min: 20, max: 31, conditions: ["Clear", "Rain"] })),
  "rain.gif"
);
assert.strictEqual(
  selectWeatherGifName(dailyForecast({ min: 5, max: 18, conditions: ["Rain", "Thunderstorm"] })),
  "thunderstorm.gif"
);
assert.strictEqual(
  selectWeatherGifName(dailyForecast({ min: -5, max: 2, conditions: ["Rain", "Snow"] })),
  "snow.gif"
);
assert.strictEqual(
  selectWeatherGifName(dailyForecast({ min: 22, max: 30, conditions: ["Clear", "Fog"] })),
  "fog.gif"
);
assert.strictEqual(
  selectWeatherGifName(dailyForecast({ min: -10, max: -2, conditions: ["Snow"] })),
  "snow.gif"
);
assert.strictEqual(
  selectWeatherGifName(dailyForecast({ min: -11, max: -3, conditions: ["Snow"] })),
  "blizzard.gif"
);
assert.strictEqual(
  selectWeatherGifName({
    weather: { main: "Clear" },
    temperature: { current: 18, min: 10, max: 35 },
  }),
  "partly_cloudy.gif"
);

console.log("Weather GIF selection tests passed.");
