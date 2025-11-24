// Weather App Configuration
const CONFIG = {
  API_KEY: '29a7fe06e62c2f9cac4afa909dc55ebe', // TODO: Move to environment variable for production
  API_BASE_URL: 'https://api.openweathermap.org/data/2.5',
  FORECAST_DAYS: 5
};

// Utility Functions
const utils = {
  // Convert Kelvin to Fahrenheit
  kelvinToFahrenheit: (kelvin) => Math.round((kelvin - 273.15) * 9/5 + 32),

  // Convert Kelvin to Celsius
  kelvinToCelsius: (kelvin) => Math.round(kelvin - 273.15),

  // Get temperature description
  getTempDescription: (temp) => {
    if (temp <= 32) return 'Freezing';
    if (temp <= 50) return 'Cold';
    if (temp <= 65) return 'Cool';
    if (temp <= 75) return 'Pleasant';
    if (temp <= 85) return 'Warm';
    return 'Hot';
  },

  // Format date
  formatDate: (timestamp) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  },

  // Get day of week
  getDayOfWeek: (timestamp) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  },

  // Capitalize first letter
  capitalize: (str) => str.charAt(0).toUpperCase() + str.slice(1),

  // Get weather icon class
  getWeatherIcon: (description) => {
    const desc = description.toLowerCase();
    if (desc.includes('rain') || desc.includes('drizzle')) return '🌧️';
    if (desc.includes('cloud')) return '☁️';
    if (desc.includes('clear') || desc.includes('sunny')) return '☀️';
    if (desc.includes('snow')) return '❄️';
    if (desc.includes('thunder') || desc.includes('storm')) return '⛈️';
    if (desc.includes('mist') || desc.includes('fog')) return '🌫️';
    return '🌤️';
  },

  // Get background gradient based on weather and temperature
  getWeatherGradient: (temp, description) => {
    const desc = description.toLowerCase();

    if (desc.includes('rain') || desc.includes('drizzle')) {
      return 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    }
    if (desc.includes('cloud') && desc.includes('overcast')) {
      return 'linear-gradient(135deg, #616161 0%, #9bc5c3 100%)';
    }
    if (desc.includes('cloud')) {
      return 'linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)';
    }
    if (desc.includes('clear') || desc.includes('sunny')) {
      if (temp > 80) {
        return 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)';
      }
      return 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)';
    }
    if (desc.includes('snow')) {
      return 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)';
    }
    if (desc.includes('thunder') || desc.includes('storm')) {
      return 'linear-gradient(135deg, #434343 0%, #000000 100%)';
    }

    // Default based on temperature
    if (temp <= 32) return 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    if (temp <= 65) return 'linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)';
    if (temp <= 80) return 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)';
    return 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)';
  }
};

// DOM Elements
const elements = {
  form: document.querySelector('form'),
  cityInput: document.querySelector('input[name="ins"]'),
  stateInput: document.querySelector('input[name="ins2"]'),
  countryInput: document.querySelector('input[name="ins3"]'),
  currentWeather: document.querySelector('#curse'),
  weatherDetails: document.querySelector('#specs'),
  container: document.querySelector('#containers'),
  cityName: document.querySelector('#cityname'),
  temperature: document.querySelector('#temperature'),
  description: document.querySelector('#rating'),
  highTemp: document.querySelector('#high'),
  lowTemp: document.querySelector('#low'),
  condition: document.querySelector('#condition')
};

// State Management
const state = {
  currentCity: null,
  currentUnit: 'F',
  isLoading: false
};

