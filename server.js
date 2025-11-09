/**
 * Minimal educational proxy server with simple password auth.
 * Password (demo): max2025
 *
 * For deployment instructions, see README.
 */
const express = require('express');
const fetch = require('node-fetch');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const dns = require('dns').promises;
const net = require('net');
const { URL } = require('url');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.set('trust proxy', 1);

app.use(session({
  name: 'edu-proxy-sid',
  secret: process.env.SESSION_SECRET || 'change_this_secret_in_prod',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000
  }
}));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

const DEMO_PASSWORD = process.env.PROXY_PASSWORD || 'max2025';

function isIPPrivate(ip) {
  if (!net.isIP(ip)) return false;
  if (net.isIP(ip) === 4) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    return false;
  }
  if (net.isIP(ip) === 6) {
    if (ip === '::1') return true;
    if (ip.toLowerCase().startsWith('fc') || ip.toLowerCase().startsWith('fd')) return true;
    if (ip.toLowerCase().startsWith('fe80')) return true;
    return false;
  }
  return false;
}

async function resolveAndCheckPrivate(hostname) {
  try {
    if (net.isIP(hostname)) {
      return isIPPrivate(hostname);
    }
    const recordsA = await dns.resolve(hostname, 'A').catch(() => []);
    const recordsAAAA = await dns.resolve(hostname, 'AAAA').catch(() => []);
    const all = recordsA.concat(recordsAAAA);
    if (all.length === 0) return false;
    for (const ip of all) {
      if (isIPPrivate(ip)) return true;
    }
    return false;
  } catch (e) {
    return true;
  }
}

function validateHttpUrl(input) {
  let url;
  try {
    url = new URL(input);
  } catch (e) { return null; }
  if (!['http:', 'https:'].includes(url.protocol)) return null;
  return url;
}

function requireAuth(req, res, next) {
  if (req.session && req.session.authenticated) return next();
  if (req.headers.accept && req.headers.accept.indexOf('application/json') !== -1) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  return res.redirect('/login');
}

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.post('/login', (req, res) => {
  const password = (req.body && req.body.password) ? String(req.body.password) : '';
  if (password === DEMO_PASSWORD) {
    req.session.authenticated = true;
    return res.json({ ok: true });
  } else {
    return res.status(401).json({ error: 'Invalid password' });
  }
});

app.post('/logout', (req, res) => {
  req.session.destroy(err => {
    res.clearCookie('edu-proxy-sid');
    res.json({ ok: true });
  });
});

app.use((req, res, next) => {
  if (req.path.startsWith('/login') || req.path.startsWith('/public-login-assets')) return next();
  return requireAuth(req, res, next);
});
app.use(express.static(path.join(__dirname, 'public')));

app.get('/proxy', async (req, res) => {
  const raw = req.query.url;
  if (!raw) return res.status(400).json({ error: 'Missing url parameter' });
  const url = validateHttpUrl(raw);
  if (!url) return res.status(400).json({ error: 'Invalid URL' });
  const host = url.hostname;
  const isPrivate = await resolveAndCheckPrivate(host);
  if (isPrivate) return res.status(403).json({ error: 'Blocked: private/local addresses are not allowed' });
  if (host === 'localhost' || host === '127.0.0.1') return res.status(403).json({ error: 'Blocked host' });

  try {
    const upstreamResp = await fetch(url.toString(), {
      method: 'GET',
      headers: { 'User-Agent': 'SimpleEducationalProxy/1.0 (+local)', 'Accept': '*/*' },
      redirect: 'follow',
    });
    const contentType = upstreamResp.headers.get('content-type') || 'application/octet-stream';
    res.set('Content-Type', contentType);
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    res.set('Referrer-Policy', 'no-referrer');
    upstreamResp.body.pipe(res);
  } catch (err) {
    console.error('Fetch error:', err && err.message);
    res.status(502).json({ error: 'Upstream fetch failed', details: err && err.message });
  }
});

app.get('/info', (req, res) => {
  res.json({ name: 'Simple Educational Proxy (protected)', notice: 'For learning only.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Proxy running on http://localhost:${PORT}`));
