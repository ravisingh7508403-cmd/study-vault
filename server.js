const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Readable } = require('node:stream');
const db = require('./db');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(__dirname, 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.md': 'text/markdown; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.py': 'text/plain; charset=utf-8',
  '.c': 'text/plain; charset=utf-8',
  '.cpp': 'text/plain; charset=utf-8',
  '.java': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav'
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

async function readJsonBody(req, maxBytes = 4 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw Object.assign(new Error('Request body too large'), { status: 413 });
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw Object.assign(new Error('Invalid JSON payload'), { status: 400 });
  }
}

function isValidHttpUrl(value) {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeFilename(name) {
  const base = path.basename(name || 'file');
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'file';
}

function getBaseUrl(req) {
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  const host = req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function removeUploadedFile(storedName) {
  if (!storedName) return;
  const diskPath = path.resolve(UPLOADS_DIR, storedName);
  if (diskPath.startsWith(UPLOADS_DIR + path.sep)) {
    fs.promises.unlink(diskPath).catch(() => {});
  }
}

function serveFile(res, filePath, { downloadName, contentType } = {}) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      sendError(res, 404, 'File not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const mime = contentType || MIME_TYPES[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': mime,
      'Content-Length': stat.size,
      'X-Content-Type-Options': 'nosniff'
    };
    if (downloadName) {
      const safeDownload = sanitizeFilename(downloadName);
      headers['Content-Disposition'] = `attachment; filename="${safeDownload}"`;
    } else if (ext === '.pdf' || mime.startsWith('image/') || mime.startsWith('text/')) {
      headers['Content-Disposition'] = 'inline';
    }
    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  });
}

