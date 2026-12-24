// Loyiha papkalari: kompilyatsiyadan keyin bu fayl backend/dist/src/paths.js bo'ladi,
// shuning uchun backend papkasi ikki daraja yuqorida turadi.
import path from 'path';

export const BACKEND_ROOT = path.resolve(__dirname, '..', '..');
export const REPO_ROOT = path.resolve(BACKEND_ROOT, '..');

// Nisbiy yo'llar (masalan .env dagi DB_PATH=data/app.db) backend papkasiga nisbatan olinadi —
// server qaysi papkadan ishga tushirilishidan qat'i nazar baza bir joyda qoladi.
export const fromBackend = (p: string): string => path.resolve(BACKEND_ROOT, p);

// React frontend build natijasi (npm run build → frontend/dist). STATIC_DIR bilan almashtirish mumkin.
export const FRONTEND_DIST = process.env.STATIC_DIR ? fromBackend(process.env.STATIC_DIR) : path.join(REPO_ROOT, 'frontend', 'dist');

// .env: ishga tushirilgan papkadagi, loyiha ildizidagi va backend papkasidagi (bor bo'lsa). Avval berilgan qiymat ustun.
export function loadEnv(): void {
  for (const f of [undefined, path.join(REPO_ROOT, '.env'), path.join(BACKEND_ROOT, '.env')]) {
    try { process.loadEnvFile(f); } catch { /* fayl yo'q */ }
  }
}
