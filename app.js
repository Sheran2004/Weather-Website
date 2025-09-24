class WeatherApp {
    constructor() {
        this.currentLocation = null;
        this.favorites = [];
        this.temperatureUnit = 'celsius';
        this.weatherCodes = {
            0: { condition: "Clear sky", icon: "☀️", background: "sunny" },
            1: { condition: "Mainly clear", icon: "🌤️", background: "sunny" },
            2: { condition: "Partly cloudy", icon: "⛅", background: "cloudy" },
            3: { condition: "Overcast", icon: "☁️", background: "cloudy" },
            45: { condition: "Fog", icon: "🌫️", background: "cloudy" },
            48: { condition: "Depositing rime fog", icon: "🌫️", background: "cloudy" },
            51: { condition: "Light drizzle", icon: "🌦️", background: "rainy" },
            53: { condition: "Moderate drizzle", icon: "🌦️", background: "rainy" },
            55: { condition: "Dense drizzle", icon: "🌧️", background: "rainy" },
            61: { condition: "Slight rain", icon: "🌧️", background: "rainy" },
            63: { condition: "Moderate rain", icon: "🌧️", background: "rainy" },
            65: { condition: "Heavy rain", icon: "⛈️", background: "rainy" },
            71: { condition: "Slight snow", icon: "🌨️", background: "snowy" },
            73: { condition: "Moderate snow", icon: "❄️", background: "snowy" },
            75: { condition: "Heavy snow", icon: "❄️", background: "snowy" },
            80: { condition: "Slight rain showers", icon: "🌦️", background: "rainy" },
            81: { condition: "Moderate rain showers", icon: "🌧️", background: "rainy" },
            82: { condition: "Violent rain showers", icon: "⛈️", background: "rainy" },
            95: { condition: "Thunderstorm", icon: "⛈️", background: "thunderstorm" }
        };
        
        this.defaultLocations = [
            { name: "New York", latitude: 40.7128, longitude: -74.0060, country: "United States" },
            { name: "London", latitude: 51.5074, longitude: -0.1278, country: "United Kingdom" },
            { name: "Tokyo", latitude: 35.6762, longitude: 139.6503, country: "Japan" },
            { name: "Mumbai", latitude: 19.0760, longitude: 72.8777, country: "India" },
            { name: "Delhi", latitude: 28.6139, longitude: 77.2090, country: "India" },
            { name: "Paris", latitude: 48.8566, longitude: 2.3522, country: "France" },
            { name: "Sydney", latitude: -33.8688, longitude: 151.2093, country: "Australia" }
        ];
        
        this.searchTimeout = null;
        this.init();
    }

    init() {
        console.log('WeatherApp initializing...');
        
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                this.setup();
            });
        } else {
            this.setup();
        }
    }

    setup() {
        console.log('Setting up WeatherApp...');
        
        // Set up event listeners
        this.setupEventListeners();
        
        // Load favorites from localStorage
        this.loadFavorites();
        
        // Initialize weather effects
        this.createWeatherEffects();
        
        // Initialize weather data
        this.initializeWeather();
        
        console.log('WeatherApp setup complete');
    }

    setupEventListeners() {
        console.log('Setting up event listeners...');
        
        // Search functionality
        const searchBtn = document.getElementById('searchBtn');
        const searchInput = document.getElementById('searchInput');

        if (searchBtn) {
            searchBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleSearch();
            });
        }

        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.handleSearch();
                    this.hideSuggestions();
                }
            });

            // Real-time search suggestions
            searchInput.addEventListener('input', (e) => {
                this.handleSearchInput(e.target.value);
            });

            // Hide suggestions when clicking outside
            document.addEventListener('click', (e) => {
                if (!searchInput.contains(e.target) && !document.getElementById('searchSuggestions').contains(e.target)) {
                    this.hideSuggestions();
                }
            });
        }

        // Location button
        const locationBtn = document.getElementById('locationBtn');
        if (locationBtn) {
            locationBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.getCurrentLocation();
            });
        }

        // Favorite button
        const favoriteBtn = document.getElementById('favoriteBtn');
        if (favoriteBtn) {
            favoriteBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.toggleFavorite();
            });
        }

        // Temperature unit toggles
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('unit-toggle')) {
                e.preventDefault();
                const unit = e.target.dataset.unit;
                this.switchTemperatureUnit(unit);
            }
        });
    }

    async initializeWeather() {
        console.log('Initializing weather...');
        this.showLoading();
        
        try {
            // Try to get user's location first
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    async (position) => {
                        const { latitude, longitude } = position.coords;
                        await this.loadWeatherData(latitude, longitude);
                    },
                    async (error) => {
                        console.log('Geolocation failed:', error);
                        // Fallback to New York
                        const defaultLocation = this.defaultLocations[0];
                        await this.loadWeatherData(
                            defaultLocation.latitude, 
                            defaultLocation.longitude, 
                            `${defaultLocation.name}, ${defaultLocation.country}`
                        );
                    },
                    { timeout: 5000, enableHighAccuracy: true }
                );
            } else {
                // Geolocation not available, use default
                const defaultLocation = this.defaultLocations[0];
                await this.loadWeatherData(
                    defaultLocation.latitude, 
                    defaultLocation.longitude, 
                    `${defaultLocation.name}, ${defaultLocation.country}`
                );
            }
        } catch (error) {
            console.error('Error initializing weather:', error);
            this.showError('Failed to load weather data');
        }
    }

    async getCurrentLocation() {
        if (!navigator.geolocation) {
            this.showError('Geolocation is not supported by this browser');
            return;
        }

        this.showLoading();
        
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                await this.loadWeatherData(latitude, longitude);
            },
            (error) => {
                console.error('Geolocation error:', error);
                this.showError('Unable to get your location');
            },
            { timeout: 10000, enableHighAccuracy: true }
        );
    }

    async handleSearchInput(query) {
        clearTimeout(this.searchTimeout);
        
        if (query.length < 2) {
            this.hideSuggestions();
            return;
        }

        this.searchTimeout = setTimeout(async () => {
            try {
                const locations = await this.searchLocation(query);
                this.showSuggestions(locations);
            } catch (error) {
                console.error('Search error:', error);
            }
        }, 300);
    }

    async handleSearch() {
        const searchInput = document.getElementById('searchInput');
        const query = searchInput ? searchInput.value.trim() : '';
        
        if (!query) {
            this.showError('Please enter a city name');
            return;
        }

        this.showLoading();
        
        try {
            const locations = await this.searchLocation(query);
            
            if (locations && locations.length > 0) {
                const location = locations[0];
                await this.loadWeatherData(
                    location.latitude, 
                    location.longitude, 
                    `${location.name}${location.admin1 ? ', ' + location.admin1 : ''}, ${location.country}`
                );
                searchInput.value = '';
                this.hideSuggestions();
            } else {
                this.showError('City not found. Please try another search.');
                this.hideLoading();
            }
        } catch (error) {
            console.error('Search error:', error);
            this.showError('Failed to search for city. Please try again.');
            this.hideLoading();
        }
    }

    showSuggestions(locations) {
        const suggestionsContainer = document.getElementById('searchSuggestions');
        if (!suggestionsContainer || !locations || locations.length === 0) {
            this.hideSuggestions();
            return;
        }

        suggestionsContainer.innerHTML = '';
        
        locations.slice(0, 5).forEach(location => {
            const suggestionItem = document.createElement('div');
            suggestionItem.className = 'suggestion-item';
            suggestionItem.innerHTML = `
                <div class="suggestion-name">${location.name}</div>
                <div class="suggestion-country">${location.admin1 ? location.admin1 + ', ' : ''}${location.country}</div>
            `;
            
            suggestionItem.addEventListener('click', async () => {
                this.showLoading();
                await this.loadWeatherData(
                    location.latitude, 
                    location.longitude, 
                    `${location.name}${location.admin1 ? ', ' + location.admin1 : ''}, ${location.country}`
                );
                document.getElementById('searchInput').value = '';
                this.hideSuggestions();
            });
            
            suggestionsContainer.appendChild(suggestionItem);
        });
        
        suggestionsContainer.classList.add('show');
    }

    hideSuggestions() {
        const suggestionsContainer = document.getElementById('searchSuggestions');
        if (suggestionsContainer) {
            suggestionsContainer.classList.remove('show');
        }
    }

    async searchLocation(query) {
        const response = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=10&language=en&format=json`
        );
        
        if (!response.ok) {
            throw new Error(`Search failed: ${response.status}`);
        }
        
        const data = await response.json();
        return data.results || [];
    }

    async loadWeatherData(latitude, longitude, locationName = null) {
        console.log('Loading weather for:', { latitude, longitude, locationName });
        
        try {
            // Get location name if not provided
            if (!locationName) {
                try {
                    const locations = await this.reverseGeocode(latitude, longitude);
                    locationName = locations.length > 0 ? 
                        `${locations[0].name}, ${locations[0].country}` : 
                        'Unknown Location';
                } catch (error) {
                    locationName = 'Unknown Location';
                }
            }

            const weatherResponse = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl&hourly=temperature_2m,weather_code,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,wind_speed_10m_max,uv_index_max&timezone=auto&forecast_days=7`
            );

            if (!weatherResponse.ok) {
                throw new Error(`Weather API failed: ${weatherResponse.status}`);
            }

            const weatherData = await weatherResponse.json();
            
            this.currentLocation = {
                name: locationName,
                latitude,
                longitude,
                data: weatherData
            };

            this.displayWeatherData();
            this.hideLoading();
            this.updateFavoriteButton();
            
        } catch (error) {
            console.error('Error loading weather data:', error);
            this.showError('Failed to load weather data. Please try again.');
            this.hideLoading();
        }
    }

    async reverseGeocode(latitude, longitude) {
        try {
            const response = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?latitude=${latitude}&longitude=${longitude}&count=1&language=en&format=json`
            );
            const data = await response.json();
            return data.results || [];
        } catch (error) {
            console.error('Reverse geocoding failed:', error);
            return [];
        }
    }

    displayWeatherData() {
        if (!this.currentLocation?.data) return;

        const { current, hourly, daily } = this.currentLocation.data;
        
        this.updateCurrentWeather(current, daily);
        this.updateWeeklyForecast(daily);
        this.updateHourlyForecast(hourly);
        this.updateWeatherBackground(current.weather_code);
        this.showWeatherContent();
    }

    updateCurrentWeather(current, daily) {
        // Location and date
        const currentLocationElement = document.getElementById('currentLocation');
        const currentDateElement = document.getElementById('currentDate');
        
        if (currentLocationElement) {
            currentLocationElement.textContent = this.currentLocation.name;
        }
        
        if (currentDateElement) {
            currentDateElement.textContent = this.formatDate(new Date());
        }

        // Temperature
        const currentTempElement = document.getElementById('currentTemp');
        if (currentTempElement) {
            currentTempElement.textContent = Math.round(this.convertTemperature(current.temperature_2m));
        }

        // Weather description and icon
        const weatherInfo = this.weatherCodes[current.weather_code] || this.weatherCodes[0];
        
        const weatherDescriptionElement = document.getElementById('weatherDescription');
        const weatherIconElement = document.getElementById('weatherIcon');
        
        if (weatherDescriptionElement) {
            weatherDescriptionElement.textContent = weatherInfo.condition;
        }
        
        if (weatherIconElement) {
            weatherIconElement.textContent = weatherInfo.icon;
        }

        // Feels like temperature
        const feelsLikeElement = document.getElementById('feelsLike');
        if (feelsLikeElement) {
            const unit = this.temperatureUnit === 'celsius' ? 'C' : 'F';
            feelsLikeElement.textContent = `Feels like ${Math.round(this.convertTemperature(current.apparent_temperature))}°${unit}`;
        }

        // Weather details
        const details = {
            humidity: `${current.relative_humidity_2m}%`,
            windSpeed: `${Math.round(current.wind_speed_10m)} km/h`,
            pressure: `${Math.round(current.pressure_msl)} hPa`,
            sunrise: this.formatTime(daily.sunrise[0]),
            sunset: this.formatTime(daily.sunset[0]),
            uvIndex: daily.uv_index_max[0] ? Math.round(daily.uv_index_max[0]) : 'N/A'
        };

        Object.entries(details).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value;
        });
    }

    updateWeeklyForecast(daily) {
        const forecastGrid = document.getElementById('forecastGrid');
        if (!forecastGrid) return;

        forecastGrid.innerHTML = '';

        for (let i = 0; i < 7; i++) {
            const date = new Date();
            date.setDate(date.getDate() + i);
            
            const dayName = i === 0 ? 'Today' : date.toLocaleDateString('en', { weekday: 'short' });
            const weatherInfo = this.weatherCodes[daily.weather_code[i]] || this.weatherCodes[0];
            const maxTemp = Math.round(this.convertTemperature(daily.temperature_2m_max[i]));
            const minTemp = Math.round(this.convertTemperature(daily.temperature_2m_min[i]));
            const unit = this.temperatureUnit === 'celsius' ? 'C' : 'F';

            const forecastCard = document.createElement('div');
            forecastCard.className = 'forecast-card';
            forecastCard.innerHTML = `
                <div class="forecast-date">${dayName}</div>
                <div class="forecast-icon">${weatherInfo.icon}</div>
                <div class="forecast-temps">
                    <span class="forecast-high">${maxTemp}°${unit}</span>
                    <span class="forecast-low">${minTemp}°${unit}</span>
                </div>
                <div class="forecast-condition">${weatherInfo.condition}</div>
            `;
            
            forecastGrid.appendChild(forecastCard);
        }
    }

    updateHourlyForecast(hourly) {
        const hourlyForecast = document.getElementById('hourlyForecast');
        if (!hourlyForecast) return;

        hourlyForecast.innerHTML = '';

        for (let i = 0; i < 24; i++) {
            const date = new Date();
            date.setHours(date.getHours() + i);
            
            const time = date.toLocaleTimeString('en', { hour: 'numeric', hour12: true });
            const weatherInfo = this.weatherCodes[hourly.weather_code[i]] || this.weatherCodes[0];
            const temp = Math.round(this.convertTemperature(hourly.temperature_2m[i]));
            const unit = this.temperatureUnit === 'celsius' ? 'C' : 'F';

            const hourlyItem = document.createElement('div');
            hourlyItem.className = 'hourly-item';
            hourlyItem.innerHTML = `
                <div class="hourly-time">${time}</div>
                <div class="hourly-icon">${weatherInfo.icon}</div>
                <div class="hourly-temp">${temp}°${unit}</div>
            `;
            
            hourlyForecast.appendChild(hourlyItem);
        }
    }

    updateWeatherBackground(weatherCode) {
        const background = document.getElementById('weatherBackground');
        if (!background) return;

        const weatherInfo = this.weatherCodes[weatherCode] || this.weatherCodes[0];
        let bgClass = weatherInfo.background;
        
        // Check if it's nighttime for clear sky
        const currentHour = new Date().getHours();
        if ((weatherCode === 0 || weatherCode === 1) && (currentHour < 6 || currentHour > 18)) {
            bgClass = 'clear-night';
        }

        background.className = 'weather-background';
        background.classList.add(bgClass);
        this.updateWeatherEffects(bgClass);
    }

    updateWeatherEffects(backgroundType) {
        const rainContainer = document.getElementById('rainContainer');
        const snowContainer = document.getElementById('snowContainer');
        
        if (rainContainer) rainContainer.innerHTML = '';
        if (snowContainer) snowContainer.innerHTML = '';

        if (backgroundType === 'rainy' && rainContainer) {
            this.createRainEffect(rainContainer);
        } else if (backgroundType === 'snowy' && snowContainer) {
            this.createSnowEffect(snowContainer);
        }
    }

    createWeatherEffects() {
        const starsContainer = document.getElementById('starsContainer');
        if (starsContainer) {
            for (let i = 0; i < 50; i++) {
                const star = document.createElement('div');
                star.className = 'star';
                star.style.left = Math.random() * 100 + '%';
                star.style.top = Math.random() * 100 + '%';
                star.style.animationDelay = Math.random() * 2 + 's';
                starsContainer.appendChild(star);
            }
        }
    }

    createRainEffect(container) {
        for (let i = 0; i < 100; i++) {
            const raindrop = document.createElement('div');
            raindrop.className = 'rain-drop';
            raindrop.style.left = Math.random() * 100 + '%';
            raindrop.style.animationDelay = Math.random() * 2 + 's';
            raindrop.style.animationDuration = (Math.random() * 0.5 + 0.5) + 's';
            container.appendChild(raindrop);
        }
    }

    createSnowEffect(container) {
        const snowflakes = ['❄', '❅', '❆'];
        for (let i = 0; i < 50; i++) {
            const snowflake = document.createElement('div');
            snowflake.className = 'snow-flake';
            snowflake.textContent = snowflakes[Math.floor(Math.random() * snowflakes.length)];
            snowflake.style.left = Math.random() * 100 + '%';
            snowflake.style.animationDelay = Math.random() * 3 + 's';
            snowflake.style.animationDuration = (Math.random() * 2 + 2) + 's';
            container.appendChild(snowflake);
        }
    }

    switchTemperatureUnit(unit) {
        this.temperatureUnit = unit;
        
        const toggles = document.querySelectorAll('.unit-toggle');
        toggles.forEach(toggle => {
            if (toggle.dataset.unit === unit) {
                toggle.classList.add('active');
            } else {
                toggle.classList.remove('active');
            }
        });

        if (this.currentLocation?.data) {
            this.displayWeatherData();
        }
    }

    convertTemperature(celsius) {
        return this.temperatureUnit === 'fahrenheit' ? (celsius * 9/5) + 32 : celsius;
    }

    // Favorites Management
    loadFavorites() {
        try {
            const storedFavorites = localStorage.getItem('weather_app_favorites');
            this.favorites = storedFavorites ? JSON.parse(storedFavorites) : [];
            this.updateFavoritesDisplay();
        } catch (error) {
            console.error('Error loading favorites:', error);
            this.favorites = [];
        }
    }

    saveFavorites() {
        try {
            localStorage.setItem('weather_app_favorites', JSON.stringify(this.favorites));
        } catch (error) {
            console.error('Error saving favorites:', error);
        }
    }

    toggleFavorite() {
        if (!this.currentLocation) return;

        const locationKey = `${this.currentLocation.latitude}_${this.currentLocation.longitude}`;
        const existingIndex = this.favorites.findIndex(fav => 
            `${fav.latitude}_${fav.longitude}` === locationKey
        );

        if (existingIndex >= 0) {
            // Remove from favorites
            this.favorites.splice(existingIndex, 1);
        } else {
            // Add to favorites
            const weatherInfo = this.weatherCodes[this.currentLocation.data.current.weather_code] || this.weatherCodes[0];
            this.favorites.push({
                name: this.currentLocation.name,
                latitude: this.currentLocation.latitude,
                longitude: this.currentLocation.longitude,
                temperature: Math.round(this.currentLocation.data.current.temperature_2m),
                condition: weatherInfo.condition,
                icon: weatherInfo.icon
            });
        }

        this.saveFavorites();
        this.updateFavoriteButton();
        this.updateFavoritesDisplay();
    }

    updateFavoriteButton() {
        const favoriteBtn = document.getElementById('favoriteBtn');
        if (!favoriteBtn || !this.currentLocation) return;

        const locationKey = `${this.currentLocation.latitude}_${this.currentLocation.longitude}`;
        const isFavorite = this.favorites.some(fav => 
            `${fav.latitude}_${fav.longitude}` === locationKey
        );

        if (isFavorite) {
            favoriteBtn.classList.add('active');
            favoriteBtn.title = 'Remove from favorites';
        } else {
            favoriteBtn.classList.remove('active');
            favoriteBtn.title = 'Add to favorites';
        }
    }

    updateFavoritesDisplay() {
        const favoritesGrid = document.getElementById('favoritesGrid');
        const noFavorites = document.getElementById('noFavorites');
        
        if (!favoritesGrid) return;

        if (this.favorites.length === 0) {
            favoritesGrid.innerHTML = '';
            if (noFavorites) {
                favoritesGrid.appendChild(noFavorites);
                noFavorites.style.display = 'block';
            }
            return;
        }

        if (noFavorites) noFavorites.style.display = 'none';
        favoritesGrid.innerHTML = '';

        this.favorites.forEach(favorite => {
            const favoriteItem = document.createElement('div');
            favoriteItem.className = 'favorite-item';
            const unit = this.temperatureUnit === 'celsius' ? 'C' : 'F';
            const temp = this.temperatureUnit === 'celsius' ? favorite.temperature : Math.round((favorite.temperature * 9/5) + 32);
            
            favoriteItem.innerHTML = `
                <div class="favorite-header">
                    <h4 class="favorite-city">${favorite.name}</h4>
                    <button type="button" class="favorite-remove" title="Remove from favorites">×</button>
                </div>
                <div class="favorite-weather">
                    <span class="favorite-temp">${temp}°${unit}</span>
                    <div class="favorite-icon">${favorite.icon}</div>
                </div>
                <p class="favorite-condition">${favorite.condition}</p>
            `;

            favoriteItem.addEventListener('click', (e) => {
                if (!e.target.closest('.favorite-remove')) {
                    this.loadWeatherData(favorite.latitude, favorite.longitude, favorite.name);
                }
            });

            const removeBtn = favoriteItem.querySelector('.favorite-remove');
            removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.removeFavorite(favorite);
            });

            favoritesGrid.appendChild(favoriteItem);
        });
    }

    removeFavorite(favorite) {
        const index = this.favorites.findIndex(fav => 
            fav.latitude === favorite.latitude && fav.longitude === favorite.longitude
        );

        if (index >= 0) {
            this.favorites.splice(index, 1);
            this.saveFavorites();
            this.updateFavoriteButton();
            this.updateFavoritesDisplay();
        }
    }

    // UI State Management
    showLoading() {
        const loadingState = document.getElementById('loadingState');
        const weatherContent = document.getElementById('weatherContent');
        const errorState = document.getElementById('errorState');

        if (loadingState) loadingState.classList.remove('hidden');
        if (weatherContent) weatherContent.classList.add('hidden');
        if (errorState) errorState.classList.add('hidden');
    }

    hideLoading() {
        const loadingState = document.getElementById('loadingState');
        if (loadingState) loadingState.classList.add('hidden');
    }

    showWeatherContent() {
        const weatherContent = document.getElementById('weatherContent');
        const errorState = document.getElementById('errorState');

        if (weatherContent) weatherContent.classList.remove('hidden');
        if (errorState) errorState.classList.add('hidden');
        this.hideLoading();
    }

    showError(message) {
        const errorState = document.getElementById('errorState');
        const errorText = document.getElementById('errorText');
        const loadingState = document.getElementById('loadingState');
        const weatherContent = document.getElementById('weatherContent');

        if (errorText) errorText.textContent = message;
        if (errorState) errorState.classList.remove('hidden');
        if (loadingState) loadingState.classList.add('hidden');
        if (weatherContent) weatherContent.classList.add('hidden');
    }

    // Utility Methods
    formatDate(date) {
        return new Intl.DateTimeFormat('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }).format(date);
    }

    formatTime(timeString) {
        try {
            const date = new Date(timeString);
            return date.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            });
        } catch (error) {
            return 'N/A';
        }
    }
}

// Initialize the app when script loads
document.addEventListener('DOMContentLoaded', () => {
    new WeatherApp();
});