async function handleUpload(req, res) {
  const webReq = new Request(`http://localhost${req.url}`, {
    method: req.method,
    headers: req.headers,
    body: Readable.toWeb(req),
    duplex: 'half'
  });

  const formData = await webReq.formData();
  const file = formData.get('file');
  if (!file || typeof file === 'string' || file.size === 0) {
    sendError(res, 400, 'Please choose a non-empty file to upload.');
    return;
  }

  const maxUploadBytes = 100 * 1024 * 1024;
  if (file.size > maxUploadBytes) {
    sendError(res, 413, 'File exceeds 100 MB limit.');
    return;
  }

  const originalName = file.name || 'uploaded-file';
  const ext = path.extname(originalName).toLowerCase();
  const storedName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${sanitizeFilename(originalName)}`;
  const targetPath = path.join(UPLOADS_DIR, storedName);

  const arrayBuffer = await file.arrayBuffer();
  await fs.promises.writeFile(targetPath, Buffer.from(arrayBuffer));

  const title = String(formData.get('title') || '').trim() || originalName;
  const subjectIdRaw = String(formData.get('subject_id') || '').trim();
  const content = String(formData.get('content') || '');
  const tags = String(formData.get('tags') || '');
  const status = String(formData.get('status') || 'to_read');
  const pinned = String(formData.get('pinned') || '') === 'true';

  const safeStatus = ['to_read', 'reading', 'revised'].includes(status) ? status : 'to_read';
  const mime = file.type || MIME_TYPES[ext] || 'application/octet-stream';

  const material = db.createMaterial({
    subject_id: subjectIdRaw ? Number(subjectIdRaw) : null,
    type: 'file',
    title,
    content,
    file_name: originalName,
    file_path: storedName,
    file_mime: mime,
    file_size: file.size,
    tags,
    status: safeStatus,
    pinned,
    is_public: true
  });

  sendJson(res, 201, { material });
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method;

  // Subjects
  if (pathname === '/api/subjects' && method === 'GET') {
    sendJson(res, 200, { subjects: db.listSubjects() });
    return true;
  }

  if (pathname === '/api/subjects' && method === 'POST') {
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim();
    if (!name) {
      sendError(res, 400, 'Subject name is required.');
      return true;
    }
    try {
      const subject = db.createSubject({
        name,
        color: String(body.color || '#4f46e5').trim(),
        icon: String(body.icon || '📚').trim()
      });
      sendJson(res, 201, { subject });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        sendError(res, 409, 'A subject with that name already exists.');
      } else {
        throw err;
      }
    }
    return true;
  }

  const subjectMatch = pathname.match(/^\/api\/subjects\/(\d+)$/);
  if (subjectMatch) {
    const id = Number(subjectMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      try {
        const subject = db.updateSubject(id, body);
        if (!subject) {
          sendError(res, 404, 'Subject not found.');
          return true;
        }
        sendJson(res, 200, { subject });
      } catch (err) {
        if (String(err.message).includes('UNIQUE')) {
          sendError(res, 409, 'A subject with that name already exists.');
        } else {
          throw err;
        }
      }
      return true;
    }
    if (method === 'DELETE') {
      const ok = db.deleteSubject(id);
      if (!ok) {
        sendError(res, 404, 'Subject not found.');
        return true;
      }
      sendJson(res, 200, { deleted: true });
      return true;
    }
  }

  // Materials
  if (pathname === '/api/materials' && method === 'GET') {
    const filters = {
      subject_id: urlObj.searchParams.get('subject_id') || undefined,
      type: urlObj.searchParams.get('type') || undefined,
      status: urlObj.searchParams.get('status') || undefined,
      pinned: urlObj.searchParams.get('pinned') || undefined,
      q: urlObj.searchParams.get('q') || undefined,
      sort: urlObj.searchParams.get('sort') || undefined
    };
    sendJson(res, 200, {
      materials: db.listMaterials(filters),
      stats: db.getStats()
    });
    return true;
  }

  if (pathname === '/api/materials/upload' && method === 'POST') {
    await handleUpload(req, res);
    return true;
  }

  if (pathname === '/api/materials' && method === 'POST') {
    const body = await readJsonBody(req);
    const type = body.type;
    if (!['note', 'link'].includes(type)) {
      sendError(res, 400, 'Material type must be note or link (use /upload for files).');
      return true;
    }
    const title = String(body.title || '').trim();
    if (!title) {
      sendError(res, 400, 'Title is required.');
      return true;
    }
    const url = String(body.url || '').trim();
    if (type === 'link' && !isValidHttpUrl(url)) {
      sendError(res, 400, 'Please enter a valid http:// or https:// URL.');
      return true;
    }
    const status = ['to_read', 'reading', 'revised'].includes(body.status) ? body.status : 'to_read';
    const material = db.createMaterial({
      subject_id: body.subject_id || null,
      type,
      title,
      content: String(body.content || ''),
      url: type === 'link' ? url : '',
      tags: String(body.tags || ''),
      status,
      pinned: Boolean(body.pinned),
      is_public: true
    });
    sendJson(res, 201, { material });
    return true;
  }

  const viewMatch = pathname.match(/^\/api\/materials\/(\d+)\/view$/);
  if (viewMatch && method === 'POST') {
    const id = Number(viewMatch[1]);
    const updated = db.updateMaterial(id, { mark_read: true });
    if (!updated) {
      sendError(res, 404, 'Material not found.');
      return true;
    }
    sendJson(res, 200, { material: updated });
    return true;
  }

  const materialMatch = pathname.match(/^\/api\/materials\/(\d+)$/);
  if (materialMatch) {
    const id = Number(materialMatch[1]);
    if (method === 'GET') {
      const material = db.getMaterialById(id);
      if (!material) {
        sendError(res, 404, 'Material not found.');
        return true;
      }
      sendJson(res, 200, { material });
      return true;
    }
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      if (body.url !== undefined && body.url !== '' && !isValidHttpUrl(String(body.url).trim())) {
        sendError(res, 400, 'Please enter a valid http:// or https:// URL.');
        return true;
      }
      if (body.status !== undefined && !['to_read', 'reading', 'revised'].includes(body.status)) {
        sendError(res, 400, 'Invalid status.');
        return true;
      }
      if (body.title !== undefined && !String(body.title).trim()) {
        sendError(res, 400, 'Title cannot be empty.');
        return true;
      }
      const updated = db.updateMaterial(id, {
        ...body,
        title: body.title !== undefined ? String(body.title).trim() : undefined,
        url: body.url !== undefined ? String(body.url).trim() : undefined
      });
      if (!updated) {
        sendError(res, 404, 'Material not found.');
        return true;
      }
      sendJson(res, 200, { material: updated });
      return true;
    }
    if (method === 'DELETE') {
      const removed = db.deleteMaterial(id);
      if (!removed) {
        sendError(res, 404, 'Material not found.');
        return true;
      }
      removeUploadedFile(removed.file_path);
      sendJson(res, 200, { deleted: true });
      return true;
    }
  }

  if (pathname === '/api/export' && method === 'GET') {
    const payload = JSON.stringify({
      exported_at: new Date().toISOString(),
      subjects: db.listSubjects(),
      materials: db.listMaterials({})
    }, null, 2);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="studyvault-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      'Content-Length': Buffer.byteLength(payload)
    });
    res.end(payload);
    return true;
  }

  return false;
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (urlObj.pathname.startsWith('/api/')) {
      const handled = await handleApi(req, res, urlObj);
      if (!handled) {
        sendError(res, 404, 'API endpoint not found.');
      }
      return;
    }

    if (urlObj.pathname === '/robots.txt') {
      const baseUrl = getBaseUrl(req);
      const robots = `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`;
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(robots);
      return;
    }

    if (urlObj.pathname === '/sitemap.xml') {
      const baseUrl = getBaseUrl(req);
      const items = db.listPublicForSitemap();
      const urls = [
        `  <url><loc>${baseUrl}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
        ...items.map((item) => {
          const lastmod = String(item.updated_at || '').slice(0, 10);
          return `  <url><loc>${baseUrl}/?material=${item.id}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<priority>0.8</priority></url>`;
        })
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
      res.end(xml);
      return;
    }

    if (urlObj.pathname.startsWith('/uploads/')) {
      const rel = decodeURIComponent(urlObj.pathname.slice('/uploads/'.length));
      const target = path.resolve(UPLOADS_DIR, rel);
      if (!target.startsWith(UPLOADS_DIR + path.sep)) {
        sendError(res, 403, 'Forbidden');
        return;
      }
      const downloadName = urlObj.searchParams.get('download')
        ? (urlObj.searchParams.get('name') || path.basename(target))
        : null;
      serveFile(res, target, { downloadName });
      return;
    }

    let relPath = decodeURIComponent(urlObj.pathname);
    if (relPath === '/') relPath = '/index.html';
    const target = path.resolve(PUBLIC_DIR, '.' + relPath);
    if (!target.startsWith(PUBLIC_DIR + path.sep) && target !== path.join(PUBLIC_DIR, 'index.html')) {
      sendError(res, 403, 'Forbidden');
      return;
    }

    fs.stat(target, (err, stat) => {
      if (!err && stat.isFile()) {
        serveFile(res, target);
      } else {
        serveFile(res, path.join(PUBLIC_DIR, 'index.html'));
      }
    });
  } catch (err) {
    const status = err.status || 500;
    sendError(res, status, err.message || 'Internal server error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`StudyVault running at http://${HOST}:${PORT}`);
});
