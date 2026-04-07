require('dotenv').config();
const path = require('path');
const compression = require('compression');
const express = require('express');
const helmet = require('helmet');

/**
 * @param {object} [options]
 * @param {import('express').Router} [options.yelpRouter] — inject for tests
 */
function createApp(options = {}) {
  const app = express();
  const isProduction = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');

  if (isProduction) {
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
    })
  );
  app.use(compression());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  const yelpRouter = options.yelpRouter ?? require('./routes/yelp');
  app.use('/api', yelpRouter);

  app.use(express.static(path.join(__dirname, '../public')));

  app.use((_req, res) => {
    res.status(404).json({ success: false, error: 'Not found' });
  });

  app.use((err, _req, res, _next) => {
    const status = Number(err.statusCode || err.status) || 500;
    const body = {
      success: false,
      error:
        status === 500 && isProduction
          ? 'Something went wrong'
          : err.message || 'Request failed',
    };
    res.status(status).json(body);
  });

  return app;
}

module.exports = { createApp };
