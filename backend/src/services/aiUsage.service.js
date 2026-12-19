import mongoose from 'mongoose';

const DEFAULT_DAILY_LIMITS = {
  gemini: 250,
  groq: 14400,
};

function getTodayKey() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}

function getCollection() {
  return mongoose.connection.db.collection('ai_usage_metrics');
}

function makeKeyId(provider, keyItem) {
  return String(keyItem?.id || keyItem?.label || `${provider}-default`).slice(0, 80);
}

/**
 * Atomically record an AI API request outcome in MongoDB.
 * Never throws so tracking cannot break AI chat or funnel cloning.
 */
export async function recordAiUsage({
  provider,
  keyItem,
  model = '',
  statusCode = 200,
  ok = true,
  errorMsg = '',
}) {
  try {
    if (mongoose.connection.readyState !== 1) return;
    const dateKey = getTodayKey();
    const prov = provider === 'groq' ? 'groq' : 'gemini';
    const keyId = makeKeyId(prov, keyItem);
    const keyLabel = String(keyItem?.label || keyId).slice(0, 80);

    const statusLabel = ok
      ? 'OK'
      : statusCode === 429
      ? 'RATE_LIMITED'
      : statusCode === 503
      ? 'HIGH_DEMAND'
      : 'ERROR';

    await getCollection().updateOne(
      { dateKey, provider: prov, keyId },
      {
        $inc: {
          requests: 1,
          succeeded: ok ? 1 : 0,
          rateLimited: statusCode === 429 ? 1 : 0,
          highDemand: statusCode === 503 ? 1 : 0,
          errors: !ok && statusCode !== 429 && statusCode !== 503 ? 1 : 0,
        },
        $set: {
          keyLabel,
          lastModel: String(model || ''),
          lastStatus: statusLabel,
          lastError: ok ? '' : String(errorMsg || '').slice(0, 220),
          lastUsedAt: new Date(),
        },
        $setOnInsert: {
          dateKey,
          provider: prov,
          keyId,
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );
  } catch {
    // Non-fatal
  }
}

export async function getAiUsageSummary(cfg = null) {
  const dateKey = getTodayKey();
  const docs =
    mongoose.connection.readyState === 1
      ? await getCollection().find({ dateKey }).toArray()
      : [];

  const buildProvider = (provider, rawKeys = []) => {
    const defaultLimit = DEFAULT_DAILY_LIMITS[provider] || 250;
    const provDocs = docs.filter((d) => d.provider === provider);
    const byKey = new Map(provDocs.map((d) => [d.keyId, d]));

    const keys = (Array.isArray(rawKeys) ? rawKeys : []).map((k, idx) => {
      const keyId = makeKeyId(provider, k);
      const stat = byKey.get(keyId) || null;
      const used = Number(stat?.requests || 0);
      const dailyLimit = Number(k?.dailyLimit) > 0 ? Number(k.dailyLimit) : defaultLimit;
      const pct = Math.min(100, Math.round((used / dailyLimit) * 100));
      return {
        keyId,
        label: k?.label || `Key ${idx + 1}`,
        enabled: k?.enabled !== false,
        used,
        succeeded: Number(stat?.succeeded || 0),
        rateLimited: Number(stat?.rateLimited || 0),
        highDemand: Number(stat?.highDemand || 0),
        errors: Number(stat?.errors || 0),
        dailyLimit,
        pct,
        lastModel: stat?.lastModel || '',
        lastStatus: stat?.lastStatus || 'IDLE',
        lastError: stat?.lastError || '',
        lastUsedAt: stat?.lastUsedAt || null,
      };
    });

    const totalUsed = keys.reduce((s, k) => s + k.used, 0);
    const activeCount = Math.max(1, keys.filter((k) => k.enabled).length);
    const totalLimit =
      keys.filter((k) => k.enabled).reduce((s, k) => s + k.dailyLimit, 0) ||
      defaultLimit * activeCount;

    return {
      provider,
      defaultDailyLimit: defaultLimit,
      totalUsed,
      totalLimit,
      totalPct: Math.min(100, Math.round((totalUsed / Math.max(1, totalLimit)) * 100)),
      keys,
    };
  };

  return {
    dateKey,
    gemini: buildProvider('gemini', cfg?.aiGeminiKeys || []),
    groq: buildProvider('groq', cfg?.aiGroqKeys || []),
  };
}

export async function resetAiUsageSummary({ provider = 'all' } = {}) {
  if (mongoose.connection.readyState !== 1) return { deletedCount: 0 };
  const dateKey = getTodayKey();
  const filter = { dateKey };
  if (provider === 'gemini' || provider === 'groq') {
    filter.provider = provider;
  }
  const res = await getCollection().deleteMany(filter);
  return { deletedCount: res.deletedCount || 0, dateKey };
}
