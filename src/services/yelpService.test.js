const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { createYelpService, DEFAULT_RADIUS_METERS } = require('./yelpService');

function mockRequest(handlers) {
  return async (config) => {
    const key = `${config.method} ${config.url}`;
    const handler = handlers[key] || handlers.default;
    if (!handler) {
      throw new Error(`No mock handler for ${key}`);
    }
    return handler(config);
  };
}

describe('createYelpService', () => {
  test('geocodeCity returns region.center from Yelp search', async () => {
    const request = mockRequest({
      default: async () => ({
        status: 200,
        data: {
          region: { center: { latitude: 41.8781, longitude: -87.6298 } },
          businesses: [],
        },
      }),
    });

    const { geocodeCity } = createYelpService({
      apiKey: 'test-key',
      request,
    });

    const coords = await geocodeCity('Chicago, IL');
    assert.deepEqual(coords, { latitude: 41.8781, longitude: -87.6298 });
  });

  test('geocodeCity falls back to first business coordinates when region missing', async () => {
    const request = mockRequest({
      default: async () => ({
        status: 200,
        data: {
          businesses: [
            {
              id: 'x',
              name: 'Spot',
              coordinates: { latitude: 10, longitude: 20 },
            },
          ],
        },
      }),
    });

    const { geocodeCity } = createYelpService({ apiKey: 'k', request });
    const coords = await geocodeCity('Somewhere');
    assert.deepEqual(coords, { latitude: 10, longitude: 20 });
  });

  test('geocodeCity throws 404 when no center can be derived', async () => {
    const request = mockRequest({
      default: async () => ({
        status: 200,
        data: { businesses: [] },
      }),
    });

    const { geocodeCity } = createYelpService({ apiKey: 'k', request });
    await assert.rejects(
      async () => geocodeCity('Nowhereville'),
      (err) => err.statusCode === 404
    );
  });

  test('searchRestaurants maps businesses and clamps radius', async () => {
    let seenParams;
    const request = mockRequest({
      default: async (config) => {
        seenParams = config.params;
        return {
          status: 200,
          data: {
            businesses: [
              {
                id: 'a',
                name: 'Cafe',
                rating: 4.5,
                image_url: 'https://example.com/cafe.jpg',
                location: { display_address: ['1 Main St', 'Chicago, IL'] },
                coordinates: { latitude: 41.88, longitude: -87.63 },
              },
            ],
          },
        };
      },
    });

    const { searchRestaurants } = createYelpService({ apiKey: 'k', request });
    const rows = await searchRestaurants(41.88, -87.63, 999_999);

    assert.equal(seenParams.categories, 'restaurants');
    assert.equal(seenParams.limit, 50);
    assert.equal(seenParams.radius, 40_000);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].name, 'Cafe');
    assert.equal(rows[0].rating, 4.5);
    assert.equal(rows[0].address, '1 Main St, Chicago, IL');
    assert.equal(rows[0].imageUrl, 'https://example.com/cafe.jpg');
    assert.deepEqual(rows[0].coordinates, { latitude: 41.88, longitude: -87.63 });
  });

  test('maps Yelp 401 to Error with statusCode 401', async () => {
    const request = mockRequest({
      default: async () => ({
        status: 401,
        data: { error: { description: 'Unauthorized' } },
      }),
    });

    const { geocodeCity } = createYelpService({ apiKey: 'bad', request });
    await assert.rejects(
      async () => geocodeCity('Chicago'),
      (err) => err.statusCode === 401 && /key|Unauthorized|Yelp/i.test(err.message)
    );
  });

  test('maps Yelp 429 to Error with statusCode 429', async () => {
    const request = mockRequest({
      default: async () => ({
        status: 429,
        data: { error: { description: 'Too many requests' } },
      }),
    });

    const { geocodeCity } = createYelpService({ apiKey: 'k', request });
    await assert.rejects(
      async () => geocodeCity('Chicago'),
      (err) => err.statusCode === 429
    );
  });

  test('maps Yelp 500 to Error with statusCode 502', async () => {
    const request = mockRequest({
      default: async () => ({
        status: 500,
        data: {},
      }),
    });

    const { geocodeCity } = createYelpService({ apiKey: 'k', request });
    await assert.rejects(
      async () => geocodeCity('Chicago'),
      (err) => err.statusCode === 502
    );
  });

  test('retries once on Yelp 429 and succeeds', async () => {
    let calls = 0;
    const request = mockRequest({
      default: async () => {
        calls += 1;
        if (calls === 1) {
          return {
            status: 429,
            data: { error: { description: 'Too many requests' } },
          };
        }
        return {
          status: 200,
          data: {
            region: { center: { latitude: 41.88, longitude: -87.63 } },
            businesses: [],
          },
        };
      },
    });

    const { geocodeCity } = createYelpService({ apiKey: 'k', request });
    const coords = await geocodeCity('Chicago');
    assert.deepEqual(coords, { latitude: 41.88, longitude: -87.63 });
    assert.equal(calls, 2);
  });

  test('retries once on timeout and succeeds', async () => {
    let calls = 0;
    const request = mockRequest({
      default: async () => {
        calls += 1;
        if (calls === 1) {
          const err = new Error('timed out');
          err.code = 'ECONNABORTED';
          throw err;
        }
        return {
          status: 200,
          data: {
            region: { center: { latitude: 1, longitude: 2 } },
            businesses: [],
          },
        };
      },
    });

    const { geocodeCity } = createYelpService({ apiKey: 'k', request });
    const coords = await geocodeCity('Retry City');
    assert.deepEqual(coords, { latitude: 1, longitude: 2 });
    assert.equal(calls, 2);
  });

  test('missing API key yields 500 before network', async () => {
    const { geocodeCity } = createYelpService({
      apiKey: '',
      request: async () => ({ status: 200, data: {} }),
    });
    await assert.rejects(
      async () => geocodeCity('Chicago'),
      (err) => err.statusCode === 500
    );
  });

  test('fetchRestaurantsForCity chains geocode and search', async () => {
    const calls = [];
    const request = async (config) => {
      calls.push(config.params);
      if (config.params?.location) {
        return {
          status: 200,
          data: {
            region: { center: { latitude: 1, longitude: 2 } },
            businesses: [],
          },
        };
      }
      return {
        status: 200,
        data: {
          businesses: [
            {
              id: 'b',
              name: 'Diner',
              rating: 4,
              location: { display_address: ['9 Elm'] },
              coordinates: { latitude: 1.01, longitude: 2.01 },
            },
          ],
        },
      };
    };

    const { fetchRestaurantsForCity } = createYelpService({ apiKey: 'k', request });
    const result = await fetchRestaurantsForCity('Test City');

    assert.deepEqual(result.coordinates, { latitude: 1, longitude: 2 });
    assert.equal(result.restaurants.length, 1);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].location, 'Test City');
    assert.equal(calls[1].latitude, 1);
    assert.equal(calls[1].longitude, 2);
    assert.equal(calls[1].radius, DEFAULT_RADIUS_METERS);
  });
});
