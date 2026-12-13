import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import multer from 'multer';

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_DOMAIN = 'vitapstudent.ac.in';
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const SAFE_UPLOAD_FILENAME = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|png|webp)$/;

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

interface FirebaseAppletConfig {
  projectId: string;
}

function loadFirebaseProjectId(): string {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf-8');
  const parsed = JSON.parse(raw) as FirebaseAppletConfig;
  if (!parsed.projectId) {
    throw new Error('Missing projectId in firebase-applet-config.json');
  }
  return parsed.projectId;
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

export function isAllowedVitapEmail(email: unknown): boolean {
  if (typeof email !== 'string') return false;
  const normalized = email.trim().toLowerCase();
  if (normalized.length < 20 || normalized.length > 120) return false;
  const parts = normalized.split('@');
  if (parts.length !== 2) return false;
  const [localPart, domainPart] = parts;
  if (!localPart || !/^[a-z0-9._%+-]+$/.test(localPart)) return false;
  return domainPart === ALLOWED_DOMAIN;
}

function detectImageExtension(buffer: Buffer): '.jpg' | '.png' | '.webp' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return '.jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return '.png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  return null;
}

interface AuthenticatedRequest extends Request {
  verifiedUid?: string;
  verifiedEmail?: string;
}

async function requireVerifiedVitapStudent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });

    const email = typeof payload.email === 'string' ? payload.email : '';
    const emailVerified = payload.email_verified === true;
    const uid = typeof payload.sub === 'string' ? payload.sub : '';

    if (!uid || !isAllowedVitapEmail(email)) {
      res.status(403).json({
        error: 'Access is restricted strictly to @vitapstudent.ac.in accounts.',
      });
      return;
    }

    if (!emailVerified) {
      res.status(403).json({
        error: 'Please verify your @vitapstudent.ac.in email address before continuing.',
      });
      return;
    }

    req.verifiedUid = uid;
    req.verifiedEmail = email.toLowerCase();
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per photo
    files: 5,
  },
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Server-side email domain verification endpoint
  app.post('/api/auth/check-domain', (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) {
      res.status(400).json({
        allowed: false,
        error: 'Please enter your VIT-AP student email address.',
      });
      return;
    }
    if (!isAllowedVitapEmail(email)) {
      res.status(403).json({
        allowed: false,
        error: 'Only @vitapstudent.ac.in email addresses are permitted on V-Bazaar.',
      });
      return;
    }
    res.status(200).json({ allowed: true, normalizedEmail: email });
  });

  // Server-side session & domain verification check
  app.get('/api/auth/verify-session', requireVerifiedVitapStudent, (req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({
      verified: true,
      uid: req.verifiedUid,
      domain: ALLOWED_DOMAIN,
    });
  });

  // Authenticated multi-photo upload endpoint
  app.post(
    '/api/uploads',
    requireVerifiedVitapStudent,
    (req: Request, res: Response, next: NextFunction) => {
      upload.array('photos', 5)(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(400).json({ error: 'Each photo must be 5 MB or smaller.' });
            return;
          }
          if (err.code === 'LIMIT_FILE_COUNT') {
            res.status(400).json({ error: 'You can upload up to 5 photos at once.' });
            return;
          }
          res.status(400).json({ error: 'Invalid photo upload request.' });
          return;
        }
        if (err) {
          res.status(400).json({ error: 'Unable to process uploaded photos.' });
          return;
        }
        next();
      });
    },
    (req: AuthenticatedRequest, res: Response) => {
      const files = Array.isArray(req.files) ? req.files : [];
      if (files.length === 0) {
        res.status(400).json({ error: 'Please select at least one image file.' });
        return;
      }

      const urls: string[] = [];
      for (const file of files) {
        const ext = detectImageExtension(file.buffer);
        if (!ext) {
          res.status(400).json({
            error: 'Only valid JPEG, PNG, or WebP images are supported.',
          });
          return;
        }
        const safeName = `${crypto.randomUUID()}${ext}`;
        const targetPath = path.resolve(UPLOADS_DIR, safeName);
        if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: 'Invalid upload destination.' });
          return;
        }
        fs.writeFileSync(targetPath, file.buffer);
        urls.push(`/uploads/${safeName}`);
      }

      res.status(201).json({ urls });
    },
  );

  // Confined static serving of uploaded listing photos
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = typeof req.params.filename === 'string' ? req.params.filename : '';
    if (!SAFE_UPLOAD_FILENAME.test(filename)) {
      res.status(404).end();
      return;
    }
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(targetPath);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VIT-AP Campus Marketplace server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
