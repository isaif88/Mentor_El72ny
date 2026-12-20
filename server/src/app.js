import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { generalLimiter } from './middleware/rateLimit.js';
import authRoutes from './routes/auth.routes.js';
import learnerRoutes from './routes/learner.routes.js';
import topicRoutes from './routes/topic.routes.js';
import helpRequestRoutes from './routes/helpRequest.routes.js';
import adminRoutes from './routes/admin.routes.js';
import mentorRoutes from './routes/mentor.routes.js';
import settingsRoutes from './routes/settings.routes.js';
import upsolveRoutes from './routes/upsolve.routes.js';
import resourceRoutes from './routes/resource.routes.js';
import codeforcesRoutes from './routes/codeforces.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import inboxRoutes from './routes/inbox.routes.js';
import assessmentRoutes from './routes/assessment.routes.js';
import userRoutes from './routes/user.routes.js';
import codeReviewRoutes from './routes/codeReview.routes.js';

const app = express();

app.disable('x-powered-by');
if (process.env.TRUST_PROXY !== undefined) {
  const tp = process.env.TRUST_PROXY;
  app.set('trust proxy', tp === 'true' ? true : tp === 'false' ? false : Number(tp) || tp);
}

const rawOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = new Set(rawOrigins);
for (const origin of rawOrigins) {
  try {
    const u = new URL(origin);
    if (u.hostname.startsWith('www.')) {
      allowedOrigins.add(`${u.protocol}//${u.hostname.slice(4)}${u.port ? `:${u.port}` : ''}`);
    } else if (u.hostname !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)) {
      allowedOrigins.add(`${u.protocol}//www.${u.hostname}${u.port ? `:${u.port}` : ''}`);
    }
  } catch {
  }
}

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use('/api/users/me/profile', express.json({ limit: '4mb' }));
app.use(express.json({ limit: '100kb' }));
app.use('/api', generalLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/learners', learnerRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/help-requests', helpRequestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/mentors', mentorRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/upsolve', upsolveRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/codeforces', codeforcesRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/conversations', inboxRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/code-reviews', codeReviewRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
