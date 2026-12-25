const express = require('express');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const app = express();
const port = process.env.PORT || 5001;
const authSecret = process.env.AUTH_SECRET || 'fallback_secret_for_development_purposes';
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false });

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'OK', service: 'notifications', database: 'postgres' });
  } catch (error) {
    res.status(503).json({ status: 'unavailable', service: 'notifications', error: error.message });
  }
});

app.get('/notifications', async (req, res) => {
  const bearer = req.headers.authorization?.match(/^Bearer\s+(.+)$/i);
  if (!bearer) return res.status(401).json({ message: 'Authentication required' });
  let userId;
  try {
    userId = jwt.verify(bearer[1], authSecret).id;
  } catch {
    return res.status(401).json({ message: 'Invalid session' });
  }
  if (typeof userId !== 'string' || userId.length > 64) return res.status(401).json({ message: 'Invalid session' });
  try {
    const result = await pool.query(
      'SELECT id, type, title, content, "read", "createdAt" FROM "Notifications" WHERE "userId" = $1 ORDER BY "createdAt" DESC LIMIT 100',
      [userId],
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Notification query failed:', error.message);
    res.status(500).json({ message: 'Could not retrieve notifications' });
  }
});

app.listen(port, () => console.log(`Notification service listening on ${port}`));
