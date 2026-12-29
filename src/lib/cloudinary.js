import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth } from './firebase-auth';
import { db } from './firebase';

/**
 * Requests a short-lived signed upload payload from /api/cloudinary-sign.
 * The serverless function verifies the signed-in admin's Firebase ID token.
 */
const requestUploadSignature = async () => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in as admin to upload images.');
  }

  const idToken = await user.getIdToken();
  const signRes = await fetch('/api/cloudinary-sign', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!signRes.ok) {
    let reason = signRes.statusText;
    try {
      const body = await signRes.json();
      if (body?.error) reason = body.error;
    } catch {
      // Keep statusText if body is not JSON
    }
    throw new Error(`Could not sign upload (${signRes.status}): ${reason}`);
  }

  return signRes.json();
};

/**
 * Uploads a file or remote URL to Cloudinary using a server-signed request.
 * @param {File | string} fileOrUrl - The file object or remote URL string
 * @returns {Promise<string>} The secure Cloudinary URL
 */
export const uploadToCloudinary = async (fileOrUrl) => {
  const { cloudName, apiKey, timestamp, folder, signature } = await requestUploadSignature();
  const uploadUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;

  const formData = new FormData();
  formData.append('file', fileOrUrl);
  formData.append('api_key', apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('signature', signature);
  if (folder) formData.append('folder', folder);

  const res = await fetch(uploadUrl, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Cloudinary upload failed: ${err}`);
  }

  const data = await res.json();
  const imageUrl = data.secure_url;

  try {
    await addDoc(collection(db, 'mediaLibrary'), {
      url: imageUrl,
      publicId: data.public_id,
      storage: 'cloudinary',
      createdAt: serverTimestamp(),
      type: data.resource_type || 'image',
      format: data.format || 'unknown',
    });
  } catch (err) {
    console.error('Failed to save to mediaLibrary in Firestore', err);
  }

  return imageUrl;
};
