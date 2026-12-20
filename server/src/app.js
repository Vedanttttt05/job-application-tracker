const express = require('express');
const cors = require('cors');
const env = require('./config/env');

const app = express();

app.use(cors({ origin: env.clientOrigin }));
app.use(express.json());

// Placeholder until the route modules are added in later tasks.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Error handlers (notFound, errorHandler) are registered here in a later task.

module.exports = app;
