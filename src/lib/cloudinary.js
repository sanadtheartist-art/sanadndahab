import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

import { auth } from './firebase-auth';

/**
 * Uploads a file or a remote URL to Cloudinary
 * @param {File | string} fileOrUrl - The file object or remote URL string
 * @returns {Promise<string>} The secure Cloudinary URL
 */
export const uploadToCloudinary = async (fileOrUrl) => {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in before uploading');
  const idToken = await user.getIdToken();

  const formData = new FormData();
  formData.append('file', fileOrUrl); // Cloudinary accepts file objects or URL strings
  const res = await fetch('/api/cloudinary-sign', {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ fileUrl: typeof fileOrUrl === 'string' ? fileOrUrl : null }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error('Cloudinary upload authorization failed');
  }
  const signed = await res.json();
  const uploadForm = new FormData();
  uploadForm.append('file', fileOrUrl);
  uploadForm.append('api_key', signed.apiKey);
  uploadForm.append('timestamp', signed.timestamp);
  uploadForm.append('signature', signed.signature);
  uploadForm.append('folder', signed.folder);
  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, {
    method: 'POST',
    body: uploadForm,
  });
  if (!uploadRes.ok) throw new Error('Cloudinary upload failed');
  const data = await uploadRes.json();
  const imageUrl = data.secure_url;

  // Save to Firestore media library
  try {
    await addDoc(collection(db, 'mediaLibrary'), {
      url: imageUrl,
      publicId: data.public_id,
      storage: 'cloudinary',
      createdAt: serverTimestamp(),
      type: data.resource_type || 'image',
      format: data.format || 'unknown'
    });
  } catch (err) {
    console.error('Failed to save to mediaLibrary in Firestore', err);
    // Continue even if Firestore fails, return the image URL
  }

  return imageUrl;
};
