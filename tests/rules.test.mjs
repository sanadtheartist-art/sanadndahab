import { readFile } from 'node:fs/promises';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing';

const projectId = process.env.FIREBASE_PROJECT_ID || 'rules-test-project';
const testEnv = await initializeTestEnvironment({
  projectId,
  firestore: {
    rules: await readFile(new URL('../firestore.rules', import.meta.url), 'utf8'),
  },
});

const published = testEnv.unauthenticatedContext().firestore();
const draft = testEnv.unauthenticatedContext().firestore();
const admin = testEnv.authenticatedContext('ADMIN_FIREBASE_UID').firestore();
const other = testEnv.authenticatedContext('someone-else').firestore();

await testEnv.withSecurityRulesDisabled(async context => {
  const db = context.firestore();
  const { doc, setDoc } = await import('firebase/firestore');
  await setDoc(doc(db, 'projects', 'published'), { title: 'Published', status: 'published' });
  await setDoc(doc(db, 'projects', 'draft'), { title: 'Draft', status: 'draft' });
  await setDoc(doc(db, 'settings', 'global'), { artistName: 'Sanad' });
});

const { doc, getDoc, setDoc, deleteDoc } = await import('firebase/firestore');

await assertSucceeds(getDoc(doc(published, 'projects', 'published')));
await assertFails(getDoc(doc(draft, 'projects', 'draft')));
await assertSucceeds(getDoc(doc(published, 'settings', 'global')));
await assertSucceeds(setDoc(doc(admin, 'projects', 'admin-write'), { status: 'published' }));
await assertFails(setDoc(doc(other, 'projects', 'other-write'), { status: 'published' }));
await assertFails(deleteDoc(doc(other, 'projects', 'published')));

await testEnv.cleanup();
