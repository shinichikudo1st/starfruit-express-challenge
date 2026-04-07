const MAX_CITY_LENGTH = 120;

/**
 * Trim and collapse internal whitespace. Does not strip valid punctuation in city names.
 * @param {unknown} input
 * @returns {string}
 */
function sanitizeCityInput(input) {
  if (input == null) return '';
  const s = String(input).trim().replace(/\s+/g, ' ');
  return s;
}

/**
 * @param {unknown} raw
 * @returns {{ ok: true, city: string } | { ok: false, error: string }}
 */
function validateCityInput(raw) {
  const city = sanitizeCityInput(raw);
  if (!city) {
    return { ok: false, error: 'City is required' };
  }
  if (city.length > MAX_CITY_LENGTH) {
    return { ok: false, error: 'City name is too long' };
  }
  if (/[\u0000-\u001F\u007F]/.test(city)) {
    return { ok: false, error: 'City contains invalid characters' };
  }
  return { ok: true, city };
}

module.exports = {
  sanitizeCityInput,
  validateCityInput,
  MAX_CITY_LENGTH,
};
