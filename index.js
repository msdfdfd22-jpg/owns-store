require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const helmet = require('helmet');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const db = require('./db');

const required = ['JWT_SECRET', 'ADMIN_USERNAME', 'ADMIN_PASSWORD'];
const missing = required.filter(k => !process.env[k] || process.env[k].startsWith('CHANGE_') || process.env[k].startsWith('SET_'));
if (missing.length) {
  console.error('Missing environment settings: ' + missing.join(', '));
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
if (process.env.ADMIN_PASSWORD.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');

const adminUsername = process.env.ADMIN_USERNAME.trim().toLowerCase();
if (!/^[a-z0-9_]{3,24}$/.test(adminUsername)) throw new Error('ADMIN_USERNAME must be 3-24 characters: a-z, 0-9, underscore');
const adminHash = bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12);
const adminRow = db.prepare('SELECT id FROM users WHERE username = ?').get(adminUsername);
if (!adminRow) {
  db.prepare('INSERT INTO users (username, password_hash, role, created_at) VALUES (?, ?, ?, ?)')
    .run(adminUsername, adminHash, 'admin', new Date().toISOString());
} else {
  db.prepare("UPDATE users SET role = 'admin', password_hash = ? WHERE username = ?").run(adminHash, adminUsername);
}

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowed = ['https://msdfdfd22-jpg.github.io', 'http://localhost:5500', 'http://127.0.0.1:5500'];
  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use('/api', rateLimit({ windowMs: 60_000, limit: 100, standardHeaders: true, legacyHeaders: false }));

const uploadDir = path.resolve(process.env.UPLOAD_DIR || './private-uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase())
  }),
  limits: { fileSize: (Number(process.env.MAX_RECEIPT_MB) || 6) * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.mimetype))
});

function makeToken(user) {
  return jwt.sign({ sub: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d', issuer: 'owns-store' });
}
function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) throw new Error('Missing token');
    req.user = jwt.verify(header.slice(7), process.env.JWT_SECRET, { issuer: 'owns-store' });
    next();
  } catch { res.status(401).json({ error: 'سجّل الدخول من جديد.' }); }
}
function admin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'غير مصرح لك.' });
  next();
}
function validHttps(value) {
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

app.get('/health', (_req, res) => res.json({ ok: true, service: 'OWNS Store API', auth: 'username-password' }));

// Public account registration. Admin accounts cannot be registered through this route.
app.post('/api/auth/register', rateLimit({ windowMs: 15 * 60_000, limit: 8 }), async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!/^[a-z0-9_]{3,24}$/.test(username)) return res.status(400).json({ error: 'اسم المستخدم يجب أن يكون 3-24 حرفاً إنجليزياً أو رقماً أو _.' });
  if (password.length < 8 || password.length > 72) return res.status(400).json({ error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.' });
  try {
    const hash = await bcrypt.hash(password, 12);
    const result = db.prepare('INSERT INTO users (username, password_hash, role, created_at) VALUES (?, ?, ?, ?)')
      .run(username, hash, 'user', new Date().toISOString());
    const user = { id: result.lastInsertRowid, username, role: 'user' };
    res.status(201).json({ token: makeToken(user), user: { username, role: 'user' } });
  } catch (e) {
    if (String(e.code).includes('SQLITE_CONSTRAINT')) return res.status(409).json({ error: 'اسم المستخدم مستخدم بالفعل.' });
    console.error('Register:', e.message);
    res.status(500).json({ error: 'تعذر إنشاء الحساب.' });
  }
});

app.post('/api/auth/login', rateLimit({ windowMs: 15 * 60_000, limit: 12 }), async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = db.prepare('SELECT id, username, password_hash, role FROM users WHERE username = ?').get(username);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' });
  res.json({ token: makeToken(user), user: { username: user.username, role: user.role } });
});

app.get('/api/me', auth, (req, res) => res.json({ user: { username: req.user.username, role: req.user.role } }));
app.get('/api/updates', (_req, res) => {
  const updates = db.prepare('SELECT id, product_name, description, mention_everyone, created_at, created_by FROM product_updates ORDER BY id DESC LIMIT 50').all();
  res.json({ updates });
});

app.post('/api/orders', auth, upload.single('receipt'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'ارفع إيصال التحويل أولاً.' });
  const fullName = String(req.body.full_name || req.user.username).trim();
  const plan = String(req.body.plan_name || '');
  const quantity = Math.max(1, Math.min(99, Number.parseInt(req.body.quantity, 10) || 1));
  const plans = { '1 day': { days: 1, price: 24 }, '3 days': { days: 3, price: 42 } };
  if (fullName.length < 2 || fullName.length > 100 || !plans[plan]) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: 'بيانات الطلب غير صحيحة.' });
  }
  const p = plans[plan];
  const id = crypto.randomUUID();
  db.prepare(`INSERT INTO orders (id, discord_id, discord_username, full_name, plan_name, duration_days, quantity, amount, receipt_path, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`).run(
    id, `OWNS:${req.user.sub}`, req.user.username, fullName, plan, p.days * quantity, quantity, p.price * quantity, req.file.path, new Date().toISOString()
  );
  res.status(201).json({ ok: true, order_id: id, status: 'pending' });
});

