function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getWeatherDescription(code) {
  const descriptions = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    80: "Rain showers",
    95: "Thunderstorm",
  };
  return descriptions[code] ?? "Cloudy";
}

function formatIndianDateTime(now) {
  const dateParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).formatToParts(now);

  const getPart = (type) => dateParts.find((p) => p.type === type)?.value ?? "";
  const formattedDate = `${getPart("weekday")} ${getPart("month")} ${getPart("day")} ${getPart("year")}`;

  const formattedTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);

  return { formattedDate, formattedTime };
}

async function extractCity(req) {
  if (req.method === "GET") {
    return new URL(req.url).searchParams.get("city") ?? "";
  }
  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    return String(formData.get("city") ?? "");
  }
  const body = await req.text();
  return new URLSearchParams(body).get("city") ?? "";
}

export default async (req) => {
  let city = (await extractCity(req)).trim();
  if (!city) {
    city = "Delhi";
  }

  let temp = 28;
  let humidity = 60;
  let windSpeed = 12.5;
  const visibility = 10;
  let cloudCover = 20;
  let weatherCondition = "Clear sky";
  let displayCity = city;

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&country_code=IN&count=1`;
    const geoResponse = await fetch(geoUrl);
    if (geoResponse.ok) {
      const geoData = await geoResponse.json();
      if (geoData.results && geoData.results.length > 0) {
        const res = geoData.results[0];
        displayCity = res.admin1 ? `${res.name}, ${res.admin1}` : res.name;

        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${res.latitude}&longitude=${res.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,cloud_cover`;
        const weatherResponse = await fetch(weatherUrl);
        if (weatherResponse.ok) {
          const weatherData = await weatherResponse.json();
          if (weatherData.current) {
            temp = Math.round(weatherData.current.temperature_2m);
            humidity = weatherData.current.relative_humidity_2m;
            windSpeed = weatherData.current.wind_speed_10m;
            cloudCover = weatherData.current.cloud_cover;
            weatherCondition = getWeatherDescription(weatherData.current.weather_code);
          }
        }
      }
    }
  } catch (err) {
    console.error("Weather lookup failed:", err);
  }

  const { formattedDate, formattedTime } = formatIndianDateTime(new Date());

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Weather App - Weather Details</title>
<link rel="stylesheet" href="jsp-style.css" />
<link rel="stylesheet"
	href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css">
</head>
<body>

	<div class="container">
		<h1>Weather Details</h1>

		<div class="weather-image-container">
			<img id="weather-icon" src="images/img1.png" alt="Weather Image">
			<div class="temp-city">
				<h2>
					<i class="fas fa-city"></i> ${escapeHtml(displayCity)}
				</h2>
				<h2>
					<i class="fas fa-thermometer-half"></i> ${temp}&deg;C
				</h2>
			</div>
		</div>

		<div class="weather-info">
			<p>
				<i class="fas fa-calendar-alt"></i> Date: ${escapeHtml(formattedDate)}
			</p>
			<p>
				<i class="fas fa-clock"></i> CurrentTime: ${escapeHtml(formattedTime)}
			</p>
			<p>
				<i class="fas fa-cloud-sun"></i> Condition: ${escapeHtml(weatherCondition)}
			</p>
			<p>
				<i class="fas fa-eye"></i> Visibility: ${visibility}km
			</p>
			<p>
				<i class="fas fa-wind"></i> WindSpeed: ${windSpeed}km/hr
			</p>
			<p>
				<i class="fas fa-cloud"></i> CloudCover: ${cloudCover}%
			</p>
		</div>

		<div class="container">
			<h2>Find Other Indian Cities Weather</h2>
			<form id="weatherForm" action="MyServlet" method="post">
				<input type="text" id="city" name="city" list="indian-cities"
					placeholder="E.g., Delhi, Mumbai, Pune, Jaipur">
				<datalist id="indian-cities">
					<option value="New Delhi">
					<option value="Mumbai">
					<option value="Bengaluru">
					<option value="Hyderabad">
					<option value="Chennai">
					<option value="Kolkata">
					<option value="Pune">
					<option value="Ahmedabad">
					<option value="Jaipur">
					<option value="Lucknow">
					<option value="Chandigarh">
					<option value="Indore">
					<option value="Bhopal">
					<option value="Patna">
					<option value="Kochi">
				</datalist>
				<button type="submit">Get Weather</button>
				<p id="errorMsg"
					style="color: red; padding: 6px 6px; display: none;">Please
					enter the name of the place.</p>
			</form>
		</div>
	</div>

	<script src="script.js"></script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
    },
  });
};

export const config = {
  path: "/MyServlet",
  method: ["GET", "POST"],
};
