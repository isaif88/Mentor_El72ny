import 'dotenv/config';
import http from 'http';
import app from './app.js';
import { prisma } from './utils/prisma.js';
import { initSocket } from './sockets/index.js';
import { assertJwtSecret } from './utils/jwt.js';

assertJwtSecret();

const port = Number(process.env.PORT) || 4000;
const server = http.createServer(app);
initSocket(server);

server.listen(port, () => {
  console.log(`MentorLoop backend listening on port ${port}`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
