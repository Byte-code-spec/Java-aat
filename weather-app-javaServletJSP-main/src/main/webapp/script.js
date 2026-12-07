// Mapping each of the 15 Indian cities to its landmark background image
const cityImages = {
    'delhi': 'images/cities/delhi.png',
    'new delhi': 'images/cities/delhi.png',
    'mumbai': 'images/cities/mumbai.jpg',
    'bangalore': 'images/cities/bangalore.jpg',
    'banglore': 'images/cities/bangalore.jpg',
    'bengaluru': 'images/cities/bangalore.jpg',
    'hyderabad': 'images/cities/hyderabad.jpg',
    'chennai': 'images/cities/chennai.jpg',
    'kolkata': 'images/cities/kolkata.jpg',
    'pune': 'images/cities/pune.jpg',
    'ahmedabad': 'images/cities/ahmedabad.jpg',
    'jaipur': 'images/cities/jaipur.jpg',
    'lucknow': 'images/cities/lucknow.jpg',
    'chandigarh': 'images/cities/chandigarh.png',
    'indore': 'images/cities/indore.jpg',
    'bhopal': 'images/cities/bhopal.png',
    'patna': 'images/cities/patna.jpg',
    'kochi': 'images/cities/kochi.jpg',
    'kotchi': 'images/cities/kochi.jpg'
};

function getCityImage(cityName) {
    if (!cityName) return null;
    const lower = cityName.toLowerCase().trim();
    for (const key in cityImages) {
        if (lower.indexOf(key) !== -1 || key.indexOf(lower) !== -1) {
            return { key: key, url: cityImages[key] };
        }
    }
    return null;
}

function setCityBackground(cityName) {
    const match = getCityImage(cityName);
    if (match) {
        document.body.style.backgroundImage = "url('" + match.url + "')";
    }
}

// Handle Form Submission validation
const weatherForm = document.getElementById('weatherForm');
if (weatherForm) {
    weatherForm.addEventListener('submit', function(event) {
        const cityInput = document.getElementById('city');
        const errorMsg = document.getElementById('errorMsg');

        if (!cityInput || cityInput.value.trim() === '') {
            event.preventDefault();
            if (errorMsg) errorMsg.style.display = 'block';
        } else {
            if (errorMsg) errorMsg.style.display = 'none';
        }
    });
}

// Background only changes upon searching the weather (on the results page)
document.addEventListener('DOMContentLoaded', function() {
    const cityHeading = document.querySelector('.temp-city h2');
    if (cityHeading && cityHeading.textContent) {
        // Result page: change to the searched city's landmark image
        setCityBackground(cityHeading.textContent);
    }
});
