class WeatherApp {
    constructor() {
        this.apiBaseUrl = 'https://api.open-meteo.com/v1';
        this.geocodingUrl = 'https://geocoding-api.open-meteo.com/v1';
        this.currentCity = '北京';
        this.currentLat = 39.9042;
        this.currentLon = 116.4074;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.fetchWeather(this.currentLat, this.currentLon, this.currentCity);
    }

    setupEventListeners() {
        const searchBtn = document.getElementById('searchBtn');
        const cityInput = document.getElementById('cityInput');

        searchBtn.addEventListener('click', () => this.handleSearch());
        cityInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSearch();
        });
    }

    handleSearch() {
        const cityInput = document.getElementById('cityInput');
        const city = cityInput.value.trim();

        if (!city) {
            this.showError('请输入城市名称');
            return;
        }

        this.searchCity(city);
    }

    async searchCity(city) {
        try {
            const response = await fetch(
                `${this.geocodingUrl}/search?name=${encodeURIComponent(city)}&language=zh&count=1`
            );
            const data = await response.json();

            if (!data.results || data.results.length === 0) {
                this.showError('未找到该城市，请重试');
                return;
            }

            const result = data.results[0];
            const cityName = result.name;
            const country = result.country || result.admin1 || '中国';
            const lat = result.latitude;
            const lon = result.longitude;

            this.currentCity = cityName;
            this.currentLat = lat;
            this.currentLon = lon;

            this.fetchWeather(lat, lon, cityName, country);
            document.getElementById('cityInput').value = '';
            this.hideError();
        } catch (error) {
            this.showError('搜索失败，请稍后重试');
            console.error('Search error:', error);
        }
    }

    async fetchWeather(lat, lon, cityName, country = '中国') {
        try {
            const response = await fetch(
                `${this.apiBaseUrl}/forecast?latitude=${lat}&longitude=${lon}` +
                `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,pressure_msl` +
                `&hourly=temperature_2m,weather_code` +
                `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
                `&temperature_unit=celsius&wind_speed_unit=ms&timezone=auto`
            );

            if (!response.ok) {
                throw new Error('Failed to fetch weather data');
            }

            const data = await response.json();
            this.updateUI(data, cityName, country);
            this.hideError();
        } catch (error) {
            this.showError('获取天气数据失败，请稍后重试');
            console.error('Weather fetch error:', error);
        }
    }

    updateUI(data, cityName, country) {
        const current = data.current;
        const hourly = data.hourly;
        const daily = data.daily;

        // 更新位置信息
        document.getElementById('city').textContent = cityName;
        document.getElementById('province').textContent = country;

        // 更新当前天气
        document.getElementById('temp').textContent = Math.round(current.temperature_2m);
        document.getElementById('weather').textContent = this.getWeatherDescription(current.weather_code);
        document.getElementById('feelsLike').textContent = Math.round(current.apparent_temperature) + '°C';
        document.getElementById('humidity').textContent = current.relative_humidity_2m + '%';
        document.getElementById('windSpeed').textContent = current.wind_speed_10m.toFixed(1) + ' m/s';
        document.getElementById('pressure').textContent = current.pressure_msl.toFixed(0) + ' hPa';

        // 更新天气图标
        this.updateWeatherIcon(current.weather_code);

        // 更新小时预报
        this.updateHourlyForecast(hourly);

        // 更新日预报
        this.updateDailyForecast(daily);
    }

    updateWeatherIcon(weatherCode) {
        const icon = document.getElementById('weatherIcon');
        const svg = this.getWeatherSVG(weatherCode);
        icon.innerHTML = svg;
    }

    getWeatherSVG(weatherCode) {
        const code = parseInt(weatherCode);

        // 0-3: 晴天
        if (code <= 3) {
            return `
                <circle cx="60" cy="40" r="25" fill="currentColor"/>
                <circle cx="30" cy="85" r="8" fill="currentColor" opacity="0.6"/>
                <circle cx="60" cy="100" r="8" fill="currentColor" opacity="0.6"/>
                <circle cx="90" cy="85" r="8" fill="currentColor" opacity="0.6"/>
            `;
        }
        // 45: 多云
        if (code >= 45 && code <= 48) {
            return `
                <circle cx="40" cy="50" r="18" fill="currentColor" opacity="0.9"/>
                <circle cx="65" cy="45" r="20" fill="currentColor" opacity="0.7"/>
                <circle cx="85" cy="55" r="16" fill="currentColor" opacity="0.8"/>
            `;
        }
        // 51-77: 下雨
        if (code >= 51 && code <= 77) {
            return `
                <circle cx="40" cy="45" r="18" fill="currentColor" opacity="0.8"/>
                <circle cx="65" cy="40" r="20" fill="currentColor" opacity="0.7"/>
                <circle cx="85" cy="50" r="16" fill="currentColor" opacity="0.8"/>
                <line x1="35" y1="70" x2="30" y2="85" stroke="currentColor" stroke-width="2" opacity="0.7"/>
                <line x1="55" y1="72" x2="50" y2="87" stroke="currentColor" stroke-width="2" opacity="0.7"/>
                <line x1="75" y1="70" x2="70" y2="85" stroke="currentColor" stroke-width="2" opacity="0.7"/>
            `;
        }
        // 80-82: 阵雨
        if (code >= 80 && code <= 82) {
            return `
                <circle cx="40" cy="40" r="16" fill="currentColor" opacity="0.8"/>
                <circle cx="65" cy="35" r="18" fill="currentColor" opacity="0.7"/>
                <circle cx="85" cy="45" r="14" fill="currentColor" opacity="0.8"/>
                <line x1="30" y1="65" x2="25" y2="80" stroke="currentColor" stroke-width="3" opacity="0.8"/>
                <line x1="60" y1="68" x2="55" y2="83" stroke="currentColor" stroke-width="3" opacity="0.8"/>
                <line x1="80" y1="65" x2="75" y2="80" stroke="currentColor" stroke-width="3" opacity="0.8"/>
            `;
        }
        // 85-86: 小雨/阵雪
        if (code >= 85 && code <= 86) {
            return `
                <circle cx="40" cy="35" r="16" fill="currentColor" opacity="0.8"/>
                <circle cx="65" cy="30" r="18" fill="currentColor" opacity="0.7"/>
                <circle cx="85" cy="40" r="14" fill="currentColor" opacity="0.8"/>
                <text x="28" y="85" font-size="16" fill="currentColor" opacity="0.8">❄</text>
                <text x="53" y="85" font-size="16" fill="currentColor" opacity="0.8">❄</text>
                <text x="73" y="85" font-size="16" fill="currentColor" opacity="0.8">❄</text>
            `;
        }
        // 95-99: 雷暴
        if (code >= 95) {
            return `
                <circle cx="35" cy="40" r="16" fill="currentColor" opacity="0.8"/>
                <circle cx="60" cy="35" r="18" fill="currentColor" opacity="0.7"/>
                <circle cx="80" cy="45" r="14" fill="currentColor" opacity="0.8"/>
                <path d="M 60 60 L 55 75 L 62 72 L 58 85 Z" fill="currentColor" opacity="0.9"/>
                <circle cx="50" cy="60" r="4" fill="currentColor" opacity="0.6"/>
                <circle cx="70" cy="65" r="4" fill="currentColor" opacity="0.6"/>
            `;
        }

        // 默认
        return `
            <circle cx="60" cy="45" r="30" fill="currentColor" opacity="0.8"/>
            <circle cx="35" cy="70" r="20" fill="currentColor" opacity="0.6"/>
            <circle cx="85" cy="70" r="20" fill="currentColor" opacity="0.6"/>
        `;
    }

    getWeatherDescription(code) {
        const weatherCode = parseInt(code);

        if (weatherCode === 0) return '晴天';
        if (weatherCode === 1 || weatherCode === 2) return '大部多云';
        if (weatherCode === 3) return '阴天';
        if (weatherCode === 45 || weatherCode === 48) return '有雾';
        if (weatherCode === 51 || weatherCode === 53 || weatherCode === 55) return '毛毛雨';
        if (weatherCode === 61 || weatherCode === 63 || weatherCode === 65) return '小雨';
        if (weatherCode === 71 || weatherCode === 73 || weatherCode === 75) return '小雪';
        if (weatherCode === 77) return '积雪';
        if (weatherCode === 80 || weatherCode === 81 || weatherCode === 82) return '阵雨';
        if (weatherCode === 85 || weatherCode === 86) return '阵雪';
        if (weatherCode === 95 || weatherCode === 96 || weatherCode === 99) return '雷暴';

        return '未知';
    }

    updateHourlyForecast(hourly) {
        const hourlyList = document.getElementById('hourlyList');
        hourlyList.innerHTML = '';

        const currentHour = new Date().getHours();
        const forecastHours = 24;

        for (let i = 0; i < forecastHours; i++) {
            const hourIndex = i;
            if (hourIndex >= hourly.time.length) break;

            const time = new Date(hourly.time[hourIndex]);
            const temp = Math.round(hourly.temperature_2m[hourIndex]);
            const weatherCode = hourly.weather_code[hourIndex];
            const weatherDesc = this.getWeatherDescription(weatherCode);

            const item = document.createElement('div');
            item.className = 'hourly-item';
            item.innerHTML = `
                <div class="hourly-time">${time.getHours().toString().padStart(2, '0')}:00</div>
                <div class="hourly-icon">${this.getWeatherEmoji(weatherCode)}</div>
                <div class="hourly-temp">${temp}°C</div>
            `;
            hourlyList.appendChild(item);
        }
    }

    updateDailyForecast(daily) {
        const dailyList = document.getElementById('dailyList');
        dailyList.innerHTML = '';

        const forecastDays = Math.min(7, daily.time.length);

        for (let i = 0; i < forecastDays; i++) {
            const date = new Date(daily.time[i]);
            const dateStr = this.formatDate(date);
            const maxTemp = Math.round(daily.temperature_2m_max[i]);
            const minTemp = Math.round(daily.temperature_2m_min[i]);
            const weatherCode = daily.weather_code[i];
            const weatherDesc = this.getWeatherDescription(weatherCode);

            const item = document.createElement('div');
            item.className = 'daily-item';
            item.innerHTML = `
                <div class="daily-date">${dateStr}</div>
                <div class="daily-weather">
                    <span class="daily-weather-icon">${this.getWeatherEmoji(weatherCode)}</span>
                    <span class="daily-weather-desc">${weatherDesc}</span>
                </div>
                <div class="daily-temps">
                    <span class="daily-high">${maxTemp}°</span>
                    <span class="daily-low">${minTemp}°</span>
                </div>
            `;
            dailyList.appendChild(item);
        }
    }

    getWeatherEmoji(weatherCode) {
        const code = parseInt(weatherCode);

        if (code === 0) return '☀️';
        if (code === 1 || code === 2) return '🌤️';
        if (code === 3) return '☁️';
        if (code === 45 || code === 48) return '🌫️';
        if (code >= 51 && code <= 67) return '🌧️';
        if (code >= 71 && code <= 86) return '❄️';
        if (code >= 95) return '⛈️';

        return '🌡️';
    }

    formatDate(date) {
        const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        if (date.toDateString() === today.toDateString()) {
            return '今天';
        } else if (date.toDateString() === tomorrow.toDateString()) {
            return '明天';
        } else {
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const dayOfWeek = days[date.getDay()];
            return `${month}/${day} ${dayOfWeek}`;
        }
    }

    showError(message) {
        const errorDiv = document.getElementById('errorMessage');
        errorDiv.textContent = message;
        errorDiv.classList.add('show');
    }

    hideError() {
        const errorDiv = document.getElementById('errorMessage');
        errorDiv.classList.remove('show');
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new WeatherApp();
});
