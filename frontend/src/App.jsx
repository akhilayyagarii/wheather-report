import { useState } from "react";

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [error, setError] = useState("");
  const [manualMode, setManualMode] = useState("auto"); // "auto" | "day" | "night"
  const [loading, setLoading] = useState(false);

  // 🌄 Background based on weather + mode
  const getBackgroundImage = () => {
    if (!weather)
      return "url('https://images.unsplash.com/photo-1506748686214-e9df14d4d9d0?auto=format&fit=crop&w=1600&q=80')";

    const main = weather.weather[0].main.toLowerCase();
    const now = Math.floor(Date.now() / 1000);
    const isDay = now > weather.sys.sunrise && now < weather.sys.sunset;

    if (manualMode === "day")
      return "url('https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=1600&q=80')";
    if (manualMode === "night")
      return "url('https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1600&q=80')";

    if (main.includes("cloud"))
      return isDay
        ? "url('https://images.unsplash.com/photo-1501973801540-537f08ccae7b?auto=format&fit=crop&w=1600&q=80')"
        : "url('https://images.unsplash.com/photo-1477840539360-4a1d59fd86a6?auto=format&fit=crop&w=1600&q=80')";
    if (main.includes("rain"))
      return "url('https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=1600&q=80')";
    if (main.includes("clear"))
      return isDay
        ? "url('https://images.unsplash.com/photo-1506748686214-e9df14d4d9d0?auto=format&fit=crop&w=1600&q=80')"
        : "url('https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1600&q=80')";

    return "url('https://images.unsplash.com/photo-1506748686214-e9df14d4d9d0?auto=format&fit=crop&w=1600&q=80')";
  };

  // 🌦 Fetch weather + forecast
  const getWeather = async () => {
    if (!city) {
      setError("Please enter a city");
      setWeather(null);
      setForecast([]);
      return;
    }

    setLoading(true);
    try {
      const resWeather = await fetch(
        `http://localhost:5000/api/weather?city=${city}`
      );
      if (!resWeather.ok) throw new Error("Weather API failed");
      const dataWeather = await resWeather.json();

      const resForecast = await fetch(
        `http://localhost:5000/api/forecast?city=${city}`
      );
      if (!resForecast.ok) throw new Error("Forecast API failed");
      const dataForecast = await resForecast.json();
      console.log(resForecast,resWeather);
      // Group forecast into daily min/max temps
      const daily = {};
      dataForecast.list.forEach((item) => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString("en-US", { weekday: "short" });
        if (!daily[day]) {
          daily[day] = {
            min: item.main.temp,
            max: item.main.temp,
            icon: item.weather[0].icon,
            description: item.weather[0].description,
          };
        } else {
          daily[day].min = Math.min(daily[day].min, item.main.temp);
          daily[day].max = Math.max(daily[day].max, item.main.temp);
        }
      });

      setWeather(dataWeather);
      setForecast(Object.entries(daily).slice(0, 5)); // take first 5 days
      setError("");
    } catch (err) {
      console.error("❌ Fetch error:", err.message);
      setError(err.message || "Failed to fetch weather");
      setWeather(null);
      setForecast([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen bg-cover bg-center transition-all duration-700"
      style={{ backgroundImage: getBackgroundImage() }}
    >
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm"></div>

      <div className="relative z-10 flex flex-col items-center">
        <h1 className="text-4xl font-bold text-white mb-6 drop-shadow-lg">
          🌤 Weather App
        </h1>

        {/* 🌗 Mode Toggle */}
        <div className="flex space-x-2 mb-4">
          {["auto", "day", "night"].map((mode) => (
            <button
              key={mode}
              onClick={() => setManualMode(mode)}
              className={`px-4 py-2 rounded-lg shadow ${
                manualMode === mode
                  ? "bg-yellow-400 text-black"
                  : "bg-white/20 text-white"
              }`}
            >
              {mode === "auto" ? "Auto" : mode === "day" ? "Day ☀" : "Night 🌙"}
            </button>
          ))}
        </div>

        {/* Search Box */}
        <div className="flex space-x-2">
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && getWeather()}
            placeholder="Enter city"
            className="p-3 w-64 border rounded-xl shadow focus:outline-none focus:ring-2 focus:ring-yellow-300"
          />
          <button
            onClick={getWeather}
            className="px-5 py-3 bg-yellow-400 text-black font-semibold rounded-xl shadow hover:bg-yellow-500 transition"
          >
            {loading ? "Loading..." : "Get Weather"}
          </button>
        </div>

        {error && <p className="text-red-200 mt-4">{error}</p>}

        {/* Current Weather */}
        {weather && !loading && (
          <div className="mt-8 p-6 bg-white/20 backdrop-blur-lg rounded-2xl shadow-xl text-white text-center w-80">
            <h2 className="text-2xl font-bold mb-2">
              {weather.name}, {weather.sys.country}
            </h2>
            <img
              src={`https://openweathermap.org/img/wn/${weather.weather[0].icon}@2x.png`}
              alt={weather.weather[0].description}
              className="mx-auto"
            />
            <p className="text-5xl font-extrabold mb-2">
              {Math.round(weather.main.temp)}°C
            </p>
            <p className="capitalize">{weather.weather[0].description}</p>
            <div className="flex justify-between mt-4 text-sm">
              <p>💧 {weather.main.humidity}% Humidity</p>
              <p>🌬 {weather.wind.speed} m/s Wind</p>
            </div>
          </div>
        )}

        {/* 5-Day Forecast */}
        {forecast.length > 0 && !loading && (
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-5 gap-4">
            {forecast.map(([day, info], i) => (
              <div
                key={i}
                className="bg-white/20 backdrop-blur-lg rounded-xl p-4 text-white text-center shadow"
              >
                <p className="font-semibold">{day}</p>
                <img
                  src={`https://openweathermap.org/img/wn/${info.icon}.png`}
                  alt={info.description}
                  className="mx-auto"
                />
                <p className="text-lg font-bold">
                  {Math.round(info.min)}° / {Math.round(info.max)}°
                </p>
                <p className="text-sm capitalize">{info.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
