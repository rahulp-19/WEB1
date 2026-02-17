const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const cron = require('node-cron');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4000;
const REPORT_HOUR = process.env.REPORT_HOUR || '22';
const REPORT_MINUTE = process.env.REPORT_MINUTE || '00';

const dataDir = path.join(__dirname, 'data');
const dataFile = path.join(dataDir, 'analytics.json');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(dataFile)) fs.writeFileSync(dataFile, JSON.stringify({ days: {} }, null, 2));

app.use(cors());
app.use(express.json());

function readData() {
  return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
}

function writeData(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

function getDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

app.post('/track', (req, res) => {
  const { visitorId, path: pagePath } = req.body || {};
  if (!visitorId || !pagePath) {
    return res.status(400).json({ ok: false, message: 'visitorId and path are required' });
  }

  const db = readData();
  const day = getDateKey();
  if (!db.days[day]) db.days[day] = { visitors: [], pageViews: {} };

  if (!db.days[day].visitors.includes(visitorId)) db.days[day].visitors.push(visitorId);
  db.days[day].pageViews[pagePath] = (db.days[day].pageViews[pagePath] || 0) + 1;

  writeData(db);
  return res.json({ ok: true });
});

app.get('/analytics/today', (req, res) => {
  const db = readData();
  const day = getDateKey();
  const record = db.days[day] || { visitors: [], pageViews: {} };
  const top = Object.entries(record.pageViews).sort((a, b) => b[1] - a[1])[0];

  res.json({
    date: day,
    totalVisitors: record.visitors.length,
    pageViews: Object.values(record.pageViews).reduce((sum, value) => sum + value, 0),
    topVisitedPage: top ? top[0] : 'N/A'
  });
});

async function sendDailyReport() {
  const targetDate = getDateKey(new Date(Date.now() - 24 * 60 * 60 * 1000));
  const db = readData();
  const record = db.days[targetDate] || { visitors: [], pageViews: {} };
  const pageEntries = Object.entries(record.pageViews);
  const top = pageEntries.sort((a, b) => b[1] - a[1])[0];

  const totalVisitors = record.visitors.length;
  const pageViews = pageEntries.reduce((sum, [, views]) => sum + views, 0);
  const topVisitedPage = top ? `${top[0]} (${top[1]} views)` : 'N/A';

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  const html = `
    <h2>Daily Website Analytics Report</h2>
    <p><strong>Date:</strong> ${targetDate}</p>
    <p><strong>Total visitors:</strong> ${totalVisitors}</p>
    <p><strong>Page views:</strong> ${pageViews}</p>
    <p><strong>Top visited page:</strong> ${topVisitedPage}</p>
  `;

  await transporter.sendMail({
    from: process.env.REPORT_FROM,
    to: process.env.REPORT_TO,
    subject: `Daily Website Report - ${targetDate}`,
    html
  });

  console.log(`Daily report sent for ${targetDate}`);
}

cron.schedule(`${REPORT_MINUTE} ${REPORT_HOUR} * * *`, async () => {
  try {
    await sendDailyReport();
  } catch (error) {
    console.error('Failed to send daily report:', error.message);
  }
});

app.listen(PORT, () => {
  console.log(`Analytics server running on http://localhost:${PORT}`);
});
