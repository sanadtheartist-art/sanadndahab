import crypto from 'node:crypto';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authorization = req.headers.authorization || '';
  const idToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  const adminUid = process.env.ADMIN_FIREBASE_UID;
  const firebaseApiKey = process.env.VITE_FIREBASE_API_KEY;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!idToken || !adminUid || !firebaseApiKey || !cloudName || !apiKey || !apiSecret) {
    return res.status(500).json({ error: 'Upload service is not configured' });
  }

  try {
    const lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    if (!lookup.ok) return res.status(401).json({ error: 'Unauthorized' });
    const account = await lookup.json();
    const uid = account.users?.[0]?.localId;
    if (!uid || uid !== adminUid) return res.status(403).json({ error: 'Forbidden' });

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'sanadndahab';
    const signature = crypto
      .createHash('sha1')
      .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
      .digest('hex');

    return res.status(200).json({ cloudName, apiKey, timestamp, signature, folder });
  } catch {
    return res.status(500).json({ error: 'Upload service unavailable' });
  }
}
