/**
 * optimize-r2.js
 * Convierte los PNGs de public/Portadas/ a WebP optimizado
 * y los sube a Cloudflare R2, reemplazando los archivos anteriores.
 *
 * Uso: node optimize-r2.js
 */

import 'dotenv/config';
import sharp from 'sharp';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { readdirSync, readFileSync } from 'fs';
import { join, extname, basename, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const required = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_KEY', 'R2_BUCKET', 'R2_PUBLIC_URL'];
const missing = required.filter(k => !process.env[k]);
if (missing.length) { console.error(`❌ Faltan: ${missing.join(', ')}`); process.exit(1); }

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_KEY,
  },
});

const portadasDir = join(__dirname, 'public', 'Portadas');
const files = readdirSync(portadasDir)
  .filter(f => /\.(png|jpe?g)$/i.test(f))
  .sort();

const base = process.env.R2_PUBLIC_URL.replace(/\/$/, '');
console.log(`\n🔄 Optimizando y subiendo ${files.length} imágenes a R2...\n`);

const results = [];

for (const file of files) {
  const inputPath = join(portadasDir, file);
  const nameWithoutExt = basename(file, extname(file));
  const key = `Portadas/${nameWithoutExt}.webp`;

  try {
    // Convertir a WebP (calidad 82, resize a max 800px de ancho)
    const webpBuffer = await sharp(inputPath)
      .resize({ width: 800, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    const originalKB = Math.round(readFileSync(inputPath).length / 1024);
    const newKB = Math.round(webpBuffer.length / 1024);
    const saving = Math.round((1 - newKB / originalKB) * 100);

    await s3.send(new PutObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key,
      Body: webpBuffer,
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=31536000, immutable',
    }));

    const url = `${base}/${key}`;
    console.log(`  ✅ ${file}`);
    console.log(`     ${originalKB} KB → ${newKB} KB (−${saving}%) → ${url}`);
    results.push({ original: file, nameWithoutExt, url });
  } catch (err) {
    console.error(`  ❌ ${file}: ${err.message}`);
  }
}

// ─── SQL para actualizar la DB ────────────────────────────────────────────────
console.log('\n─────────────────────────────────────────────────────────────────');
console.log('✅ Optimización completada.\n');
console.log('📋 Ejecuta este SQL en Railway para actualizar las URLs a .webp:\n');

for (const { nameWithoutExt, url } of results) {
  console.log(`UPDATE arcos SET portada = '${url}' WHERE portada ILIKE '%${nameWithoutExt}%';`);
}
