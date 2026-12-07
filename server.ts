import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {CONDUCTOR_PIN, INITIAL_CHOIR_DATA} from './src/data/seedData.ts';
import type {ChoirAppData, ChoirMember, SongSuggestion} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const MEDIA_DIR = path.resolve(DATA_DIR, 'media');
const DB_FILE = path.resolve(DATA_DIR, 'choir-db.json');

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(MEDIA_DIR)) {
    fs.mkdirSync(MEDIA_DIR, {recursive: true});
  }
}

function ensureDb(): ChoirAppData {
  try {
    ensureDirs();
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_CHOIR_DATA, null, 2), 'utf-8');
      return structuredClone(INITIAL_CHOIR_DATA);
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<ChoirAppData>;
    return {
      songs: Array.isArray(parsed.songs) ? parsed.songs : INITIAL_CHOIR_DATA.songs,
      playlists: Array.isArray(parsed.playlists) ? parsed.playlists : INITIAL_CHOIR_DATA.playlists,
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : INITIAL_CHOIR_DATA.suggestions,
      members: Array.isArray(parsed.members) ? parsed.members : INITIAL_CHOIR_DATA.members,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return structuredClone(INITIAL_CHOIR_DATA);
  }
}

function writeDb(data: ChoirAppData): void {
  try {
    ensureDirs();
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // Ignore write failure on read-only environments gracefully
  }
}

function sanitizeMediaId(id: string): string | null {
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(id)) return null;
  return id;
}

let dbCache: ChoirAppData = ensureDb();

