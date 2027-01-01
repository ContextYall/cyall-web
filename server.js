'use strict';

// Entry point. GoDaddy Node.js Hosting runs `npm start` and sets PORT.
const { createServer } = require('./src/app');

const port = Number(process.env.PORT) || 3000;
const server = createServer();

server.listen(port, '0.0.0.0', () => console.log(`cyall-web listening on ${port}`));

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
