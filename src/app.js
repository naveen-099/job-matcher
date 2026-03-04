require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');
const profileRoutes = require('./routes/profile.routes');
const { startCron } = require('./cron/daily.cron');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

// Routes
app.use('/api/profile', profileRoutes);

// Health check
app.get('/health', (req, res) => res.json({ success: true, message: '🚀 Job Matcher API running' }));

// Error handler
app.use((err, req, res, next) => {
  if (err.message === 'PDF only') return res.status(400).json({ success: false, message: 'Only PDF files allowed' });
  res.status(500).json({ success: false, message: err.message });
});

async function start() {
  await connectDB();
  startCron(); // Start daily cron at 8am IST
  app.listen(PORT, () => {
    console.log(`\n🚀 Job Matcher Backend running on http://localhost:${PORT}`);
    console.log(`📡 API Endpoints:`);
    console.log(`   POST   /api/profile/upload`);
    console.log(`   GET    /api/profile/:email/matches`);
    console.log(`   PATCH  /api/profile/:email/matches/:id/status`);
    console.log(`   POST   /api/profile/:email/run-now`);
  });
}

start();
