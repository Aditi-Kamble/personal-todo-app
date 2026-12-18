const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const requireAuth = require('./middleware/auth');

const app = express();

app.use(helmet());
// Allow the configured frontend URL, plus any localhost port while developing
app.use(
  cors({
    origin: (origin, cb) => {
      const allowed = process.env.CLIENT_URL;
      if (!origin || origin === allowed || /^http:\/\/localhost:\d+$/.test(origin)) {
        return cb(null, true);
      }
      cb(new Error('Not allowed by CORS'));
    },
  })
);
app.use(express.json({ limit: '50kb' }));

// Slow down password-guessing on register/login
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 50,
  message: { message: 'Too many attempts. Try again in a few minutes.' },
});

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authLimiter, require('./routes/auth'));
// Every route below needs a valid token, and task routes also scope by owner.
app.use('/api/tasks', requireAuth, require('./routes/tasks'));
app.use('/api/profile', requireAuth, require('./routes/profile'));

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

module.exports = app;
