const express = require('express');
const mongoose = require('mongoose');
const cron = require('node-cron');
const fetcher = require('./services/fetcher');
const cors = require('cors');
const mockFeeds = require('./mockFeeds');
const ImportLog = require('./models/importLog');
const Job = require('./models/job');
const { eventEmitter } = require('./worker/worker');

require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));

// mount mock feed endpoints under /mock when enabled via USE_MOCK_FEEDS
if (process.env.USE_MOCK_FEEDS === 'true') {
  app.use('/mock', mockFeeds);
  console.log('Mock feeds enabled at /mock/feed1 and /mock/feed2');
}

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/job_importer';

mongoose.connect(MONGO_URI).then(() => console.log('MongoDB connected'))
  .catch(err => console.error('Mongo connect error', err));

// simple health route
app.get('/health', (req, res) => res.json({ ok: true }));

// endpoint to trigger a fetch manually
app.post('/fetch', async (req, res) => {
  try {
    const result = await fetcher.runOnce();
    res.json({ ok: true, result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// API for admin UI: list import logs
app.get('/api/imports', async (req, res) => {
  try {
    const logs = await ImportLog.find().sort({ timestamp: -1 }).limit(200);
    res.json(logs);
  } catch (err) {
    console.error('Failed to load import logs', err);
    res.status(500).json({ error: 'failed to load import logs' });
  }
});

// API for jobs listing with search and pagination
app.get('/api/jobs', async (req, res) => {
  try {
    console.log('Fetching jobs from database...');
    const page = parseInt(req.query.page || '1');
    const pageSize = parseInt(req.query.pageSize || '20');
    const search = req.query.search || '';
    
    let query = {};
    if (search) {
      query = {
        $or: [
          { title: { $regex: search, $options: 'i' } },
          { company: { $regex: search, $options: 'i' } },
          { location: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ]
      };
    }
    
    console.log('Query:', JSON.stringify(query));
    
    const total = await Job.countDocuments(query);
    console.log('Total jobs in database:', total);
    
    const jobs = await Job.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .select('title company location url createdAt');
    
    console.log('Found jobs:', jobs.length);

    res.json({
      jobs,
      page,
      pageSize,
      total,
      hasMore: (page * pageSize) < total
    });
  } catch (err) {
    console.error('Failed to load jobs', err);
    res.status(500).json({ error: 'failed to load jobs' });
  }
});

// Server-Sent Events endpoint for real-time import updates.
const sseClients = new Set();

// Set up event handling using in-memory event emitter
eventEmitter.on('import_updates', (message) => {
  // forward to all connected SSE clients
  for (const res of sseClients) {
    try {
      res.write(`data: ${message}\n\n`);
    } catch (e) {
      // ignore broken connections
    }
  }
});

app.get('/sse/imports', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders && res.flushHeaders();
  res.write('\n');
  sseClients.add(res);
  req.on('close', () => {
    sseClients.delete(res);
  });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Server listening on ${port}`);
});

// schedule hourly fetch
cron.schedule('0 * * * *', async () => {
  console.log('Scheduled fetch starting...');
  try { await fetcher.runOnce(); } catch (e) { console.error('Scheduled fetch failed', e); }
});

