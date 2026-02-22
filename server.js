const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// ─── Persistent JSON store ────────────────────────────────────────────────────
const DB_PATH = path.join(__dirname, 'data', 'db.json');

function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    // If file is missing or corrupt, return clean defaults
    return {
      waitlist: [],
      stats: { users: 12847, wearables: 120, dataSyncs: 4200000 }
    };
  }
}

function writeDB(data) {
  // Ensure data/ directory exists
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// Validate / seed the file on startup
if (!fs.existsSync(DB_PATH)) {
  writeDB({ waitlist: [], stats: { users: 12847, wearables: 120, dataSyncs: 4200000 } });
  console.log('📁 Created fresh data/db.json');
} else {
  console.log(`📂 Loaded data/db.json — ${readDB().waitlist.length} waitlist entry/entries found`);
}

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── API Routes ───────────────────────────────────────────────────────────────

// GET /api/stats
app.get('/api/stats', (req, res) => {
  const { stats } = readDB();
  res.json({
    success: true,
    data: {
      users: stats.users + Math.floor(Math.random() * 5),
      wearables: stats.wearables,
      dataSyncs: stats.dataSyncs + Math.floor(Math.random() * 1000),
    }
  });
});

// GET /api/features
app.get('/api/features', (req, res) => {
  res.json({
    success: true,
    data: [
      {
        id: 1, icon: '💤', title: 'Sleep Intelligence',
        description: 'Deep, REM, and Light sleep breakdown with personalized recovery scores and circadian rhythm coaching.'
      },
      {
        id: 2, icon: '❤️', title: 'Resting Heart Rate',
        description: 'Track your RHR trends over time and get alerts when anomalies are detected — before symptoms appear.'
      },
      {
        id: 3, icon: '🫁', title: 'VO₂ Max Tracking',
        description: 'Measure your cardiorespiratory fitness and watch it improve as you train smarter, not harder.'
      },
      {
        id: 4, icon: '⌚', title: 'Universal Wearable Sync',
        description: 'Connect with 120+ wearables — Apple Watch, Galaxy Watch, Fitbit, Garmin, Mi Band, and more.'
      },
      {
        id: 5, icon: '🧠', title: 'AI Health Insights',
        description: 'Powered by Indian health data, giving you insights refined for your body, your climate, your lifestyle.'
      },
      {
        id: 6, icon: '🇮🇳', title: 'Made for India',
        description: 'Built with Indian climate, diet, and lifestyles in mind. Your data. Your context. Your health.'
      },
    ]
  });
});

// GET /api/wearables
app.get('/api/wearables', (req, res) => {
  res.json({
    success: true,
    data: [
      'Apple Watch', 'Samsung Galaxy Watch', 'Fitbit', 'Garmin', 'Mi Band',
      'Noise Smart', 'boAt Wave', 'Amazfit', 'Polar', 'Withings',
      'Fossil', 'WHOOP', 'Oura Ring', 'Pixel Watch', 'Realme Watch',
      'OnePlus Watch', 'Huawei Watch', 'Xiaomi Smart Band', 'Coros Pace',
      'Suunto 9', 'Wahoo Elemnt', 'TicWatch Pro',
    ]
  });
});

// POST /api/waitlist
app.post('/api/waitlist', (req, res) => {
  const { email, name, platform } = req.body;

  if (!email || !email.includes('@')) {
    return res.status(400).json({ success: false, message: 'A valid email address is required.' });
  }

  const db = readDB();

  // Duplicate check
  if (db.waitlist.find(e => e.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ success: false, message: 'You\'re already on the waitlist!' });
  }

  const entry = {
    id: db.waitlist.length + 1,
    name: (name || 'Anonymous').trim(),
    email: email.trim().toLowerCase(),
    platform: platform || 'Both',
    joinedAt: new Date().toISOString(),
  };

  db.waitlist.push(entry);
  db.stats.users += 1;

  writeDB(db);   // ← persists to disk

  console.log(`✅ Waitlist [#${entry.id}] ${entry.name} <${entry.email}> (${entry.platform})`);

  return res.status(201).json({
    success: true,
    message: `You're #${entry.id} on the Haul waitlist! We'll notify you on launch day.`,
    position: entry.id,
  });
});

// GET /api/waitlist — view all entries (admin use)
app.get('/api/waitlist', (req, res) => {
  const { waitlist } = readDB();
  res.json({ success: true, count: waitlist.length, data: waitlist });
});

// GET /api/waitlist/count
app.get('/api/waitlist/count', (req, res) => {
  const { waitlist } = readDB();
  res.json({ success: true, count: waitlist.length });
});

// ─── Catch-all → serve frontend ───────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🏋️  Haul backend running at http://localhost:${PORT}`);
  console.log(`📡 API available at http://localhost:${PORT}/api`);
  console.log(`💾 Data stored at: ${DB_PATH}\n`);
});
