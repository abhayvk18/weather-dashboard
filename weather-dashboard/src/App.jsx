import { useEffect, useState } from "react";
import {
  Search, MapPin, Sun, Cloud, CloudRain, CloudSun,
  Wind, Droplets, Gauge, Sparkles, Send, RefreshCw
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from "recharts";
import "./App.css";

function getIcon(code) {
  if (code === 0) return Sun;
  if (code <= 2) return CloudSun;
  if (code === 3) return Cloud;
  if (code >= 51 && code <= 82) return CloudRain;
  if (code >= 95) return CloudRain;
  return Cloud;
}

function condition(code) {
  if (code === 0) return "Clear sky";
  if (code <= 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code >= 51 && code <= 82) return "Rainy";
  if (code >= 95) return "Thunderstorm";
  return "Cloudy";
}

export default function App() {
  const [city, setCity] = useState("Bhopal");
  const [search, setSearch] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  async function getWeather(name) {
    setLoading(true);
    setError("");
    setAnswer("");

    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1`
      );
      const geo = await geoRes.json();
      const place = geo.results?.[0];

      if (!place) throw new Error("City not found. Try again.");

      const params = new URLSearchParams({
        latitude: place.latitude,
        longitude: place.longitude,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,pressure_msl",
        hourly: "temperature_2m,precipitation_probability",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        timezone: "auto",
        forecast_days: "7"
      });

      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?${params}`
      );
      if (!res.ok) throw new Error("Weather service error.");
      const weather = await res.json();

      setData({ ...weather, place });
      setCity(place.name);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    getWeather("Bhopal");
  }, []);

  async function askAI(e) {
    e.preventDefault();
    if (!question.trim() || !data) return;

    setAiLoading(true);
    setAnswer("");

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          weather: {
            city,
            current: data.current,
            forecast: data.daily
          }
        })
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "AI request failed");
      setAnswer(result.answer);
    } catch (e) {
      setAnswer(e.message + " AI is available after Vercel deployment.");
    } finally {
      setAiLoading(false);
    }
  }

  const current = data?.current;
  const daily = data?.daily;
  const Icon = current ? getIcon(current.weather_code) : CloudSun;

  const chart = data?.hourly.time.slice(0, 24).filter((_, i) => i % 3 === 0)
    .map((time) => {
      const index = data.hourly.time.indexOf(time);
      return {
        time: time.slice(11, 16),
        temperature: data.hourly.temperature_2m[index]
      };
    });

  return (
    <main className="dashboard">
      <header className="topbar">
        <div className="brand"><span>☀</span><div>Atmosphere<small>WEATHER INTELLIGENCE</small></div></div>
        <form className="search" onSubmit={e => {
          e.preventDefault();
          if (search.trim()) getWeather(search.trim());
        }}>
          <Search size={18}/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search city..."/>
          <button>Search</button>
        </form>
      </header>

      <section className="intro">
        <div><p className="eyebrow">LIVE WEATHER DASHBOARD</p><h1>Weather overview</h1><p className="muted">Your world, at a glance.</p></div>
        <button className="refresh" onClick={() => getWeather(city)}><RefreshCw size={17}/></button>
      </section>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading weather...</p>}

      {current && daily && <>
        <section className="main-grid">
          <div className="hero">
            <div className="location"><MapPin size={16}/> {data.place.name}, {data.place.country}</div>
            <div className="weather-main">
              <div><div className="temperature">{Math.round(current.temperature_2m)}°</div><p>{condition(current.weather_code)}</p><small>Feels like {Math.round(current.apparent_temperature)}°C</small></div>
              <Icon className="hero-icon" size={100}/>
            </div>
            <div className="hero-stats">
              <div><Droplets/><small>Humidity</small><b>{current.relative_humidity_2m}%</b></div>
              <div><Wind/><small>Wind</small><b>{current.wind_speed_10m} km/h</b></div>
              <div><Gauge/><small>Pressure</small><b>{Math.round(current.pressure_msl)} hPa</b></div>
            </div>
          </div>

          <div className="side-card">
            <p className="eyebrow">TODAY'S SUMMARY</p>
            <h2>{condition(current.weather_code)}</h2>
            <p className="muted">Current conditions in {city}.</p>
            <div className="summary-row"><span>Feels like</span><b>{Math.round(current.apparent_temperature)}°C</b></div>
            <div className="summary-row"><span>Rain chance today</span><b>{daily.precipitation_probability_max[0] ?? 0}%</b></div>
            <div className="summary-row"><span>UV index max</span><b>{daily.uv_index_max?.[0] ?? "—"}</b></div>
          </div>
        </section>

        <section className="panel">
          <div className="section-head"><div><h2>Temperature forecast</h2><p className="muted">Next 24 hours</p></div><span className="tag">HOURLY</span></div>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart}>
                <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#65a9ff" stopOpacity={0.4}/><stop offset="100%" stopColor="#65a9ff" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid stroke="#26334a" strokeDasharray="4 4" vertical={false}/>
                <XAxis dataKey="time" stroke="#8492a8"/>
                <YAxis stroke="#8492a8" unit="°"/>
                <Tooltip contentStyle={{background:"#111b2d",border:"1px solid #34445e",borderRadius:12}}/>
                <Area type="monotone" dataKey="temperature" stroke="#65a9ff" strokeWidth={3} fill="url(#fill)" name="Temperature °C"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <div className="section-head"><div><h2>7-day forecast</h2><p className="muted">Plan your week</p></div><span className="tag">WEEKLY</span></div>
          <div className="forecast">
            {daily.time.map((day, i) => {
              const DayIcon = getIcon(daily.weather_code[i]);
              return <div className="day" key={day}>
                <small>{i === 0 ? "Today" : new Date(day + "T12:00:00").toLocaleDateString("en-US",{weekday:"short"})}</small>
                <DayIcon size={27}/>
                <b>{Math.round(daily.temperature_2m_max[i])}°</b>
                <small>{Math.round(daily.temperature_2m_min[i])}°</small>
                <span>{daily.precipitation_probability_max[i] ?? 0}% rain</span>
              </div>;
            })}
          </div>
        </section>

        <section className="panel ai-panel">
          <div className="ai-title"><Sparkles/><div><h2>AI Weather Assistant</h2><p className="muted">Ask questions about your local weather</p></div></div>
          <form className="ask-form" onSubmit={askAI}>
            <input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Should I carry an umbrella today?"/>
            <button disabled={aiLoading || !question.trim()}>{aiLoading ? "Thinking..." : <><Send size={17}/> Ask AI</>}</button>
          </form>
          {answer && <div className="answer">{answer}</div>}
        </section>
      </>}

      <footer>ATMOSPHERE · WEATHER DATA BY OPEN-METEO</footer>
    </main>
  );
}
