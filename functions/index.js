const { onRequest } = require('firebase-functions/v2/https');
const { app } = require('./server.cjs');

exports.api = onRequest(
  {
    region: 'us-central1',
    memory: '512MiB',
    timeoutSeconds: 60,
    cors: true
  },
  app
);
