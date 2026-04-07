const axios = require('axios');

const YELP_BASE = 'https://api.yelp.com/v3';
const REQUEST_TIMEOUT_MS = 10_000;
const RETRY_DELAY_MS = 400;
const MAX_ATTEMPTS = 2;
/** ~5 miles; Yelp expects meters (plan uses 8000 as practical cap under API limits). */
const DEFAULT_RADIUS_METERS = 8000;
const SEARCH_LIMIT = 50;

function mapYelpErrorMessage(status, data) {
  const err = data?.error;
  if (err?.description) return err.description;
  if (err?.code) return String(err.code);
  if (status === 401) return 'Invalid or missing Yelp API key';
  if (status === 429) return 'Yelp rate limit exceeded; try again later';
  if (status >= 500) return 'Yelp is temporarily unavailable';
  return 'Yelp request failed';
}

function httpError(status, data) {
  const message = mapYelpErrorMessage(status, data);
  const e = new Error(message);
  if (status === 400) e.statusCode = 400;
  else if (status === 401) e.statusCode = 401;
  else if (status === 403) e.statusCode = 403;
  else if (status === 404) e.statusCode = 404;
  else if (status === 429) e.statusCode = 429;
  else if (status >= 500) e.statusCode = 502;
  else e.statusCode = status;
  return e;
}

function normalizeBusiness(business) {
  const coords = business.coordinates || {};
  const lat = coords.latitude;
  const lon = coords.longitude;
  const lines = business.location?.display_address;
  const address = Array.isArray(lines) ? lines.join(', ') : '';

  return {
    id: business.id,
    name: business.name,
    rating: business.rating,
    address,
    imageUrl: business.image_url || '',
    coordinates: {
      latitude: lat ?? null,
      longitude: lon ?? null,
    },
  };
}

function extractCityCenter(data) {
  const center = data?.region?.center;
  if (center && typeof center.latitude === 'number' && typeof center.longitude === 'number') {
    return { latitude: center.latitude, longitude: center.longitude };
  }
  const first = data?.businesses?.[0]?.coordinates;
  if (
    first &&
    typeof first.latitude === 'number' &&
    typeof first.longitude === 'number'
  ) {
    return { latitude: first.latitude, longitude: first.longitude };
  }
  return null;
}

function isTransientStatus(status) {
  return status === 429 || status >= 500;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * @param {object} options
 * @param {string} [options.apiKey]
 * @param {function} [options.request] (config) => Promise resolving { status, data } (axios-shaped)
 */
function createYelpService(options = {}) {
  const apiKey = options.apiKey ?? process.env.YELP_API_KEY;
  const request =
    options.request ??
    ((config) =>
      axios({
        ...config,
        timeout: config.timeout ?? REQUEST_TIMEOUT_MS,
        validateStatus: () => true,
      }));

  async function yelpGet(path, params) {
    if (!apiKey) {
      const e = new Error('Yelp API key is not configured');
      e.statusCode = 500;
      throw e;
    }

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      try {
        const res = await request({
          method: 'GET',
          url: `${YELP_BASE}${path}`,
          headers: { Authorization: `Bearer ${apiKey}` },
          params,
          timeout: REQUEST_TIMEOUT_MS,
          validateStatus: () => true,
        });

        const status = res.status;
        const data = res.data;

        if (status >= 200 && status < 300) {
          return data;
        }

        if (attempt < MAX_ATTEMPTS && isTransientStatus(status)) {
          await sleep(RETRY_DELAY_MS);
          continue;
        }
        throw httpError(status, data);
      } catch (err) {
        if (err.statusCode) throw err;

        if (attempt < MAX_ATTEMPTS && err.code === 'ECONNABORTED') {
          await sleep(RETRY_DELAY_MS);
          continue;
        }

        if (err.code === 'ECONNABORTED') {
          const e = new Error('Yelp request timed out');
          e.statusCode = 504;
          throw e;
        }
        if (err.response) {
          const { status, data } = err.response;
          if (attempt < MAX_ATTEMPTS && isTransientStatus(status)) {
            await sleep(RETRY_DELAY_MS);
            continue;
          }
          throw httpError(status, data);
        }
        throw err;
      }
    }
  }

  async function geocodeCity(cityName) {
    const data = await yelpGet('/businesses/search', {
      location: cityName,
      limit: 1,
    });

    const center = extractCityCenter(data);
    if (!center) {
      const e = new Error('Could not locate that city. Check spelling or try a nearby major city.');
      e.statusCode = 404;
      throw e;
    }
    return center;
  }

  async function searchRestaurants(latitude, longitude, radiusMeters = DEFAULT_RADIUS_METERS) {
    const radius = Math.min(Math.max(1, Math.floor(radiusMeters)), 40_000);

    const data = await yelpGet('/businesses/search', {
      latitude,
      longitude,
      radius,
      categories: 'restaurants',
      limit: SEARCH_LIMIT,
      sort_by: 'distance',
    });

    const list = Array.isArray(data.businesses) ? data.businesses : [];
    return list.map(normalizeBusiness);
  }

  return {
    geocodeCity,
    searchRestaurants,
    async fetchRestaurantsForCity(cityName) {
      const coordinates = await geocodeCity(cityName);
      const restaurants = await searchRestaurants(
        coordinates.latitude,
        coordinates.longitude,
        DEFAULT_RADIUS_METERS
      );
      return { coordinates, restaurants };
    },
  };
}

module.exports = {
  createYelpService,
  DEFAULT_RADIUS_METERS,
  yelpService: createYelpService(),
};
