const express = require('express');
const { createYelpService } = require('../services/yelpService');
const { validateCityInput } = require('../utils/validator');

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function pickCityQuery(query) {
  const raw = query.city;
  if (Array.isArray(raw)) return raw[0];
  return raw;
}

function createYelpRouter(deps = {}) {
  const yelp = deps.yelpService ?? createYelpService();
  const router = express.Router();

  router.get(
    '/restaurants',
    asyncHandler(async (req, res) => {
      const validation = validateCityInput(pickCityQuery(req.query));
      if (!validation.ok) {
        const err = new Error(validation.error);
        err.statusCode = 400;
        throw err;
      }

      const { city } = validation;
      const { coordinates, restaurants } = await yelp.fetchRestaurantsForCity(city);

      res.json({
        success: true,
        data: {
          city,
          coordinates,
          restaurants: restaurants.map((r) => ({
            name: r.name,
            rating: r.rating,
            address: r.address,
            imageUrl: r.imageUrl,
            coordinates: r.coordinates,
          })),
        },
      });
    })
  );

  return router;
}

const router = createYelpRouter();
module.exports = router;
module.exports.createYelpRouter = createYelpRouter;
