// ============================================
// ELEMENT REFERENCES
// ============================================
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const errorMsg = document.getElementById("errorMsg");

const initialState = document.getElementById("initialState");
const loadingState = document.getElementById("loadingState");
const resultState = document.getElementById("resultState");

const cityNameEl = document.getElementById("cityName");
const cityMetaEl = document.getElementById("cityMeta");
const humidityValueEl = document.getElementById("humidityValue");
const windValueEl = document.getElementById("windValue");
const updatedTimeEl = document.getElementById("updatedTime");

// ============================================
// API ENDPOINTS
// ============================================
const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

// ============================================
// HELPER: Show only one state card at a time
// ============================================
function showState(state) {
  // state can be "initial", "loading", or "result"
  initialState.classList.add("hidden");
  loadingState.classList.add("hidden");
  resultState.classList.add("hidden");

  if (state === "initial") initialState.classList.remove("hidden");
  if (state === "loading") loadingState.classList.remove("hidden");
  if (state === "result") {
    resultState.classList.remove("hidden");
    // Re-trigger the fade-in animation each time a new result is shown
    resultState.classList.remove("fade-in");
    void resultState.offsetWidth; // force reflow so animation restarts
    resultState.classList.add("fade-in");
  }
}

// ============================================
// HELPER: Show / clear error messages
// ============================================
function showError(message) {
  errorMsg.textContent = message;
}

function clearError() {
  errorMsg.textContent = "";
}

// ============================================
// HELPER: Toggle button loading state
// ============================================
function setSearching(isSearching) {
  searchBtn.disabled = isSearching;
  searchBtn.textContent = isSearching ? "Searching..." : "Search";
}

// ============================================
// MAIN SEARCH FUNCTION
// ============================================
async function searchCity() {
  const city = cityInput.value.trim();

  // Validate empty input
  if (!city) {
    showError("Please enter a city name.");
    return;
  }

  clearError();
  setSearching(true);
  showState("loading");

  try {
    // STEP 1: Convert city name to latitude/longitude using Geocoding API
    const encodedCity = encodeURIComponent(city);
    const geoResponse = await fetch(
      `${GEOCODING_URL}?name=${encodedCity}&count=1&language=en&format=json`
    );

    if (!geoResponse.ok) {
      throw new Error("network");
    }

    const geoData = await geoResponse.json();

    // If no results found, the city does not exist
    if (!geoData.results || geoData.results.length === 0) {
      showError("City not found. Please check the spelling.");
      showState("initial");
      setSearching(false);
      return;
    }

    // Use the first relevant result
    const place = geoData.results[0];
    const { latitude, longitude, name, country, admin1 } = place;

    // STEP 2: Fetch current weather using latitude/longitude
    const weatherResponse = await fetch(
      `${WEATHER_URL}?latitude=${latitude}&longitude=${longitude}` +
      `&current=relative_humidity_2m,wind_speed_10m&wind_speed_unit=kmh`
    );

    if (!weatherResponse.ok) {
      throw new Error("network");
    }

    const weatherData = await weatherResponse.json();

    // Guard against missing "current" data
    if (!weatherData.current) {
      throw new Error("network");
    }

    const humidity = weatherData.current.relative_humidity_2m;
    const windSpeed = weatherData.current.wind_speed_10m;

    // STEP 3: Populate the result card
    cityNameEl.textContent = `📍 ${name}`;
    cityMetaEl.textContent = admin1
      ? `${country} • ${admin1}`
      : `${country}`;

    humidityValueEl.textContent = `${Math.round(humidity)}%`;
    windValueEl.textContent = `${windSpeed.toFixed(1)} km/h`;

    // Set the "last updated" timestamp using the current local time
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    updatedTimeEl.textContent = `Last updated: ${hours}:${minutes}`;

    showState("result");
  } catch (err) {
    // Any network failure or unexpected error lands here
    showError("Unable to get weather data. Please check your internet connection.");
    showState("initial");
  } finally {
    setSearching(false);
  }
}

// ============================================
// EVENT LISTENERS
// ============================================

// Click the Search button
searchBtn.addEventListener("click", searchCity);

// Press ENTER inside the input field
cityInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    searchCity();
  }
});

// Clear error message as soon as the user starts typing again
cityInput.addEventListener("input", clearError);