// API Service
const weatherAPI = {
  async getCurrentWeather(city, state, country) {
    const query = state ? `${city},${state},${country}` : `${city},${country}`;
    const url = `${CONFIG.API_BASE_URL}/weather?q=${query}&appid=${CONFIG.API_KEY}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('City not found. Please check your spelling and try again.');
        }
        throw new Error('Unable to fetch weather data. Please try again later.');
      }
      return await response.json();
    } catch (error) {
      throw error;
    }
  },

  async getForecast(city, state, country) {
    const query = state ? `${city},${state},${country}` : `${city},${country}`;
    const url = `${CONFIG.API_BASE_URL}/forecast?q=${query}&appid=${CONFIG.API_KEY}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Unable to fetch forecast data.');
      }
      return await response.json();
    } catch (error) {
      console.error('Forecast fetch error:', error);
      return null;
    }
  },

  async getWeatherByCoords(lat, lon) {
    const url = `${CONFIG.API_BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Unable to fetch weather data for your location.');
      }
      return await response.json();
    } catch (error) {
      throw error;
    }
  }
};

// UI Controller
const UI = {
  showLoading() {
    state.isLoading = true;
    elements.container.classList.add('loading');

    // Create or show loading indicator
    let loader = document.querySelector('.loader');
    if (!loader) {
      loader = document.createElement('div');
      loader.className = 'loader';
      loader.innerHTML = '<div class="spinner"></div><p>Loading weather data...</p>';
      elements.container.appendChild(loader);
    } else {
      loader.style.display = 'block';
    }
  },

  hideLoading() {
    state.isLoading = false;
    elements.container.classList.remove('loading');
    const loader = document.querySelector('.loader');
    if (loader) {
      loader.style.display = 'none';
    }
  },

  showError(message) {
    this.hideLoading();

    // Create or update error message
    let errorDiv = document.querySelector('.error-message');
    if (!errorDiv) {
      errorDiv = document.createElement('div');
      errorDiv.className = 'error-message';
      elements.container.insertBefore(errorDiv, elements.form.nextSibling);
    }

    errorDiv.textContent = message;
    errorDiv.style.display = 'block';

    // Auto-hide after 5 seconds
    setTimeout(() => {
      errorDiv.style.display = 'none';
    }, 5000);
  },

  hideError() {
    const errorDiv = document.querySelector('.error-message');
    if (errorDiv) {
      errorDiv.style.display = 'none';
    }
  },

  updateCurrentWeather(data) {
    const temp = utils.kelvinToFahrenheit(data.main.temp);
    const tempMax = utils.kelvinToFahrenheit(data.main.temp_max);
    const tempMin = utils.kelvinToFahrenheit(data.main.temp_min);
    const feelsLike = utils.kelvinToFahrenheit(data.main.feels_like);
    const description = data.weather[0].description;

    // Update main weather info
    elements.cityName.textContent = data.name;
    elements.temperature.innerHTML = `${temp}°<span class="unit">F</span>`;
    elements.description.textContent = utils.getTempDescription(temp);

    // Update weather details
    elements.highTemp.innerHTML = `High: ${tempMax}°F`;
    elements.lowTemp.innerHTML = `Low: ${tempMin}°F`;
    elements.condition.innerHTML = `${utils.getWeatherIcon(description)} ${utils.capitalize(description)}`;

    // Add additional weather details
    this.updateWeatherDetails(data, feelsLike);

    // Update background
    const gradient = utils.getWeatherGradient(temp, description);
    elements.container.style.background = gradient;

    // Show weather sections with animation
    elements.currentWeather.hidden = false;
    elements.weatherDetails.hidden = false;

    // Add fade-in animation
    elements.currentWeather.style.animation = 'fadeIn 0.5s ease-in';
    elements.weatherDetails.style.animation = 'fadeIn 0.5s ease-in 0.2s both';
  },

  updateWeatherDetails(data, feelsLike) {
    // Check if extra details div exists, if not create it
    let extraDetails = document.querySelector('#extra-details');
    if (!extraDetails) {
      extraDetails = document.createElement('div');
      extraDetails.id = 'extra-details';
      extraDetails.className = 'extra-details';
      elements.weatherDetails.appendChild(extraDetails);
    }

    const humidity = data.main.humidity;
    const windSpeed = Math.round(data.wind.speed * 2.237); // Convert m/s to mph
    const pressure = data.main.pressure;
    const visibility = data.visibility ? (data.visibility / 1000).toFixed(1) : 'N/A';

    extraDetails.innerHTML = `
      <div class="detail-item">
        <span class="detail-label">Feels Like</span>
        <span class="detail-value">${feelsLike}°F</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Humidity</span>
        <span class="detail-value">${humidity}%</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Wind Speed</span>
        <span class="detail-value">${windSpeed} mph</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Pressure</span>
        <span class="detail-value">${pressure} hPa</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Visibility</span>
        <span class="detail-value">${visibility} km</span>
      </div>
    `;
  },

  updateForecast(forecastData) {
    if (!forecastData) return;

    // Get or create forecast container
    let forecastContainer = document.querySelector('#forecast');
    if (!forecastContainer) {
      forecastContainer = document.createElement('div');
      forecastContainer.id = 'forecast';
      forecastContainer.className = 'forecast-container';
      forecastContainer.innerHTML = '<h2>5-Day Forecast</h2><div class="forecast-days"></div>';
      elements.container.appendChild(forecastContainer);
    }

    const forecastDays = forecastContainer.querySelector('.forecast-days');

    // Filter forecast data to get one entry per day (around noon)
    const dailyForecasts = forecastData.list.filter((item, index) => {
      return index % 8 === 0; // Every 8th item is roughly 24 hours later
    }).slice(0, 5);

    forecastDays.innerHTML = dailyForecasts.map(day => {
      const temp = utils.kelvinToFahrenheit(day.main.temp);
      const description = day.weather[0].description;
      const icon = utils.getWeatherIcon(description);
      const date = utils.getDayOfWeek(day.dt);

      return `
        <div class="forecast-day">
          <div class="forecast-date">${date}</div>
          <div class="forecast-icon">${icon}</div>
          <div class="forecast-temp">${temp}°F</div>
          <div class="forecast-desc">${utils.capitalize(description)}</div>
        </div>
      `;
    }).join('');

    forecastContainer.style.display = 'block';
    forecastContainer.style.animation = 'fadeIn 0.5s ease-in 0.4s both';
  }
};

// Event Handlers
const handlers = {
  async handleFormSubmit(e) {
    e.preventDefault();
    UI.hideError();

    const city = elements.cityInput.value.trim();
    const state = elements.stateInput.value.trim();
    const country = elements.countryInput.value.trim() || 'United States';

    if (!city) {
      UI.showError('Please enter a city name.');
      return;
    }

    UI.showLoading();

    try {
      // Fetch current weather
      const weatherData = await weatherAPI.getCurrentWeather(city, state, country);
      UI.updateCurrentWeather(weatherData);

      // Fetch forecast
      const forecastData = await weatherAPI.getForecast(city, state, country);
      UI.updateForecast(forecastData);

      state.currentCity = city;
      UI.hideLoading();

    } catch (error) {
      UI.showError(error.message);
    }
  },

  async handleGeolocation() {
    if (!navigator.geolocation) {
      UI.showError('Geolocation is not supported by your browser.');
      return;
    }

    UI.showLoading();

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const weatherData = await weatherAPI.getWeatherByCoords(latitude, longitude);
          UI.updateCurrentWeather(weatherData);

          // Also fetch forecast using city name from the weather data
          const forecastData = await weatherAPI.getForecast(weatherData.name, '', '');
          UI.updateForecast(forecastData);

          UI.hideLoading();
        } catch (error) {
          UI.showError(error.message);
        }
      },
      (error) => {
        UI.hideLoading();
        UI.showError('Unable to retrieve your location. Please enter a city manually.');
      }
    );
  }
};

// Initialize App
function initApp() {
  // Add geolocation button
  const geoButton = document.createElement('button');
  geoButton.type = 'button';
  geoButton.className = 'geo-button';
  geoButton.innerHTML = '📍 Use My Location';
  geoButton.addEventListener('click', handlers.handleGeolocation);

  elements.form.appendChild(geoButton);

  // Form submit event
  elements.form.addEventListener('submit', handlers.handleFormSubmit);

  // Add input validation
  elements.cityInput.setAttribute('required', 'true');
  elements.cityInput.setAttribute('placeholder', 'Enter city name');
  elements.stateInput.setAttribute('placeholder', 'State (optional)');
  elements.countryInput.setAttribute('placeholder', 'Country (default: US)');

  console.log('Weather App initialized successfully!');
}

// Start the app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
