import { env } from "cloudflare:workers";

type RuntimeEnv = Cloudflare.Env & {
  MEDIA?: R2Bucket;
};

export function getBindings(): RuntimeEnv {
  return env as RuntimeEnv;
}

export function requireDb(): D1Database {
  const { DB } = getBindings();
  if (!DB) {
    throw new Error("D1 database binding (DB) is not configured.");
  }
  return DB;
}

export function getOptionalDb(): D1Database | null {
  try {
    const { DB } = getBindings();
    return DB ?? null;
  } catch {
    return null;
  }
}

export function requireMediaBucket(): R2Bucket {
  const { MEDIA } = getBindings();
  if (!MEDIA) {
    throw new Error("R2 bucket binding (MEDIA) is not configured.");
  }
  return MEDIA;
}

export function getOptionalMediaBucket(): R2Bucket | null {
  try {
    const { MEDIA } = getBindings();
    return MEDIA ?? null;
  } catch {
    return null;
  }
}
