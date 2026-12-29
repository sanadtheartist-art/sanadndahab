import crypto from 'node:crypto';

const CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts = null;
let certsExpiresAt = 0;

function base64UrlDecode(segment) {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

async function getGoogleCerts() {
  const now = Date.now();
  if (cachedCerts && now < certsExpiresAt) return cachedCerts;
  const response = await fetch(CERTS_URL);
  if (!response.ok) throw new Error('Could not fetch Firebase signing certificates.');
  const maxAgeMatch = (response.headers.get('cache-control') || '').match(/max-age=(\d+)/i);
  cachedCerts = await response.json();
  certsExpiresAt = now + (maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000);
  return cachedCerts;
}

async function verifyAdminToken(token, projectId, adminUid) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Malformed token.');
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(base64UrlDecode(headerB64).toString('utf8'));
  const payload = JSON.parse(base64UrlDecode(payloadB64).toString('utf8'));
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Invalid algorithm.');
  const cert = (await getGoogleCerts())[header.kid];
  if (!cert) throw new Error('Unknown key ID.');
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  if (!verifier.verify(cert, base64UrlDecode(signatureB64))) throw new Error('Bad signature.');
  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.exp <= nowSec || payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Token validation failed.');
  }
  if (payload.sub !== adminUid) throw new Error('Admin account required.');
}

/**
 * Triggers a static site rebuild using a server-side Vercel Deploy Hook URL.
 * The deploy hook URL is NEVER exposed to the browser bundle.
 */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const hookUrl = process.env.VERCEL_DEPLOY_HOOK_URL;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const adminUid = process.env.ADMIN_UID;
  if (!hookUrl || !projectId || !adminUid) {
    return res.status(500).json({ error: 'Rebuild hook environment variables are not configured.' });
  }

  const authMatch = (req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
  if (!authMatch) return res.status(401).json({ error: 'Missing bearer token.' });

  try {
    await verifyAdminToken(authMatch[1], projectId, adminUid);
  } catch (err) {
    return res.status(403).json({ error: err.message });
  }

  const hookRes = await fetch(hookUrl, { method: 'POST' });
  if (!hookRes.ok) {
    return res.status(502).json({ error: 'Host deploy hook rejected the request.' });
  }
  return res.status(200).json({ ok: true, message: 'Rebuild triggered.' });
}
