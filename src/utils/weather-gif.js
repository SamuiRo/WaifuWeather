const LOWER_PRIORITY_EVENTS = [
  { conditions: ["Rain", "Drizzle"], gif: "rain.gif" },
  { conditions: ["Mist", "Fog", "Haze"], gif: "fog.gif" },
];

function selectWeatherGifName(weather) {
  const temperature = weather?.temperature || {};
  const hourlyForecasts = Array.isArray(weather?.hourlyForecasts)
    ? weather.hourlyForecasts
    : [];
  const isDailyForecast = hourlyForecasts.length > 0;

  const conditions = new Set(
    (isDailyForecast
      ? hourlyForecasts.map((forecast) => forecast.weather)
      : [weather?.weather?.main]
    ).filter(Boolean)
  );

  const minTemp = isDailyForecast ? temperature.min : temperature.current;
  const referenceTemp = isDailyForecast
    ? temperature.max
    : temperature.current;

  if (conditions.has("Thunderstorm")) {
    return "thunderstorm.gif";
  }

  if (conditions.has("Snow")) {
    return minTemp <= -11 ? "blizzard.gif" : "snow.gif";
  }

  for (const event of LOWER_PRIORITY_EVENTS) {
    if (event.conditions.some((condition) => conditions.has(condition))) {
      return event.gif;
    }
  }

  if (referenceTemp >= 28) {
    return "hot.gif";
  }

  if (referenceTemp >= 20) {
    return "sunny.gif";
  }

  if (referenceTemp >= 16) {
    return "partly_cloudy.gif";
  }

  if (conditions.has("Clouds") || referenceTemp >= 0) {
    return "cloudy.gif";
  }

  return "snow.gif";
}

module.exports = { selectWeatherGifName };
