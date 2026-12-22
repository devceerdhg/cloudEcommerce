import crypto from 'crypto';
import fs from 'fs';
import net from 'net';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { z } from 'zod';
import {
  ensureSetupKey,
  getInstallPaths,
  sanitizeEnvValue,
  verifySetupKey,
} from '../config/installState.js';

const testDbSchema = z.object({
  setupKey: z.string().min(1),
  mongoUri: z.string().trim().min(10, 'Valid MongoDB URI is required'),
});

const completeSchema = z.object({
  setupKey: z.string().min(1),
  appName: z.string().trim().min(2).max(80),
  domain: z.string().trim().min(3).max(200),
  port: z.coerce.number().int().min(80).max(65535).default(5000),
  trustProxy: z.coerce.number().int().min(0).max(5).default(2),
  mongoUri: z.string().trim().min(10),
  redisUrl: z.string().trim().optional().default(''),
  storageDriver: z.enum(['local', 's3']).default('local'),
  s3Endpoint: z.string().trim().optional().default(''),
  s3Region: z.string().trim().optional().default('auto'),
  s3Bucket: z.string().trim().optional().default(''),
  s3AccessKeyId: z.string().trim().optional().default(''),
  s3SecretAccessKey: z.string().trim().optional().default(''),
  s3PublicBaseUrl: z.string().trim().optional().default(''),
  adminName: z.string().trim().min(2).max(80),
  adminEmail: z.string().trim().email(),
  adminPassword: z.string().min(8, 'Password must be at least 8 characters').max(120),
  supportPhone: z.string().trim().optional().default(''),
  githubRepo: z.string().trim().optional().default(''),
  githubToken: z.string().trim().optional().default(''),
  pm2AppName: z.string().trim().optional().default(''),
});

function normalizeDomainUrl(raw = '') {
  const clean = sanitizeEnvValue(raw).replace(/\/+$/, '');
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://${clean}`;
}

function findAvailablePort(startPort = 5000, maxAttempts = 200) {
  return new Promise((resolve, reject) => {
    const tryPort = (p, left) => {
      if (left <= 0 || p > 65535) {
        return reject(new Error('No free port found in range.'));
      }
      const tester = net.createServer();
      tester.once('error', () => tryPort(p + 1, left - 1));
      tester.once('listening', () => {
        tester.close(() => resolve(p));
      });
      tester.listen(p, '0.0.0.0');
    };
    tryPort(Number(startPort) || 5000, maxAttempts);
  });
}

