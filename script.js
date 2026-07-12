const API_KEY= "3a2ae5fd3bb7d6e0a2107e7b05d5dfe5";

// 1. Selecting DOM Elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const errorMessage = document.getElementById('error-message');
const loadingMessage = document.getElementById('loading-message');
const weatherSection = document.getElementById('weather-section');
const forecastSection = document.getElementById('forecast-section');
const recommendationSection = document.getElementById('recommendation-section');

// Weather fields
const cityNameEl = document.getElementById('city-name');
const weatherIcon = document.getElementById('weather-icon');
const temperatureEl = document.getElementById('temperature');
const humidityEl = document.getElementById('humidity');
const weatherConditionEl = document.getElementById('weather-condition');

// Recommendation fields
const cropListEl = document.getElementById('crop-list');
const tipsTextEl = document.getElementById('tips-text');
const waterAdviceEl = document.getElementById('water-advice');
const pesticideAdviceEl = document.getElementById('pesticide-advice');

let forecastChartInstance = null;

// 2. Event Listeners for User Interaction
searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim(); 
    if (city !== '') {
        fetchWeatherData(city);
    }
});

cityInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        const city = cityInput.value.trim();
        if (city !== '') {
            fetchWeatherData(city);
        }
    }
});

// 3. Main Data Fetching Function (Using Async/Await structure for API call)
async function fetchWeatherData(city) {
    // Show loading, hide others
    loadingMessage.classList.remove('hidden');
    errorMessage.classList.add('hidden');
    weatherSection.classList.add('hidden');
    forecastSection.classList.add('hidden');
    recommendationSection.classList.add('hidden');

    try {
        const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`;
        const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${API_KEY}&units=metric`;

        const [currRes, foreRes] = await Promise.all([
            fetch(currentUrl),
            fetch(forecastUrl)
        ]);

        if (!currRes.ok || !foreRes.ok) {
            throw new Error('City not found or API authentication failed.');
        }

        const currData = await currRes.json();
        const foreData = await foreRes.json();

        loadingMessage.classList.add('hidden');
        
        displayWeatherData(currData);
        showGraph(foreData);
        suggestCropsAndAdvice(currData);

    } catch (error) {
        console.error("Error fetching weather data:", error);
        loadingMessage.classList.add('hidden');
        showError();
    }
}

// 4. Function to Populate Weather Section
function displayWeatherData(data) {
    const temp = Math.round(data.main.temp); 
    const humidity = data.main.humidity;
    const condition = data.weather[0].description;
    const iconCode = data.weather[0].icon;
    const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;

    cityNameEl.textContent = data.name;
    weatherIcon.src = iconUrl;
    weatherIcon.style.display = 'block';

    weatherIcon.onerror = function () {
        weatherIcon.style.display = 'none';
        if (!document.getElementById('weather-emoji-fallback')) {
            const fallback = document.createElement('span');
            fallback.id = 'weather-emoji-fallback';
            fallback.textContent = '🌤️';
            fallback.style.fontSize = '80px';
            weatherIcon.parentNode.insertBefore(fallback, weatherIcon);
        }
    };

    const existingFallback = document.getElementById('weather-emoji-fallback');
    if (existingFallback) existingFallback.remove();

    temperatureEl.textContent = temp;
    humidityEl.textContent = humidity;
    weatherConditionEl.textContent = condition.charAt(0).toUpperCase() + condition.slice(1);

    weatherSection.classList.remove('hidden');
}

// 5. Function to Show Forecast Graph
function showGraph(forecastData) {
    const ctx = document.getElementById('forecastChart').getContext('2d');
    
    const labels = [];
    const temps = [];
    
    // We get 3-hour interval data (40 items for 5 days)
    forecastData.list.forEach(item => {
        // Format string like "Mon, 3PM"
        const date = new Date(item.dt_txt);
        const dateStr = date.toLocaleString('en-US', {weekday: 'short', hour: 'numeric', hour12: true});
        labels.push(dateStr);
        temps.push(item.main.temp);
    });

    if (forecastChartInstance) {
        forecastChartInstance.destroy();
    }

    forecastChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Temperature (°C)',
                data: temps,
                borderColor: '#4caf50',
                backgroundColor: 'rgba(76, 175, 80, 0.2)',
                borderWidth: 2,
                pointRadius: 2,
                pointBackgroundColor: '#fff',
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#ffffff' } }
            },
            scales: {
                x: { 
                    ticks: { color: 'rgba(255,255,255,0.8)', maxTicksLimit: 10 }, 
                    grid: { color: 'rgba(255,255,255,0.1)' } 
                },
                y: { 
                    ticks: { color: 'rgba(255,255,255,0.8)' }, 
                    grid: { color: 'rgba(255,255,255,0.1)' } 
                }
            }
        }
    });

    forecastSection.classList.remove('hidden');
}

