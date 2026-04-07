'use strict';

const SEARCH_ENDPOINT = '/api/restaurants';
let activeRequest = null;
let isSearching = false;

const ui = {
  form: document.getElementById('search-form'),
  cityInput: document.getElementById('city-input'),
  searchButton: document.getElementById('search-btn'),
  loadingState: document.getElementById('loading-state'),
  errorState: document.getElementById('error-state'),
  emptyState: document.getElementById('empty-state'),
  resultsMeta: document.getElementById('results-meta'),
  resultsList: document.getElementById('results-list'),
  resultsCount: document.querySelector('.results-count'),
  resultsCaption: document.querySelector('.results-caption'),
};

function sanitizeCityInput(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ');
}

function setLoading(isLoading) {
  ui.searchButton.disabled = isLoading;
  ui.searchButton.textContent = isLoading ? 'Searching...' : 'Search';
  ui.loadingState.classList.toggle('hidden', !isLoading);
}

function resetStates() {
  ui.errorState.classList.add('hidden');
  ui.emptyState.classList.add('hidden');
  ui.resultsMeta.classList.add('hidden');
  ui.resultsList.classList.add('hidden');
}

function showError(message) {
  resetStates();
  ui.errorState.classList.remove('hidden');
  const text = message || 'Something went wrong. Please try again.';
  ui.errorState.innerHTML = `<p>${escapeHtml(text)}</p>`;
}

function showEmpty(city) {
  resetStates();
  ui.emptyState.classList.remove('hidden');
  ui.emptyState.innerHTML = `<p>No restaurants found in <strong>${escapeHtml(city)}</strong>. Try another city.</p>`;
}

function showResultsMeta(city, count) {
  ui.resultsMeta.classList.remove('hidden');
  ui.resultsCount.textContent = `${count} ${count === 1 ? 'match' : 'matches'}`;
  ui.resultsCaption.textContent = `Showing nearby matches for ${city}`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCoordinate(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(4) : 'N/A';
}

function createRestaurantCard(restaurant) {
  const li = document.createElement('li');
  li.className = 'restaurant-card';
  const imageSrc = restaurant.imageUrl ? escapeHtml(restaurant.imageUrl) : '';
  const imageMarkup = imageSrc
    ? `<img class="card-image" src="${imageSrc}" alt="${escapeHtml(
        restaurant.name || 'Restaurant'
      )}" loading="lazy" />`
    : '<div class="card-image placeholder" aria-hidden="true"></div>';

  li.innerHTML = `
    ${imageMarkup}
    <div class="card-top">
      <h3>${escapeHtml(restaurant.name || 'Unknown')}</h3>
      <p class="rating">${escapeHtml(String(restaurant.rating ?? 'N/A'))}</p>
    </div>
    <p class="address">${escapeHtml(restaurant.address || 'Address unavailable')}</p>
    <p class="coords">Lat: ${formatCoordinate(
      restaurant.coordinates?.latitude
    )}, Lng: ${formatCoordinate(restaurant.coordinates?.longitude)}</p>
  `;
  return li;
}

function renderRestaurants(city, restaurants) {
  resetStates();
  ui.resultsList.innerHTML = '';

  if (!Array.isArray(restaurants) || restaurants.length === 0) {
    showEmpty(city);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const restaurant of restaurants) {
    fragment.appendChild(createRestaurantCard(restaurant));
  }

  ui.resultsList.appendChild(fragment);
  showResultsMeta(city, restaurants.length);
  ui.resultsList.classList.remove('hidden');
}

function toFriendlyMessage(error) {
  const msg = String(error?.message || '');
  if (/rate limit|429/i.test(msg)) return 'Yelp is rate-limiting requests. Please try again shortly.';
  if (/timed out|timeout|504/i.test(msg)) return 'Request timed out. Please check your connection and retry.';
  return msg || 'Something went wrong. Please try again.';
}

async function searchRestaurants(city) {
  if (isSearching) return;
  isSearching = true;
  setLoading(true);
  resetStates();

  try {
    if (activeRequest) {
      activeRequest.abort();
    }
    activeRequest = new AbortController();

    const response = await fetch(
      `${SEARCH_ENDPOINT}?city=${encodeURIComponent(city)}`,
      {
        headers: { Accept: 'application/json' },
        signal: activeRequest.signal,
      }
    );

    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.success) {
      throw new Error(payload.error || 'Failed to fetch restaurants');
    }

    const data = payload.data || {};
    renderRestaurants(data.city || city, data.restaurants || []);
  } catch (error) {
    if (error.name === 'AbortError') return;
    showError(toFriendlyMessage(error));
  } finally {
    activeRequest = null;
    isSearching = false;
    setLoading(false);
  }
}

function handleSubmit(event) {
  event.preventDefault();
  const city = sanitizeCityInput(ui.cityInput.value);
  ui.cityInput.value = city;

  if (!city) {
    showError('City is required.');
    return;
  }
  searchRestaurants(city);
}

function init() {
  // Remove static preview cards once JS is active.
  ui.resultsList.innerHTML = '';
  ui.resultsList.classList.add('hidden');
  ui.form.addEventListener('submit', handleSubmit);
}

init();
