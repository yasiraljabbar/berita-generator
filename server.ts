// Author: Habib Ismail Al Qadri
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import cors from 'cors';

const JWT_SECRET = process.env.JWT_SECRET || 'genberita-secret-key-2026';
const PORT = parseInt(process.env.PORT || '3000', 10);
const DB_PATH = process.env.DB_PATH || 'data.db';

// ========== SQLite Setup ==========
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uid TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL DEFAULT '',
    photo_url TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS news (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    firebase_id TEXT UNIQUE,
    who TEXT NOT NULL DEFAULT '',
    what TEXT NOT NULL DEFAULT '',
    "where" TEXT NOT NULL DEFAULT '',
    "when" TEXT NOT NULL DEFAULT '',
    why TEXT NOT NULL DEFAULT '',
    how TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '[]',
    meta_title TEXT NOT NULL DEFAULT '',
    meta_description TEXT NOT NULL DEFAULT '',
    keywords TEXT NOT NULL DEFAULT '',
    social_caption TEXT NOT NULL DEFAULT '',
    author_id INTEGER NOT NULL REFERENCES users(id),
    author_name TEXT NOT NULL DEFAULT '',
    author_uid TEXT NOT NULL DEFAULT '',
    schedule_date TEXT NOT NULL DEFAULT '',
    schedule_time TEXT NOT NULL DEFAULT '',
    publish_status TEXT NOT NULL DEFAULT 'draft' CHECK(publish_status IN ('draft','scheduled','published')),
    views_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );
