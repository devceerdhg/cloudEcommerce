import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const boolStr = z
  .string()
  .optional()
  .transform((v) => v === 'true' || v === '1');

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  APP_NAME: z.string().trim().min(1).default('Maison Rose'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).optional(),

  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  REDIS_URL: z.string().default(''),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  SERVER_URL: z.string().optional(),

  JWT_ACCESS_SECRET: z.string().min(1, 'JWT_ACCESS_SECRET is required'),
  JWT_REFRESH_SECRET: z.string().min(1, 'JWT_REFRESH_SECRET is required'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  TWO_FACTOR_ENC_KEY: z.string().default(''),

  // SSLCommerz
  SSLCZ_STORE_ID: z.string().default(''),
  SSLCZ_STORE_PASSWD: z.string().default(''),
  SSLCZ_IS_LIVE: boolStr,

  // bKash Tokenized Checkout
  BKASH_APP_KEY: z.string().default(''),
  BKASH_APP_SECRET: z.string().default(''),
  BKASH_USERNAME: z.string().default(''),
  BKASH_PASSWORD: z.string().default(''),
  BKASH_IS_LIVE: boolStr,

  // Nagad Direct Checkout
  NAGAD_MERCHANT_ID: z.string().default(''),
  NAGAD_PUBLIC_KEY: z.string().default(''),
  NAGAD_PRIVATE_KEY: z.string().default(''),
  NAGAD_IS_LIVE: boolStr,

  // Object storage (local | s3). Works with AWS S3, Cloudflare R2, MinIO, DigitalOcean Spaces.
  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  S3_ENDPOINT: z.string().default(''),
  S3_REGION: z.string().default('auto'),
  S3_BUCKET: z.string().default(''),
  S3_ACCESS_KEY_ID: z.string().default(''),
  S3_SECRET_ACCESS_KEY: z.string().default(''),
  S3_PUBLIC_BASE_URL: z.string().default(''),
  S3_FORCE_PATH_STYLE: boolStr,

  // Monitoring
  SENTRY_DSN: z.string().default(''),
  CORS_ORIGINS: z.string().default(''),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(2),

  // Private GitHub Releases Auto-Update
  GITHUB_REPO: z.string().default(''),
  GITHUB_TOKEN: z.string().default(''),
  PM2_APP_NAME: z.string().default(''),

  // Cloud E Hub License & Marketplace Bridge
  DEPLOYMENT_MODE: z.enum(['SAAS_MANAGED', 'SELF_HOSTED']).default('SELF_HOSTED'),
  SITE_ID: z.string().default(''),
  LICENSE_KEY: z.string().default(''),
  HUB_PORTAL_URL: z.string().default('https://ecom.cloudetech.org'),
  HUB_PUBLIC_KEY: z.string().default(''),
  THEME_PORTAL_URL: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid environment configuration:\n${details}`);
}

const raw = parsed.data;

// Stricter checks enforced only in production
if (raw.NODE_ENV === 'production') {
  const prodIssues = [];
  if (raw.JWT_ACCESS_SECRET.length < 32) prodIssues.push('JWT_ACCESS_SECRET must be at least 32 characters in production');
  if (raw.JWT_REFRESH_SECRET.length < 32) prodIssues.push('JWT_REFRESH_SECRET must be at least 32 characters in production');
  if (!raw.SERVER_URL) prodIssues.push('SERVER_URL is required in production');
  if (raw.STORAGE_DRIVER === 's3' && (!raw.S3_BUCKET || !raw.S3_ACCESS_KEY_ID || !raw.S3_SECRET_ACCESS_KEY)) {
    prodIssues.push('S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY are required when STORAGE_DRIVER=s3');
  }
  if (prodIssues.length > 0) {
    throw new Error(`Production environment check failed:\n${prodIssues.map((m) => `  - ${m}`).join('\n')}`);
  }
}

export const env = {
  port: raw.PORT,
  nodeEnv: raw.NODE_ENV,
  appName: raw.APP_NAME,
  logLevel: raw.LOG_LEVEL || (raw.NODE_ENV === 'test' ? 'silent' : raw.NODE_ENV === 'production' ? 'info' : 'debug'),
  mongoUri: raw.MONGO_URI,
  redisUrl: raw.REDIS_URL,
  clientUrl: raw.CLIENT_URL,
  corsOrigins: raw.CORS_ORIGINS
    ? raw.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
    : [raw.CLIENT_URL],
  trustProxy: raw.TRUST_PROXY,
  cookieSameSite: raw.COOKIE_SAMESITE,
  jwtAccessSecret: raw.JWT_ACCESS_SECRET,
  jwtRefreshSecret: raw.JWT_REFRESH_SECRET,
  jwtAccessExpiresIn: raw.JWT_ACCESS_EXPIRES_IN,
  jwtRefreshExpiresIn: raw.JWT_REFRESH_EXPIRES_IN,
  twoFactorEncKey: raw.TWO_FACTOR_ENC_KEY,
  serverUrl: raw.SERVER_URL || `http://localhost:${raw.PORT}`,
  sslczStoreId: raw.SSLCZ_STORE_ID,
  sslczStorePasswd: raw.SSLCZ_STORE_PASSWD,
  sslczIsLive: raw.SSLCZ_IS_LIVE,
  bkashAppKey: raw.BKASH_APP_KEY,
  bkashAppSecret: raw.BKASH_APP_SECRET,
  bkashUsername: raw.BKASH_USERNAME,
  bkashPassword: raw.BKASH_PASSWORD,
  bkashIsLive: raw.BKASH_IS_LIVE,
  nagadMerchantId: raw.NAGAD_MERCHANT_ID,
  nagadPublicKey: raw.NAGAD_PUBLIC_KEY,
  nagadPrivateKey: raw.NAGAD_PRIVATE_KEY,
  nagadIsLive: raw.NAGAD_IS_LIVE,
  storageDriver: raw.STORAGE_DRIVER,
  s3Endpoint: raw.S3_ENDPOINT,
  s3Region: raw.S3_REGION,
  s3Bucket: raw.S3_BUCKET,
  s3AccessKeyId: raw.S3_ACCESS_KEY_ID,
  s3SecretAccessKey: raw.S3_SECRET_ACCESS_KEY,
  s3PublicBaseUrl: raw.S3_PUBLIC_BASE_URL,
  s3ForcePathStyle: raw.S3_FORCE_PATH_STYLE,
  sentryDsn: raw.SENTRY_DSN,
  githubRepo: raw.GITHUB_REPO,
  githubToken: raw.GITHUB_TOKEN,
  pm2AppName: raw.PM2_APP_NAME,
  deploymentMode: raw.DEPLOYMENT_MODE,
  siteId: raw.SITE_ID,
  licenseKey: raw.LICENSE_KEY,
  hubPortalUrl: raw.HUB_PORTAL_URL.replace(/\/+$/, ''),
  hubPublicKey: raw.HUB_PUBLIC_KEY,
  themePortalUrl: raw.THEME_PORTAL_URL.replace(/\/+$/, ''),
};
