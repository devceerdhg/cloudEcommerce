import mongoose from 'mongoose';

const webStatBucketSchema = new mongoose.Schema(
  {
    // Truncated to start of minute (UTC)
    bucket: { type: Date, required: true, unique: true, index: true },

    requests: { type: Number, default: 0 },
    bytes: { type: Number, default: 0 },
    visits: { type: Number, default: 0 },
    cacheHits: { type: Number, default: 0 },
    cacheMisses: { type: Number, default: 0 },

    status2xx: { type: Number, default: 0 },
    status3xx: { type: Number, default: 0 },
    status4xx: { type: Number, default: 0 },
    status5xx: { type: Number, default: 0 },
    status401: { type: Number, default: 0 },
    status403: { type: Number, default: 0 },
    status404: { type: Number, default: 0 },
    status429: { type: Number, default: 0 },

    latencySum: { type: Number, default: 0 },
    latencyCount: { type: Number, default: 0 },
    latencyMax: { type: Number, default: 0 },
    slowCount: { type: Number, default: 0 },

    // Lightweight maps for breakdowns / grouping (keys sanitized without dots/$)
    methods: { type: Map, of: Number, default: {} },
    devices: { type: Map, of: Number, default: {} },
    browsers: { type: Map, of: Number, default: {} },
    countries: { type: Map, of: Number, default: {} },
    cfPops: { type: Map, of: Number, default: {} },
    paths: { type: Map, of: Number, default: {} },
    errorPaths: { type: Map, of: Number, default: {} },
    referrers: { type: Map, of: Number, default: {} },
    pathLatencySum: { type: Map, of: Number, default: {} },
    pathLatencyCount: { type: Map, of: Number, default: {} },
    deviceBytes: { type: Map, of: Number, default: {} },
    countryBytes: { type: Map, of: Number, default: {} },
    methodBytes: { type: Map, of: Number, default: {} },
    statusBytes: { type: Map, of: Number, default: {} },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

// Auto-expire minute buckets after 30 days to keep DB compact
webStatBucketSchema.index({ bucket: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export const WebStatBucket = mongoose.model('WebStatBucket', webStatBucketSchema);