`);

function generateUid(): string {
  return 'uid_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 8);
}

// ========== Auth Middleware ==========
function authMiddleware(req: express.Request, res: express.Response, next: express.NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    (req as any).user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function adminMiddleware(req: express.Request, res: express.Response, next: express.NextFunction) {
  const user = (req as any).user;
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin only' });
  }
  next();
}

// ========== Express App ==========
async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  // ========== AUTH ENDPOINTS ==========
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { email, password, displayName } = req.body;
      if (!email || !password) return res.status(400).json({ error: 'Email dan password wajib diisi' });

      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) return res.status(400).json({ error: 'Email sudah terdaftar' });

      const uid = generateUid();
      const hash = await bcrypt.hash(password, 10);
      const name = displayName || email.split('@')[0];

      db.prepare('INSERT INTO users (uid, email, display_name, password_hash, role) VALUES (?, ?, ?, ?, ?)').run(uid, email, name, hash, 'user');

      const token = jwt.sign({ uid, email, displayName: name, role: 'user' }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, user: { uid, email, displayName: name, photoURL: '', role: 'user' } });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) return res.status(400).json({ error: 'Email dan password wajib diisi' });

      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
      if (!user) return res.status(400).json({ error: 'Email atau password salah' });

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) return res.status(400).json({ error: 'Email atau password salah' });

      const token = jwt.sign({ uid: user.uid, email: user.email, displayName: user.display_name, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      res.json({
        token,
        user: { uid: user.uid, email: user.email, displayName: user.display_name, photoURL: user.photo_url, role: user.role }
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/auth/me', authMiddleware, (req, res) => {
    const user = (req as any).user;
    const row = db.prepare('SELECT uid, email, display_name, photo_url, role FROM users WHERE uid = ?').get(user.uid) as any;
    if (!row) return res.status(404).json({ error: 'User not found' });
    res.json({ user: { uid: row.uid, email: row.email, displayName: row.display_name, photoURL: row.photo_url, role: row.role } });
  });

  app.put('/api/auth/profile', authMiddleware, (req, res) => {
    try {
      const user = (req as any).user;
      const { displayName } = req.body;
      if (!displayName) return res.status(400).json({ error: 'Nama wajib diisi' });

      db.prepare('UPDATE users SET display_name = ? WHERE uid = ?').run(displayName, user.uid);
      
      // Also update author_name in all user's news
      const userRow = db.prepare('SELECT id FROM users WHERE uid = ?').get(user.uid) as any;
      db.prepare('UPDATE news SET author_name = ? WHERE author_id = ?').run(displayName, userRow.id);

      const userRow2 = db.prepare('SELECT role FROM users WHERE uid = ?').get(user.uid) as any;
      const newToken = jwt.sign({ uid: user.uid, email: user.email, displayName, role: userRow2.role }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token: newToken, user: { uid: user.uid, email: user.email, displayName, photoURL: '', role: userRow2.role } });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ========== NEWS ENDPOINTS ==========
  app.get('/api/news', authMiddleware, (req, res) => {
    try {
      const user = (req as any).user;
      const userRow = db.prepare('SELECT id FROM users WHERE uid = ?').get(user.uid) as any;
      if (!userRow) return res.status(404).json({ error: 'User not found' });

      const rows = db.prepare('SELECT * FROM news WHERE author_id = ? ORDER BY created_at DESC').all(userRow.id);
      res.json({ data: rows });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/news/public', (_req, res) => {
    try {
      const rows = db.prepare(`
        SELECT n.*, u.uid as author_uid, u.display_name as author_display_name
        FROM news n
        JOIN users u ON n.author_id = u.id
        WHERE n.publish_status = 'published'
        ORDER BY n.created_at DESC
        LIMIT 15
      `).all();
      res.json({ data: rows });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/news', authMiddleware, (req, res) => {
    try {
      const user = (req as any).user;
      const userRow = db.prepare('SELECT id FROM users WHERE uid = ?').get(user.uid) as any;
      if (!userRow) return res.status(404).json({ error: 'User not found' });

      const {
        who, what, where, when, why, how,
        title, content, summary, tags, metaTitle, metaDescription, keywords, socialCaption,
        scheduleDate, scheduleTime, publishStatus
      } = req.body;

      const tagsStr = JSON.stringify(tags || []);
      const now = new Date().toISOString();

      const result = db.prepare(`
        INSERT INTO news (who, what, "where", "when", why, how, title, content, summary, tags,
          meta_title, meta_description, keywords, social_caption,
          author_id, author_name, author_uid, schedule_date, schedule_time, publish_status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        who || '', what || '', where || '', when || '', why || '', how || '',
        title || '', content || '', summary || '', tagsStr,
        metaTitle || '', metaDescription || '', keywords || '', socialCaption || '',
        userRow.id, user.displayName, user.uid,
        scheduleDate || '', scheduleTime || '', publishStatus || 'draft',
        now, now
      );

      const row = db.prepare('SELECT * FROM news WHERE id = ?').get(result.lastInsertRowid);
      res.json({ data: row });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put('/api/news/:id', authMiddleware, (req, res) => {
    try {
      const user = (req as any).user;
      const userRow = db.prepare('SELECT id FROM users WHERE uid = ?').get(user.uid) as any;
      if (!userRow) return res.status(404).json({ error: 'User not found' });

      const newsItem = db.prepare('SELECT * FROM news WHERE id = ? AND author_id = ?').get(req.params.id, userRow.id) as any;
      if (!newsItem) return res.status(404).json({ error: 'News not found' });

      const {
        title, content, summary, tags, publishStatus,
        who, what, where, when, why, how
      } = req.body;

      const tagsStr = tags ? JSON.stringify(tags) : newsItem.tags;
      const now = new Date().toISOString();

      db.prepare(`
        UPDATE news SET
          title = ?, content = ?, summary = ?, tags = ?,
          publish_status = ?, who = ?, what = ?, "where" = ?, "when" = ?, why = ?, how = ?,
          updated_at = ?
        WHERE id = ?
      `).run(
        title ?? newsItem.title, content ?? newsItem.content,
        summary ?? newsItem.summary, tagsStr,
        publishStatus ?? newsItem.publish_status,
        who ?? newsItem.who, what ?? newsItem.what,
        where ?? newsItem.where, when ?? newsItem.when,
        why ?? newsItem.why, how ?? newsItem.how,
        now, req.params.id
      );

      const updated = db.prepare('SELECT * FROM news WHERE id = ?').get(req.params.id);
      res.json({ data: updated });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete('/api/news/:id', authMiddleware, (req, res) => {
    try {
      const user = (req as any).user;
      const userRow = db.prepare('SELECT id FROM users WHERE uid = ?').get(user.uid) as any;
      if (!userRow) return res.status(404).json({ error: 'User not found' });

      const result = db.prepare('DELETE FROM news WHERE id = ? AND author_id = ?').run(req.params.id, userRow.id);
      if (result.changes === 0) return res.status(404).json({ error: 'News not found' });
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/news/:id/view', (_req, res) => {
    try {
      db.prepare('UPDATE news SET views_count = views_count + 1 WHERE id = ?').run(_req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/stats', authMiddleware, (req, res) => {
    try {
      const user = (req as any).user;
      const userRow = db.prepare('SELECT id FROM users WHERE uid = ?').get(user.uid) as any;
      if (!userRow) return res.status(404).json({ error: 'User not found' });

      const all = db.prepare('SELECT publish_status, created_at FROM news WHERE author_id = ?').all(userRow.id) as any[];

      const draft = all.filter((n: any) => n.publish_status === 'draft').length;
      const scheduled = all.filter((n: any) => n.publish_status === 'scheduled').length;
      const published = all.filter((n: any) => n.publish_status === 'published').length;

      // Monthly stats for last 6 months
      const monthly: Record<string, number> = {};
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
        monthly[key] = 0;
      }
      all.forEach((n: any) => {
        if (n.created_at) {
          const d = new Date(n.created_at);
          const key = d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
          if (monthly[key] !== undefined) monthly[key]++;
        }
      });

      // Total this month
      const now2 = new Date();
      const totalThisMonth = all.filter((n: any) => {
        if (!n.created_at) return false;
        const d = new Date(n.created_at);
        return d.getMonth() === now2.getMonth() && d.getFullYear() === now2.getFullYear();
      }).length;

      // Top tags
      const tagCounts: Record<string, number> = {};
      all.forEach((n: any) => {
        if (n.tags) {
          const parsed = JSON.parse(n.tags);
          if (Array.isArray(parsed)) {
            parsed.forEach((tag: string) => {
              if (tag) tagCounts[tag] = (tagCounts[tag] || 0) + 1;
            });
          }
        }
      });
      const topTags = Object.entries(tagCounts)
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

      res.json({ data: { draft, scheduled, published, totalThisMonth, topTags, monthly: Object.entries(monthly).map(([k, v]) => ({ month: k, count: v })) } });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

    // ========== ADMIN ENDPOINTS ==========
  app.get('/api/admin/users', authMiddleware, adminMiddleware, (_req, res) => {
    try {
      const rows = db.prepare('SELECT id, uid, email, display_name, role, created_at FROM users ORDER BY created_at DESC').all();
      res.json({ data: rows });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete('/api/admin/users/:id', authMiddleware, adminMiddleware, (req, res) => {
    try {
      const target = db.prepare('SELECT uid, role FROM users WHERE id = ?').get(req.params.id) as any;
      if (!target) return res.status(404).json({ error: 'User not found' });
      if (target.role === 'admin') return res.status(400).json({ error: 'Cannot delete admin' });
      db.prepare('DELETE FROM news WHERE author_id = ?').run(req.params.id);
      db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/admin/stats', authMiddleware, adminMiddleware, (_req, res) => {
    try {
      const totalUsers = (db.prepare('SELECT COUNT(*) as count FROM users').get() as any).count;
      const totalNewsAll = (db.prepare('SELECT COUNT(*) as count FROM news').get() as any).count;
      const pubNews = (db.prepare("SELECT COUNT(*) as count FROM news WHERE publish_status = 'published'").get() as any).count;
      const draftNews = (db.prepare("SELECT COUNT(*) as count FROM news WHERE publish_status = 'draft'").get() as any).count;
      res.json({ data: { totalUsers, totalNewsAll, pubNews, draftNews } });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ========== GEMINI AI ENDPOINT ==========
  app.post('/api/generate', async (req, res) => {
    try {
      const { who, what, where, when, why, how, apiKey, tone } = req.body;
      if (!what || !who) return res.status(400).json({ error: 'Data Who dan What harus diisi.' });

      const activeKey = apiKey || process.env.GEMINI_API_KEY;
      if (!activeKey) return res.status(500).json({ error: 'GEMINI_API_KEY tidak dikonfigurasi.' });

      const ai = new GoogleGenAI({
        apiKey: activeKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      let toneInstruction = '';
      if (tone === 'Formal/Jurnalistik') toneInstruction = 'Gunakan gaya bahasa formal, mengikuti standar jurnalistik cetak/digital arus utama dengan objektivitas tinggi.';
      else if (tone === 'Santai/Kasual') toneInstruction = 'Gunakan gaya bahasa yang santai, kasual, sedikit nge-pop, cocok untuk anak muda atau pembaca blog gaya hidup.';
      else if (tone === 'Sensasional/Clickbait') toneInstruction = 'Gunakan gaya bahasa yang menggugah emosi, sedikit sensasional (clickbait yang wajar namun menarik rasa penasaran) layaknya media-media viral.';
      else if (tone === 'Edukatif') toneInstruction = 'Gunakan gaya bahasa edukatif yang instruktif, mendidik, serta menguraikan istilah-istilah kompleks agar mudah dimengerti orang awam.';
      else toneInstruction = 'Gunakan gaya bahasa jurnalistik standar.';

      const prompt = `Anda adalah asisten AI yang bertugas sebagai Jurnalis Profesional di media terkemuka.
Tugas Anda adalah memproduksi artikel berita berdasarkan informasi 5W1H berikut:

Who: ${who}
What: ${what}
Where: ${where || 'Tidak spesifik'}
When: ${when || 'Baru-baru ini'}
Why: ${why || 'Tidak dijelaskan rinci'}
How: ${how || 'Tidak dijelaskan rinci'}

Panduan Jurnalistik & Gaya Penulisan:
1. Struktur Hard News: Gunakan piramida terbalik (informasi terpenting di awal).
2. Dateline: Awali paragraf pertama dengan format lokasi (Contoh: **NAMA KOTA** — ).
3. Format & Markdown: Waib menggunakan format tata letak Markdown yang rapi (Gunakan huruf tebal untuk penekanan, Heading untuk subjudul jika panjang, dan list jika ada poin-poin).
4. Paragraf: Jangan jadikan satu wall of text. Pisahkan paragraf dengan jelas agar nyaman dibaca.
5. Gaya Bahasa & Tone: ${toneInstruction}

Berikan juga Ringkasan (Eksekutif Summary), 3-5 tags/labels, meta SEO lengkap, serta caption singkat dan engaging untuk Sosial Media berserta hashtag yang relevan.

Penting: Jawab HANYA menggunakan format JSON yang valid tanpa markdown code blocks backticks (\`\`\`).`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Judul berita yang profesional, menarik, dan representatif sesuai tone/gaya bahasa.' },
              content: { type: Type.STRING, description: 'Isi lengkap berita dengan format Markdown yang rapi.' },
              summary: { type: Type.STRING, description: 'Ringkasan singkat dan padat mengenai berita (Executive Summary).' },
              tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3-5 hashtag/label yang relevan.' },
              metaTitle: { type: Type.STRING, description: 'Judul optimal untuk SEO Google (maksimal 60 karakter).' },
              metaDescription: { type: Type.STRING, description: 'Deskripsi meta optimal untuk cuplikan pencarian SEO Google (maksimal 160 karakter).' },
              keywords: { type: Type.STRING, description: 'Kata kunci (keywords) yang dipisahkan oleh koma.' },
              socialCaption: { type: Type.STRING, description: 'Caption sosial media yang ringkas, menarik, sesuai tone.' },
            },
            required: ['title', 'content', 'summary', 'tags', 'metaTitle', 'metaDescription', 'keywords', 'socialCaption'],
          },
        },
      });

      const resultText = response.text;
      if (!resultText) throw new Error('Tidak ada respon dari model.');
      res.json(JSON.parse(resultText));
    } catch (error: any) {
      console.error('Error generating news:', error);
      res.status(500).json({ error: 'Gagal menghasilkan berita' });
    }
  });

  // ========== Seed Admin ==========
  const admin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin') as any;
  if (!admin) {
    const adminUid = generateUid();
    const adminHash = await bcrypt.hash('admin', 10);
    db.prepare('INSERT INTO users (uid, email, display_name, password_hash, role) VALUES (?, ?, ?, ?, ?)')
      .run(adminUid, 'admin', 'Administrator', adminHash, 'admin');
    console.log('Admin user created: admin / admin');
  }

  // ========== Vite Middleware ==========
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
