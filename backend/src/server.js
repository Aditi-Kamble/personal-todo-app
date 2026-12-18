require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');

const { MONGO_URI, JWT_SECRET, PORT = 5000 } = process.env;

// Open the port first so the host can detect the service, then connect to the database.
app.listen(PORT, '0.0.0.0', () => console.log(`API running on port ${PORT}`));

if (!MONGO_URI || !JWT_SECRET) {
  console.error('Missing MONGO_URI or JWT_SECRET environment variable.');
} else {
  mongoose
    .connect(MONGO_URI, { serverSelectionTimeoutMS: 15000 })
    .then(() => console.log('MongoDB connected'))
    .catch((err) => console.error('MongoDB connection failed:', err.message));
}