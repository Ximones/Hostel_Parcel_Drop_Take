import express from 'express';
import cors from 'cors';
import { parcelsRouter } from './routes/parcels.js';
import { residentsRouter } from './routes/residents.js';
import { slotsRouter } from './routes/slots.js';
import { notificationsRouter } from './routes/notifications.js';
import { statsRouter } from './routes/stats.js';
import { initializeDatabase } from './db/database.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Database & Schema
initializeDatabase();

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Root API Directory
app.get('/', (_req, res) => {
  res.json({
    service: 'Hostel Parcel Management System API',
    status: 'online',
    frontend: 'http://localhost:3000',
    documentation: 'See README.md for complete REST endpoint documentation',
    endpoints: {
      health: 'GET /api/health',
      parcels: 'GET /api/parcels',
      intake: 'POST /api/parcels/intake',
      verify: 'POST /api/parcels/verify',
      handover: 'POST /api/parcels/handover',
      pickupPass: 'GET /api/parcels/pass/:token',
      residents: 'GET /api/residents',
      slots: 'GET /api/slots',
      notifications: 'GET /api/notifications',
      stats: 'GET /api/stats'
    }
  });
});

// Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    service: 'Hostel Parcel Management System API',
    timestamp: new Date().toISOString()
  });
});

// Mount Routes
app.use('/api/parcels', parcelsRouter);
app.use('/api/residents', residentsRouter);
app.use('/api/slots', slotsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/stats', statsRouter);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Hostel Parcel Server running at http://localhost:${PORT}`);
});

export default app;