// 6. Logic functions for Water, Pesticide, and Crops
function calculateWater(temp) {
    if (temp > 35) return "High";
    if (temp >= 25 && temp <= 35) return "Moderate";
    return "Low";
}

function pesticideAdvice(humidity) {
    if (humidity > 70) return "High Risk";
    if (humidity >= 40 && humidity <= 70) return "Moderate Risk";
    return "Low Risk";
}

function getCropSuggestion(temp, humidity, weatherCondition) {
    const isRaining = weatherCondition.includes('rain') || weatherCondition.includes('drizzle') || weatherCondition.includes('thunderstorm');
    
    if (isRaining && humidity > 70) {
        return ["Rice", "Sugarcane"];
    } else if (temp > 30 && humidity <= 40) {
        return ["Millet", "Cotton"];
    } else if (temp >= 20 && temp <= 30 && humidity > 70) {
        return ["Maize", "Sugarcane"];
    } else if (temp >= 10 && temp <= 25 && humidity >= 40 && humidity <= 70) {
        return ["Wheat", "Mustard"];
    } else {
        return ["Green Peas", "Mustard"];
    }
}

// 7. Function to display suggestions dynamically in UI
function suggestCropsAndAdvice(data) {
    const temp = data.main.temp;
    const humidity = data.main.humidity;
    const weatherCondition = data.weather[0].main.toLowerCase();

    const crops = getCropSuggestion(temp, humidity, weatherCondition);
    const waterLevel = calculateWater(temp);
    const pestRisk = pesticideAdvice(humidity);

    // Render Crops
    cropListEl.innerHTML = ''; 
    const cropEmojis = {
        'Green Peas': '🫛',
        'Mustard': '🌼',
        'Wheat': '🌾',
        'Rice': '🍚',
        'Maize': '🌽',
        'Sugarcane': '🎋',
        'Millet': '🌾',
        'Cotton': '☁️'
    };
    
    crops.forEach((crop, index) => {
        const li = document.createElement('li');
        li.className = 'crop-card fade-in';
        li.style.animationDelay = `${index * 0.1}s`;

        let emoji = '🌱'; // Default icon
        for (const [key, val] of Object.entries(cropEmojis)) {
            if (crop.includes(key)) {
                emoji = val;
                break;
            }
        }

        li.innerHTML = `
            <span class="crop-emoji">${emoji}</span>
            <span class="crop-name">${crop}</span>
        `;
        cropListEl.appendChild(li);
    });

    // Render Advice
    waterAdviceEl.textContent = waterLevel;
    pesticideAdviceEl.textContent = pestRisk;

    // Render Farming Tips
    let tip = `With an average temperature of ${Math.round(temp)}°C, your crops have a **${waterLevel.toLowerCase()}** water requirement. `;
    tip += `The humidity is at ${humidity}%, indicating a **${pestRisk.toLowerCase()}** of pests. `;
    
    if (waterLevel === 'High') {
        tip += "Ensure frequent irrigation to keep the soil moist. ";
    } else if (waterLevel === 'Low') {
        tip += "Beware of overwatering. Water only when the topsoil is dry. ";
    }

    if (pestRisk === 'High Risk') {
        tip += "Consider applying appropriate organic pesticides or protective measures immediately. ";
    } else if (pestRisk === 'Moderate Risk') {
        tip += "Keep an eye out for initial signs of pest infestation. ";
    }

    tipsTextEl.innerHTML = tip;

    recommendationSection.classList.remove('hidden');
}

// 8. Error handling behavior
function showError() {
    errorMessage.classList.remove('hidden');
    weatherSection.classList.add('hidden');
    forecastSection.classList.add('hidden');
    recommendationSection.classList.add('hidden');
}