export async function startSetupServer() {
  const setupKey = ensureSetupKey();
  const paths = getInstallPaths();
  const requestedPort = Number(process.env.PORT) || 5000;
  const port = await findAvailablePort(requestedPort).catch(() => requestedPort);

  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '256kb' }));

  const installLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/v1/install', installLimiter);

  let installing = false;

  app.get('/api/v1/health', (_req, res) => {
    res.status(200).json({
      success: true,
      status: 'setup_required',
      setupRequired: true,
      message: 'Application is waiting for initial setup',
    });
  });

  app.get('/api/v1/install/status', (_req, res) => {
    let envWritable = false;
    try {
      fs.accessSync(paths.backendRoot, fs.constants.W_OK);
      envWritable = true;
    } catch {
      envWritable = false;
    }
    res.status(200).json({
      success: true,
      data: {
        setupRequired: true,
        checks: {
          envWritable,
          hasFrontendBuild: fs.existsSync(path.join(paths.frontendDist, 'index.html')),
        },
        defaultPort: port,
      },
    });
  });

  app.post('/api/v1/install/verify-key', (req, res) => {
    const key = String(req.body?.setupKey || '').trim();
    if (!verifySetupKey(key)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid Setup Key. Please copy the key shown in your server terminal.',
      });
    }
    return res.status(200).json({ success: true, data: { valid: true } });
  });

  app.post('/api/v1/install/test-db', async (req, res) => {
    const parsed = testDbSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid database input',
      });
    }
    if (!verifySetupKey(parsed.data.setupKey)) {
      return res.status(401).json({ success: false, message: 'Invalid Setup Key.' });
    }

    let conn = null;
    try {
      conn = await mongoose.createConnection(parsed.data.mongoUri, {
        serverSelectionTimeoutMS: 5000,
      }).asPromise();
      await conn.db.admin().ping();
      return res.status(200).json({
        success: true,
        data: { connected: true, database: conn.name || 'default' },
        message: 'MongoDB connected successfully!',
      });
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: err?.message || 'Could not connect to MongoDB.',
      });
    } finally {
      if (conn) {
        await conn.close().catch(() => {});
      }
    }
  });

  app.post('/api/v1/install/complete', async (req, res) => {
    if (installing) {
      return res.status(409).json({
        success: false,
        message: 'Installation is already in progress. Please wait...',
      });
    }

    const parsed = completeSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Please check all required fields.',
      });
    }

    const data = parsed.data;
    if (!verifySetupKey(data.setupKey)) {
      return res.status(401).json({ success: false, message: 'Invalid Setup Key.' });
    }

    if (
      data.storageDriver === 's3' &&
      (!data.s3Bucket || !data.s3AccessKeyId || !data.s3SecretAccessKey)
    ) {
      return res.status(400).json({
        success: false,
        message: 'S3/R2 Bucket, Access Key ID, and Secret Access Key are required.',
      });
    }

    installing = true;
    try {
      // 1. Connect to MongoDB & seed Admin + initial StoreConfig
      await mongoose.connect(data.mongoUri, {
        serverSelectionTimeoutMS: 6000,
      });

      const [{ User }, { StoreConfig }] = await Promise.all([
        import('../models/user.model.js'),
        import('../models/storeConfig.model.js'),
      ]);

      const emailLower = data.adminEmail.toLowerCase();
      let admin = await User.findOne({ email: emailLower });
      if (!admin) {
        admin = await User.create({
          name: data.adminName,
          email: emailLower,
          passwordHash: data.adminPassword,
          phone: data.supportPhone || '',
          role: 'ADMIN',
          emailVerified: true,
        });
      } else if (admin.role !== 'ADMIN') {
        admin.role = 'ADMIN';
        admin.isActive = true;
        await admin.save();
      }

      await StoreConfig.findOneAndUpdate(
        { key: 'default' },
        {
          $setOnInsert: { key: 'default' },
          $set: {
            'generalSettings.storeName': data.appName,
            'generalSettings.supportEmail': emailLower,
            ...(data.supportPhone ? { 'generalSettings.supportPhone': data.supportPhone } : {}),
          },
        },
        { upsert: true, new: true }
      );

      await mongoose.disconnect().catch(() => {});

      // 2. Build clean production .env with strong random secrets
      const baseUrl = normalizeDomainUrl(data.domain);
      let wwwOrigin = '';
      try {
        const u = new URL(baseUrl);
        if (!u.hostname.startsWith('www.') && u.hostname !== 'localhost') {
          wwwOrigin = `,${u.protocol}//www.${u.hostname}`;
        }
      } catch {
        wwwOrigin = '';
      }

      const jwtAccess = crypto.randomBytes(36).toString('hex');
      const jwtRefresh = crypto.randomBytes(36).toString('hex');
      const tfaKey = crypto.randomBytes(24).toString('hex');

      const effectivePm2 =
        sanitizeEnvValue(data.pm2AppName) || sanitizeEnvValue(process.env.name || '');

      const envLines = [
        `PORT=${data.port}`,
        `NODE_ENV=production`,
        `APP_NAME=${sanitizeEnvValue(data.appName)}`,
        `LOG_LEVEL=info`,
        ``,
        `MONGO_URI=${sanitizeEnvValue(data.mongoUri)}`,
        `REDIS_URL=${sanitizeEnvValue(data.redisUrl)}`,
        `CLIENT_URL=${baseUrl}`,
        `CORS_ORIGINS=${baseUrl}${wwwOrigin}`,
        `SERVER_URL=${baseUrl}`,
        `TRUST_PROXY=${data.trustProxy}`,
        ``,
        `JWT_ACCESS_SECRET=${jwtAccess}`,
        `JWT_REFRESH_SECRET=${jwtRefresh}`,
        `JWT_ACCESS_EXPIRES_IN=15m`,
        `JWT_REFRESH_EXPIRES_IN=7d`,
        `TWO_FACTOR_ENC_KEY=${tfaKey}`,
        ``,
        `STORAGE_DRIVER=${data.storageDriver}`,
        `S3_ENDPOINT=${sanitizeEnvValue(data.s3Endpoint)}`,
        `S3_REGION=${sanitizeEnvValue(data.s3Region || 'auto')}`,
        `S3_BUCKET=${sanitizeEnvValue(data.s3Bucket)}`,
        `S3_ACCESS_KEY_ID=${sanitizeEnvValue(data.s3AccessKeyId)}`,
        `S3_SECRET_ACCESS_KEY=${sanitizeEnvValue(data.s3SecretAccessKey)}`,
        `S3_PUBLIC_BASE_URL=${sanitizeEnvValue(data.s3PublicBaseUrl)}`,
        `S3_FORCE_PATH_STYLE=false`,
        ``,
        `GITHUB_REPO=${sanitizeEnvValue(data.githubRepo)}`,
        `GITHUB_TOKEN=${sanitizeEnvValue(data.githubToken)}`,
        `PM2_APP_NAME=${effectivePm2}`,
        ``,
      ].join('\n');

      const envTmp = `${paths.envFile}.tmp`;
      fs.writeFileSync(envTmp, envLines, { mode: 0o600 });
      fs.renameSync(envTmp, paths.envFile);

      // 3. Write permanent lock & delete ALL install/setup files automatically
      fs.writeFileSync(
        paths.lockFile,
        JSON.stringify({ installedAt: new Date().toISOString(), version: '1.0.0' }, null, 2),
        { mode: 0o600 }
      );

      const cleanupTargets = [
        paths.setupKeyFile,
        path.join(paths.backendRoot, 'src', 'installer'),
        path.join(paths.repoRoot, 'frontend', 'src', 'features', 'install'),
        path.join(paths.repoRoot, 'scripts', 'bootstrap.sh'),
      ];
      for (const target of cleanupTargets) {
        try {
          if (fs.existsSync(target)) {
            fs.rmSync(target, { recursive: true, force: true });
          }
        } catch {
          // Non-fatal: .installed.lock already permanently disables Setup Mode
        }
      }

      // Note: also remove any stale frontend InstallWizard chunk from dist/assets
      try {
        const assetsDir = path.join(paths.frontendDist, 'assets');
        if (fs.existsSync(assetsDir)) {
          for (const file of fs.readdirSync(assetsDir)) {
            if (/^InstallWizardPage-.*\.js$/i.test(file)) {
              fs.unlinkSync(path.join(assetsDir, file));
            }
          }
        }
      } catch {
        // non-fatal
      }

      res.status(200).json({
        success: true,
        data: { installed: true, redirectUrl: '/login' },
        message: 'Installation complete! Setup files removed. Restarting into live mode...',
      });

      // 4. Exit cleanly so PM2 / cPanel auto-restarts directly in Production Mode
      setTimeout(() => {
        server.close(() => process.exit(0));
        setTimeout(() => process.exit(0), 1500).unref();
      }, 600);
    } catch (err) {
      installing = false;
      try {
        const envTmp = `${paths.envFile}.tmp`;
        if (fs.existsSync(envTmp)) fs.unlinkSync(envTmp);
      } catch {
        // ignore
      }
      await mongoose.disconnect().catch(() => {});
      return res.status(500).json({
        success: false,
        message: err?.message || 'Installation failed. Please verify your settings and try again.',
      });
    }
  });

  // Fallback for built frontend when accessed directly without external static root
  if (fs.existsSync(paths.frontendDist)) {
    app.use(express.static(paths.frontendDist));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(paths.frontendDist, 'index.html'));
    });
  }

  app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(503).json({
        success: false,
        setupRequired: true,
        message: 'Setup required. Please open /install to finish setup.',
      });
    }
    return res.redirect('/install');
  });

  const server = app.listen(port, () => {
    console.log('====================================================');
    console.log('  SETUP MODE ACTIVE — Initial Installation Required');
    console.log(`  Port      : ${port}`);
    console.log(`  Wizard    : /install`);
    if (setupKey) {
      console.log(`  Setup Key : ${setupKey}`);
    }
    console.log('====================================================');
  });

  return server;
}
