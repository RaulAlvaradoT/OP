/**
 * upload-r2.js
 * Sube todas las imágenes de public/Portadas/ a Cloudflare R2.
 *
 * Uso:
 *   node upload-r2.js
 *
 * Variables de entorno requeridas (en .env):
 *   R2_ACCOUNT_ID      → ID de tu cuenta Cloudflare
 *   R2_ACCESS_KEY_ID   → Access Key del token R2
 *   R2_SECRET_KEY      → Secret Key del token R2
 *   R2_BUCKET          → Nombre del bucket (ej: onepace-portadas)
 *   R2_PUBLIC_URL      → URL pública del bucket (ej: https://pub-xxx.r2.dev)
 */

import 'dotenv/config';
import { S3Client, PutObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { readdirSync, readFileSync } from 'fs';
import { join, extname, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── Validar variables de entorno ────────────────────────────────────────────
const required = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_KEY', 'R2_BUCKET', 'R2_PUBLIC_URL'];
const missing = required.filter(k => !process.env[k]);
if (missing.length) {
  console.error(`❌ Faltan variables de entorno: ${missing.join(', ')}`);
  console.error('   Añádelas a tu archivo .env');
  process.exit(1);
}

const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_KEY,
  R2_BUCKET,
  R2_PUBLIC_URL,
} = process.env;

// ─── Cliente R2 (compatible con S3) ──────────────────────────────────────────
const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_KEY,
  },
});

// ─── Tipos MIME ───────────────────────────────────────────────────────────────
const MIME = {
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif':  'image/gif',
  '.avif': 'image/avif',
};

// ─── Subir imágenes ───────────────────────────────────────────────────────────
const portadasDir = join(__dirname, 'public', 'Portadas');
const files = readdirSync(portadasDir)
  .filter(f => Object.keys(MIME).includes(extname(f).toLowerCase()))
  .sort();

if (files.length === 0) {
  console.log('No se encontraron imágenes en public/Portadas/');
  process.exit(0);
}

console.log(`\n📦 Subiendo ${files.length} imágenes a R2 bucket "${R2_BUCKET}"...\n`);

const results = [];

for (const file of files) {
  const filePath = join(portadasDir, file);
  const key = `Portadas/${file}`;
  const contentType = MIME[extname(file).toLowerCase()] || 'application/octet-stream';

  try {
    await s3.send(new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: readFileSync(filePath),
      ContentType: contentType,
      // Cache de 1 año para imágenes estáticas
      CacheControl: 'public, max-age=31536000, immutable',
    }));

    const publicUrl = `${R2_PUBLIC_URL.replace(/\/$/, '')}/${key}`;
    console.log(`  ✅ ${file}`);
    console.log(`     → ${publicUrl}`);
    results.push({ file, key, url: publicUrl });
  } catch (err) {
    console.error(`  ❌ ${file}: ${err.message}`);
  }
}

// ─── Mostrar SQL para actualizar la DB ───────────────────────────────────────
console.log('\n─────────────────────────────────────────────────────────────────');
console.log('✅ Subida completada.\n');
console.log('📋 Copia estas URLs para actualizar tu base de datos:\n');

for (const { file, url } of results) {
  // Nombre del arco = nombre del archivo sin extensión
  const nombre = file.replace(/\.[^.]+$/, '');
  console.log(`UPDATE arcos SET portada = '${url}' WHERE portada ILIKE '%${nombre}%' OR portada ILIKE '%${nombre.toLowerCase()}%';`);
}

console.log('\nO ejecuta en psql / tu cliente SQL cada sentencia de arriba.');
console.log('\n⚠️  Después de verificar que las URLs funcionan, puedes borrar public/Portadas/ del deploy.');
