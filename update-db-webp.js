import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
const base = 'https://pub-cd22568b56a4438d91ef9f95dc204349.r2.dev/Portadas';

const updates = [
  ['ARABASTA.webp', 'ARABASTA'],
  ['CAKE.webp', 'CAKE'],
  ['DRUM.webp', 'DRUM'],
  ['Dressrosa.webp', 'Dressrosa'],
  ['EASTBLUE.webp', 'EASTBLUE'],
  ['GYOJIN.webp', 'GYOJIN'],
  ['MARINEFORD.webp', 'MARINEFORD'],
  ['PUNK.webp', 'PUNK'],
  ['SKYPIEA.webp', 'SKYPIEA'],
  ['THRILLER.webp', 'THRILLER'],
  ['WANO.webp', 'WANO'],
  ['WATER7.webp', 'WATER7'],
  ['ZOU.webp', 'ZOU'],
];

let ok = 0;
for (const [file, pattern] of updates) {
  const { rowCount } = await pool.query(
    'UPDATE arcos SET portada = $1 WHERE portada ILIKE $2',
    [`${base}/${file}`, `%${pattern}%`]
  );
  console.log(rowCount > 0 ? '✅' : '⚠️  (0 filas)', file);
  if (rowCount > 0) ok++;
}
console.log(`\nActualizados: ${ok}/${updates.length}`);
await pool.end();
