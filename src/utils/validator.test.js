const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeCityInput, validateCityInput, MAX_CITY_LENGTH } = require('./validator');

describe('sanitizeCityInput', () => {
  test('trims and collapses spaces', () => {
    assert.equal(sanitizeCityInput('  San   Francisco  '), 'San Francisco');
  });

  test('returns empty string for nullish', () => {
    assert.equal(sanitizeCityInput(null), '');
    assert.equal(sanitizeCityInput(undefined), '');
  });
});

describe('validateCityInput', () => {
  test('accepts normal city names', () => {
    const r = validateCityInput('Chicago, IL');
    assert.equal(r.ok, true);
    assert.equal(r.city, 'Chicago, IL');
  });

  test('rejects empty after trim', () => {
    const r = validateCityInput('   ');
    assert.equal(r.ok, false);
    assert.match(r.error, /required/i);
  });

  test('rejects over max length', () => {
    const long = 'a'.repeat(MAX_CITY_LENGTH + 1);
    const r = validateCityInput(long);
    assert.equal(r.ok, false);
    assert.match(r.error, /long/i);
  });

  test('rejects control characters', () => {
    const r = validateCityInput('Test\u0000City');
    assert.equal(r.ok, false);
  });
});
