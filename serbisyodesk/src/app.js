const path = require('node:path');
const express = require('express');
const cors = require('cors');

const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { API_PREFIX } = require('./config');

function createApp() {
  const app = express();

  // Lets the demo page and Postman call the API from anywhere.
  app.use(cors());

  app.use(express.json({ limit: '100kb' }));

  // The small demo client used in the video.
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.use(API_PREFIX, routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
