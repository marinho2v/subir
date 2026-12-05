import express from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Pool } from 'pg';

const app = express();
const port = Number(process.env.PORT || 3001);
const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error('JWT_SECRET is required');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const tables = {
  hero: ['title', 'subtitle', 'portfolio_button_text', 'resume_button_text', 'resume_url', 'background_image'],
  services: ['title', 'description', 'icon_url', 'order_index'],
  projects: ['slug', 'name', 'description', 'long_description', 'image_url', 'gallery_images', 'link', 'featured', 'order_index', 'technologies', 'features', 'category', 'year', 'client'],
  about: ['title', 'content', 'profile_image'],
  experience: ['company', 'position', 'period', 'description', 'order_index'],
  stats: ['label', 'value', 'order_index'],
  tools: ['name', 'icon_url', 'order_index'],
  process: ['step_name', 'description', 'order_index'],
  contact: ['title', 'subtitle', 'email', 'whatsapp_link', 'instagram'],
  settings: ['footer_text', 'instagram_url', 'whatsapp_url', 'github_url', 'email'],
  messages: ['name', 'email', 'phone', 'message', 'read'],
};

const publicReadTables = new Set([
  'hero',
  'services',
  'projects',
  'about',
  'experience',
  'stats',
  'tools',
  'process',
  'contact',
  'settings',
]);

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

function signUser(user) {
  return jwt.sign({ sub: user.id, email: user.email }, jwtSecret, { expiresIn: '7d' });
}

function getToken(req) {
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) return auth.slice(7);
  return req.cookies?.replymesh_session;
}

async function optionalAuth(req, _res, next) {
  const token = getToken(req);
  if (!token) return next();
  try {
    req.user = jwt.verify(token, jwtSecret);
  } catch {
    req.user = null;
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: { message: 'Não autenticado' } });
  }
  next();
}

function assertTable(table) {
  if (!tables[table]) {
    const error = new Error('Tabela não permitida');
    error.statusCode = 404;
    throw error;
  }
}

function pickAllowed(table, body) {
  const allowed = tables[table];
  return Object.fromEntries(
    Object.entries(body).filter(([key]) => allowed.includes(key))
  );
}

function parseFilters(raw) {
  if (!raw) return [];
  try {
    const filters = JSON.parse(raw);
    return Array.isArray(filters) ? filters : [];
  } catch {
    return [];
  }
}

function cookieOptions(req) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

app.use(optionalAuth);

app.get('/api/health', async (_req, res) => {
  await pool.query('select 1');
  res.json({ ok: true });
});

app.post('/api/auth/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  const { rows } = await pool.query('select id, email, password_hash from admin_users where lower(email) = $1', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: { message: 'E-mail ou senha inválidos' } });
  }

  const token = signUser(user);
  res.cookie('replymesh_session', token, cookieOptions(req));
  res.json({
    user: { id: user.id, email: user.email },
    session: { access_token: token, user: { id: user.id, email: user.email } },
  });
});

app.get('/api/auth/session', (req, res) => {
  if (!req.user) return res.json({ user: null, session: null });
  res.json({
    user: { id: req.user.sub, email: req.user.email },
    session: { user: { id: req.user.sub, email: req.user.email } },
  });
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('replymesh_session', { path: '/' });
  res.json({ ok: true });
});

app.get('/api/data/:table', async (req, res) => {
  const table = req.params.table;
  assertTable(table);

  if (!publicReadTables.has(table) && !req.user) {
    return res.status(401).json({ error: { message: 'Não autenticado' } });
  }

  const filters = parseFilters(req.query.filters);
  const where = [];
  const values = [];
  for (const filter of filters) {
    if (!tables[table].includes(filter.column) && filter.column !== 'id') continue;
    values.push(filter.value);
    where.push(`"${filter.column}" = $${values.length}`);
  }

  let sql = `select * from "${table}"`;
  if (where.length) sql += ` where ${where.join(' and ')}`;

  const orderColumn = String(req.query.orderColumn || '');
  if (orderColumn && (tables[table].includes(orderColumn) || orderColumn === 'created_at' || orderColumn === 'id')) {
    const direction = String(req.query.ascending) === 'false' ? 'desc' : 'asc';
    sql += ` order by "${orderColumn}" ${direction}`;
  }

  const { rows } = await pool.query(sql, values);
  res.json({ data: req.query.single === 'true' ? (rows[0] || null) : rows });
});

app.post('/api/data/:table', async (req, res) => {
  const table = req.params.table;
  assertTable(table);

  const isPublicMessageInsert = table === 'messages';
  if (!isPublicMessageInsert && !req.user) {
    return res.status(401).json({ error: { message: 'Não autenticado' } });
  }

  const rows = Array.isArray(req.body) ? req.body : [req.body];
  const inserted = [];

  for (const row of rows) {
    const data = pickAllowed(table, row);
    const keys = Object.keys(data);
    const values = Object.values(data);
    const placeholders = keys.map((_, index) => `$${index + 1}`).join(', ');
    const columns = keys.map((key) => `"${key}"`).join(', ');
    const sql = `insert into "${table}" (${columns}) values (${placeholders}) returning *`;
    const result = await pool.query(sql, values);
    inserted.push(result.rows[0]);
  }

  res.json({ data: inserted });
});

app.patch('/api/data/:table/:id', requireAuth, async (req, res) => {
  const table = req.params.table;
  assertTable(table);

  const data = pickAllowed(table, req.body);
  const keys = Object.keys(data);
  if (!keys.length) return res.json({ data: [] });

  const values = Object.values(data);
  values.push(req.params.id);
  const sets = keys.map((key, index) => `"${key}" = $${index + 1}`).join(', ');
  const sql = `update "${table}" set ${sets}, updated_at = case when exists (select 1 from information_schema.columns where table_name = $${values.length + 1} and column_name = 'updated_at') then now() else null end where id = $${values.length} returning *`;

  let result;
  try {
    result = await pool.query(sql, [...values, table]);
  } catch {
    result = await pool.query(`update "${table}" set ${sets} where id = $${values.length} returning *`, values);
  }

  res.json({ data: result.rows });
});

app.delete('/api/data/:table/:id', requireAuth, async (req, res) => {
  const table = req.params.table;
  assertTable(table);
  await pool.query(`delete from "${table}" where id = $1`, [req.params.id]);
  res.json({ data: [] });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.statusCode || 500).json({
    error: { message: err.message || 'Erro interno' },
  });
});

app.listen(port, '127.0.0.1', () => {
  console.log(`ReplyMesh API running on 127.0.0.1:${port}`);
});