async function startServer() {
  const app = express();
  app.use(express.json({limit: '22mb'}));

  // Public read sync endpoint
  app.get('/api/sync', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(dbCache);
  });

  // Member self-registration endpoint (accessible to all choir members opening the link)
  app.post('/api/members', (req, res) => {
    const body = req.body as Partial<ChoirMember>;
    const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
    const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const gender = body.gender;

    if (!firstName || !lastName || !phone || !email) {
      res.status(400).json({error: 'İsim, soyisim, telefon ve e-posta zorunludur.'});
      return;
    }

    const validGender =
      gender === 'Kadın' || gender === 'Erkek' || gender === 'Belirtmek İstemiyorum'
        ? gender
        : 'Belirtmek İstemiyorum';

    const validVoicePart =
      body.voicePart === 'Soprano' ||
      body.voicePart === 'Alto' ||
      body.voicePart === 'Tenor' ||
      body.voicePart === 'Bas'
        ? body.voicePart
        : 'Belirsiz';

    const member: ChoirMember = {
      id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `mem-${Date.now()}`,
      firstName: firstName.slice(0, 60),
      lastName: lastName.slice(0, 60),
      phone: phone.slice(0, 30),
      email: email.slice(0, 120),
      gender: validGender,
      voicePart: validVoicePart,
      createdAt:
        typeof body.createdAt === 'string' && body.createdAt ? body.createdAt : new Date().toISOString(),
    };

    const existingIdx = dbCache.members.findIndex(
      (m) => m.id === member.id || m.email.toLowerCase() === member.email.toLowerCase(),
    );

    const updatedMembers = [...dbCache.members];
    if (existingIdx >= 0) {
      updatedMembers[existingIdx] = member;
    } else {
      updatedMembers.unshift(member);
    }

    dbCache = {
      ...dbCache,
      members: updatedMembers,
      updatedAt: new Date().toISOString(),
    };
    writeDb(dbCache);
    res.json(dbCache);
  });

  // Member song suggestion endpoint
  app.post('/api/suggestions', (req, res) => {
    const body = req.body as Partial<SongSuggestion>;
    const suggesterName = typeof body.suggesterName === 'string' ? body.suggesterName.trim() : '';
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const artist = typeof body.artist === 'string' ? body.artist.trim() : '';
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

    if (!suggesterName || !title || !artist || !reason) {
      res.status(400).json({error: 'Tüm zorunlu alanları doldurun.'});
      return;
    }

    const suggestion: SongSuggestion = {
      id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `sug-${Date.now()}`,
      suggesterName: suggesterName.slice(0, 80),
      title: title.slice(0, 120),
      artist: artist.slice(0, 120),
      externalUrl: typeof body.externalUrl === 'string' ? body.externalUrl.trim().slice(0, 400) : undefined,
      reason: reason.slice(0, 500),
      status: 'pending',
      createdAt:
        typeof body.createdAt === 'string' && body.createdAt ? body.createdAt : new Date().toISOString(),
    };

    const exists = dbCache.suggestions.some((s) => s.id === suggestion.id);
    if (!exists) {
      dbCache = {
        ...dbCache,
        suggestions: [suggestion, ...dbCache.suggestions],
        updatedAt: new Date().toISOString(),
      };
      writeDb(dbCache);
    }

    res.json(dbCache);
  });

  // Media upload (Conductor only) & retrieval (All choir members)
  app.post('/api/media/:id', (req, res) => {
    const expectedPin = process.env.CONDUCTOR_PIN || CONDUCTOR_PIN;
    const providedPin = req.header('x-conductor-pin') || '';
    if (providedPin !== expectedPin) {
      res.status(403).json({error: 'Yetkisiz işlem'});
      return;
    }

    const mediaId = sanitizeMediaId(req.params.id);
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    if (!mediaId || !dataUrl.startsWith('data:')) {
      res.status(400).json({error: 'Geçersiz medya verisi'});
      return;
    }

    try {
      ensureDirs();
      fs.writeFileSync(path.join(MEDIA_DIR, `${mediaId}.txt`), dataUrl, 'utf-8');
      res.json({ok: true});
    } catch {
      res.status(500).json({error: 'Medya kaydedilemedi'});
    }
  });

  app.get('/api/media/:id', (req, res) => {
    const mediaId = sanitizeMediaId(req.params.id);
    if (!mediaId) {
      res.status(400).json({error: 'Geçersiz medya kimliği'});
      return;
    }
    const filePath = path.join(MEDIA_DIR, `${mediaId}.txt`);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({error: 'Medya bulunamadı'});
      return;
    }
    try {
      const dataUrl = fs.readFileSync(filePath, 'utf-8');
      res.json({dataUrl});
    } catch {
      res.status(500).json({error: 'Medya okunamadı'});
    }
  });

  // Conductor PIN verification endpoint
  app.post('/api/admin/verify', (req, res) => {
    const expectedPin = process.env.CONDUCTOR_PIN || CONDUCTOR_PIN;
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (pin !== expectedPin) {
      res.status(401).json({ok: false, error: 'Hatalı PIN kodu'});
      return;
    }
    res.json({ok: true});
  });

  // Conductor full state update endpoint
  app.put('/api/admin/state', (req, res) => {
    const expectedPin = process.env.CONDUCTOR_PIN || CONDUCTOR_PIN;
    const providedPin = req.header('x-conductor-pin') || '';
    if (providedPin !== expectedPin) {
      res.status(403).json({error: 'Yetkisiz işlem: Şef PIN doğrulaması gerekli.'});
      return;
    }

    const body = req.body as Partial<ChoirAppData>;
    if (!body || !Array.isArray(body.songs) || !Array.isArray(body.playlists)) {
      res.status(400).json({error: 'Geçersiz veri formatı.'});
      return;
    }

    dbCache = {
      songs: body.songs,
      playlists: body.playlists,
      suggestions: Array.isArray(body.suggestions) ? body.suggestions : dbCache.suggestions,
      members: Array.isArray(body.members) ? body.members : dbCache.members,
      updatedAt: new Date().toISOString(),
    };
    writeDb(dbCache);
    res.json(dbCache);
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    // Serve a clean HMR-disabled Vite client shim so Vite never attempts
    // failing WebSocket connections in preview environments where HMR is off.
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== "undefined") {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay {}
`);
    });

    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.get('/manifest.webmanifest', (_req, res) => {
      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'manifest.webmanifest'));
    });
    app.get('/sw.js', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'sw.js'));
    });
    app.use(
      express.static(distPath, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`TED Koro server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
