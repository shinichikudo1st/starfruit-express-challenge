const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../app');
const { createYelpRouter } = require('./yelp');

function neverCallYelp() {
  return {
    fetchRestaurantsForCity: async () => {
      throw new Error('Yelp should not be called for this request');
    },
  };
}

describe('GET /api/restaurants', () => {
  test('400 when city query is missing', async () => {
    const app = createApp({
      yelpRouter: createYelpRouter({ yelpService: neverCallYelp() }),
    });
    const res = await request(app).get('/api/restaurants').expect(400);
    assert.equal(res.body.success, false);
    assert.match(res.body.error, /required/i);
  });

  test('400 when city is whitespace only', async () => {
    const app = createApp({
      yelpRouter: createYelpRouter({ yelpService: neverCallYelp() }),
    });
    const res = await request(app)
      .get(`/api/restaurants?city=${encodeURIComponent('   ')}`)
      .expect(400);
    assert.equal(res.body.success, false);
  });

  test('400 when city name is too long', async () => {
    const app = createApp({
      yelpRouter: createYelpRouter({ yelpService: neverCallYelp() }),
    });
    const city = 'x'.repeat(200);
    const res = await request(app).get(`/api/restaurants?city=${encodeURIComponent(city)}`).expect(400);
    assert.equal(res.body.success, false);
    assert.match(res.body.error, /long/i);
  });

  test('200 and shaped body when Yelp succeeds', async () => {
    const yelpService = {
      fetchRestaurantsForCity: async (city) => ({
        coordinates: { latitude: 41.88, longitude: -87.63 },
        restaurants: [
          {
            id: '1',
            name: 'Test Diner',
            rating: 4.5,
            address: '1 Main St',
            imageUrl: 'https://example.com/diner.jpg',
            coordinates: { latitude: 41.88, longitude: -87.63 },
          },
        ],
      }),
    };
    const app = createApp({
      yelpRouter: createYelpRouter({ yelpService }),
    });
    const res = await request(app).get('/api/restaurants?city=Chicago').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.city, 'Chicago');
    assert.deepEqual(res.body.data.coordinates, { latitude: 41.88, longitude: -87.63 });
    assert.equal(res.body.data.restaurants.length, 1);
    assert.equal(res.body.data.restaurants[0].name, 'Test Diner');
    assert.equal(res.body.data.restaurants[0].rating, 4.5);
    assert.equal(res.body.data.restaurants[0].address, '1 Main St');
    assert.equal(res.body.data.restaurants[0].imageUrl, 'https://example.com/diner.jpg');
    assert.deepEqual(res.body.data.restaurants[0].coordinates, {
      latitude: 41.88,
      longitude: -87.63,
    });
    assert.equal(res.body.data.restaurants[0].id, undefined);
  });

  test('404 when Yelp service signals not found', async () => {
    const yelpService = {
      fetchRestaurantsForCity: async () => {
        const e = new Error('Could not locate that city.');
        e.statusCode = 404;
        throw e;
      },
    };
    const app = createApp({
      yelpRouter: createYelpRouter({ yelpService }),
    });
    const res = await request(app).get('/api/restaurants?city=Nowhere').expect(404);
    assert.equal(res.body.success, false);
    assert.match(res.body.error, /locate|city/i);
  });

  test('502 when Yelp upstream error', async () => {
    const yelpService = {
      fetchRestaurantsForCity: async () => {
        const e = new Error('Yelp is temporarily unavailable');
        e.statusCode = 502;
        throw e;
      },
    };
    const app = createApp({
      yelpRouter: createYelpRouter({ yelpService }),
    });
    const res = await request(app).get('/api/restaurants?city=Chicago').expect(502);
    assert.equal(res.body.success, false);
  });

  test('uses first city value when query repeats', async () => {
    let seenCity;
    const yelpService = {
      fetchRestaurantsForCity: async (city) => {
        seenCity = city;
        return {
          coordinates: { latitude: 0, longitude: 0 },
          restaurants: [],
        };
      },
    };
    const app = createApp({
      yelpRouter: createYelpRouter({ yelpService }),
    });
    await request(app).get('/api/restaurants?city=Austin&city=Dallas').expect(200);
    assert.equal(seenCity, 'Austin');
  });
});