app.get('/api/me/orders', auth, (req, res) => {
  const orders = db.prepare(`SELECT id, plan_name, quantity, amount, status, license_key, download_url, youtube_url, created_at, expires_at FROM orders WHERE discord_id = ? ORDER BY created_at DESC LIMIT 30`).all(`OWNS:${req.user.sub}`);
  res.json({ orders });
});

app.get('/api/admin/orders', auth, admin, (_req, res) => {
  const orders = db.prepare(`SELECT id, discord_username AS username, full_name, plan_name, duration_days, quantity, amount, status, created_at, expires_at FROM orders ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC LIMIT 300`).all();
  res.json({ orders: orders.map(o => ({ ...o, receipt_url: `/api/admin/orders/${o.id}/receipt` })) });
});
app.get('/api/admin/orders/:id/receipt', auth, admin, (req, res) => {
  const row = db.prepare('SELECT receipt_path FROM orders WHERE id = ?').get(req.params.id);
  if (!row?.receipt_path) return res.sendStatus(404);
  const filePath = path.resolve(row.receipt_path);
  if (!filePath.startsWith(uploadDir + path.sep) || !fs.existsSync(filePath)) return res.sendStatus(404);
  res.setHeader('Cache-Control', 'private, no-store');
  res.sendFile(filePath);
});
app.post('/api/admin/orders/:id/approve', auth, admin, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.sendStatus(404);
  if (order.status !== 'pending') return res.status(409).json({ error: 'تمت معالجة الطلب مسبقاً.' });
  const license = String(req.body.license_key || '').trim();
  const download = String(req.body.download_url || '').trim();
  const youtube = String(req.body.youtube_url || '').trim();
  if (license.length < 3 || license.length > 200 || !validHttps(download) || (youtube && !validHttps(youtube))) return res.status(400).json({ error: 'أدخل مفتاحاً ورابط HTTPS صالحاً.' });
  const expires = new Date(Date.now() + order.duration_days * 86400000).toISOString();
  db.prepare(`UPDATE orders SET status='approved', license_key=?, download_url=?, youtube_url=?, expires_at=? WHERE id=? AND status='pending'`).run(license, download, youtube || null, expires, order.id);
  res.json({ ok: true, status: 'approved' });
});
app.post('/api/admin/orders/:id/reject', auth, admin, (req, res) => {
  const result = db.prepare("UPDATE orders SET status='rejected' WHERE id=? AND status='pending'").run(req.params.id);
  if (!result.changes) return res.status(409).json({ error: 'الطلب غير موجود أو تمت معالجته.' });
  res.json({ ok: true, status: 'rejected' });
});

app.post('/api/admin/updates', auth, admin, async (req, res) => {
  const product = String(req.body.product_name || '').trim();
  const description = String(req.body.description || '').trim();
  const mention = req.body.mention_everyone === true;
  if (!['Rob Run External'].includes(product)) return res.status(400).json({ error: 'المنتج غير معروف.' });
  if (description.length < 3 || description.length > 2000) return res.status(400).json({ error: 'اكتب وصفاً بين 3 و2000 حرف.' });
  const createdAt = new Date().toISOString();
  const result = db.prepare('INSERT INTO product_updates (product_name, description, mention_everyone, webhook_sent, created_at, created_by) VALUES (?, ?, ?, 0, ?, ?)')
    .run(product, description, mention ? 1 : 0, createdAt, req.user.username);
  let webhookSent = false;
  const webhook = process.env.DISCORD_WEBHOOK_URL;
  if (webhook) {
    try {
      const payload = {
        content: mention ? '@everyone' : undefined,
        embeds: [{ title: `تحديث جديد: ${product}`, description, color: 5793266, footer: { text: `OWNS • بواسطة ${req.user.username}` }, timestamp: createdAt }],
        allowed_mentions: { parse: mention ? ['everyone'] : [] }
      };
      const response = await fetch(webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      webhookSent = response.ok;
      if (!response.ok) console.error('Discord webhook failed:', response.status);
    } catch (e) { console.error('Discord webhook error:', e.message); }
  }
  db.prepare('UPDATE product_updates SET webhook_sent=? WHERE id=?').run(webhookSent ? 1 : 0, result.lastInsertRowid);
  res.status(201).json({ ok: true, id: result.lastInsertRowid, webhook_sent: webhookSent, message: webhookSent ? 'نُشر التحديث في الموقع وديسكورد.' : 'نُشر التحديث في الموقع. لم يتم إرسال Discord؛ تحقق من Webhook.' });
});

app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.use((err, _req, res, _next) => {
  console.error('Request error:', err.message);
  res.status(400).json({ error: err.message || 'Bad request' });
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`OWNS API listening on ${port}`));
process.on('SIGINT', () => { db.close(); process.exit(0); });
process.on('SIGTERM', () => { db.close(); process.exit(0); });
