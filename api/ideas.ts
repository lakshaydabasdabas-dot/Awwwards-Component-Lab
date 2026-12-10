import crypto from 'node:crypto';
import { MongoClient } from 'mongodb';
import type { Collection } from 'mongodb';

/**
 * Vercel Serverless Function: GET / POST / DELETE /api/ideas
 * Shared community ideas store backed by MongoDB Atlas.
 */

declare const process: {
  env: Record<string, string | undefined>;
};

const VALID_MODES = new Set(['cursor', 'scroll', 'both']);
const VALID_CATEGORIES = new Set([
  '01-heroes',
  '02-navigation',
  '03-typography',
  '04-cards',
  '05-galleries',
  '06-scroll',
  '07-buttons',
  '08-data-viz',
  '09-ecommerce',
  '10-editorial',
  '11-forms',
  '12-footers',
  '13-experimental',
  '14-spatial-3d',
]);

interface StoredIdea {
  id: string;
  title: string;
  mode: 'cursor' | 'scroll' | 'both';
  category: string;
  concept: string;
  code?: string;
  author: string;
  createdAt: string;
  createdAtMs: number;
}

const g = globalThis as typeof globalThis & {
  __aclMongoPromise?: Promise<MongoClient>;
};

async function getIdeasCollection(): Promise<Collection<StoredIdea> | null> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) return null;

  if (!g.__aclMongoPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5000,
      maxIdleTimeMS: 15000,
    });
    g.__aclMongoPromise = client.connect().catch((err) => {
      g.__aclMongoPromise = undefined;
      throw err;
    });
  }

  const client = await g.__aclMongoPromise;
  const dbName = process.env.MONGODB_DB?.trim() || 'awwwards_component_lab';
  return client.db(dbName).collection<StoredIdea>('ideas');
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function cleanText(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

export async function GET(): Promise<Response> {
  try {
    const col = await getIdeasCollection();
    if (!col) {
      return json({ configured: false, items: [], error: 'MONGODB_URI is not configured.' }, 503);
    }

    const docs = await col
      .find({}, { projection: { _id: 0, createdAtMs: 0 } })
      .sort({ createdAtMs: -1 })
      .limit(100)
      .toArray();

    return json({ configured: true, items: docs }, 200);
  } catch {
    return json({ error: 'Failed to load shared ideas.' }, 500);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const col = await getIdeasCollection();
    if (!col) {
      return json({ configured: false, error: 'MONGODB_URI is not configured.' }, 503);
    }

    let body: Record<string, unknown>;
    try {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return json({ error: 'Invalid JSON object.' }, 400);
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return json({ error: 'Malformed JSON body.' }, 400);
    }

    // Reject automated bot submissions silently if honeypot field is filled
    if (cleanText(body.botcheck, 50)) {
      return json({ ok: true }, 202);
    }

    const title = cleanText(body.title, 100);
    const concept = cleanText(body.concept, 1500);
    const code = cleanText(body.code, 25000);
    const author = cleanText(body.author, 60) || '@contributor';
    const rawMode = cleanText(body.mode, 16);
    const rawCategory = cleanText(body.category, 32);

    if (!title || (!concept && !code)) {
      return json({ error: 'Title and either an idea description or TSX code are required.' }, 400);
    }
    if (!VALID_MODES.has(rawMode)) {
      return json({ error: 'Invalid interaction mode.' }, 400);
    }

    const now = Date.now();
    const doc: StoredIdea = {
      id: `idea-${crypto.randomUUID()}`,
      title,
      mode: rawMode as StoredIdea['mode'],
      category: VALID_CATEGORIES.has(rawCategory) ? rawCategory : '01-heroes',
      concept: concept || 'Shared TSX component code.',
      ...(code ? { code } : {}),
      author,
      createdAt: new Date(now).toISOString().slice(0, 10),
      createdAtMs: now,
    };

    await col.insertOne(doc);
    const { createdAtMs: _ts, ...publicItem } = doc;
    return json({ configured: true, item: publicItem }, 201);
  } catch {
    return json({ error: 'Failed to save shared idea.' }, 500);
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const adminSecret = process.env.IDEAS_ADMIN_SECRET?.trim();
  if (!adminSecret) {
    return json({ error: 'Admin moderation secret not configured.' }, 403);
  }
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const enc = new TextEncoder();
  const a = enc.encode(token);
  const b = enc.encode(adminSecret);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return json({ error: 'Unauthorized.' }, 401);
  }

  const id = new URL(request.url).searchParams.get('id')?.trim();
  if (!id) return json({ error: 'Missing id query parameter.' }, 400);

  const col = await getIdeasCollection();
  if (!col) return json({ error: 'MONGODB_URI is not configured.' }, 503);

  const res = await col.deleteOne({ id });
  return json({ deleted: res.deletedCount === 1 }, res.deletedCount === 1 ? 200 : 404);
}

/** Shared Web Request entry point reused by Netlify Functions v2 (`netlify/functions/ideas.ts`). */
export async function handleIdeasRequest(request: Request): Promise<Response> {
  switch (request.method.toUpperCase()) {
    case 'GET':
      return GET();
    case 'POST':
      return POST(request);
    case 'DELETE':
      return DELETE(request);
    case 'OPTIONS':
      return new Response(null, { status: 204, headers: { Allow: 'GET, POST, DELETE, OPTIONS' } });
    default:
      return json({ error: 'Method not allowed.' }, 405);
  }
}
