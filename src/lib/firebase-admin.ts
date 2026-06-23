import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'fs';
import path from 'path';

const firebaseConfig = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8')
);

const apps = getApps();
const app = apps.length === 0 ? initializeApp({
  projectId: firebaseConfig.projectId,
}) : apps[0];

export const adminAuth = getAuth(app);
export default app;
