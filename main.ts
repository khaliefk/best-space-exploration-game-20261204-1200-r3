// Entrypoint serah-terima DRIFT ATLAS untuk make.fun.
//
// Tugas program ini sempit: pindahkan isi game/ dan screenshots/ dari folder
// repo ke folder keluaran, lalu hasilkan dossier.json di folder keluaran itu
// memakai pembangun dossier dari modul vendor. Semua batas dossier ditetapkan
// di sini agar keluaran yang diserahkan persis mengikuti gerbang bounty.

import * as berkas from 'node:fs';
import * as jalur from 'node:path';
import { fileURLToPath } from 'node:url';
import * as kit from './vendor/makefun-game.ts';

// Folder repo diturunkan dari lokasi berkas ini sendiri, bukan dari cwd,
// supaya program tetap benar dari mana pun ia dijalankan.
const akarRepo: string = jalur.dirname(fileURLToPath(import.meta.url));

// Folder keluaran datang dari lingkungan; tanpa itu, pakai /output.
const alamatKeluaran: string | undefined = process.env.MAKEFUN_OUTPUT_DIR;
const folderKeluaran: string =
  alamatKeluaran !== undefined && alamatKeluaran.length > 0 ? alamatKeluaran : '/output';

// Batas-batas yang mengikat dossier: teks, gambar tangkapan layar, dan pohon game.
const batasDossier: kit.DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function siapkanFolder(tujuan: string): void {
  berkas.mkdirSync(tujuan, { recursive: true });
}

function pindahkanPohon(sumber: string, tujuan: string): void {
  berkas.cpSync(sumber, tujuan, { recursive: true });
}

function apakahFolder(kandidat: string): boolean {
  try {
    return berkas.statSync(kandidat).isDirectory();
  } catch {
    return false;
  }
}

// Siapkan folder keluaran, lalu salin pohon game ke dalamnya.
siapkanFolder(folderKeluaran);
pindahkanPohon(jalur.join(akarRepo, 'game'), jalur.join(folderKeluaran, 'game'));

// Folder screenshots di keluaran selalu dibuat; isinya hanya disalin bila
// repo memang punya folder screenshots.
const sumberTangkapan: string = jalur.join(akarRepo, 'screenshots');
const tujuanTangkapan: string = jalur.join(folderKeluaran, 'screenshots');
siapkanFolder(tujuanTangkapan);
const tangkapanIkut: boolean = apakahFolder(sumberTangkapan);
if (tangkapanIkut) {
  pindahkanPohon(sumberTangkapan, tujuanTangkapan);
}

// Bangun dossier dari folder keluaran yang baru disiapkan, simpan sebagai
// dossier.json, dan laporkan hasilnya dalam satu baris.
try {
  const paketDossier: Uint8Array = kit.buildDossier(folderKeluaran, batasDossier);
  berkas.writeFileSync(jalur.join(folderKeluaran, 'dossier.json'), paketDossier);
  const keteranganTangkapan: string = tangkapanIkut
    ? 'screenshots ikut tersalin'
    : 'screenshots tidak ada untuk disalin';
  console.log(`dossier.json tertulis (${paketDossier.byteLength} byte); ${keteranganTangkapan}.`);
} catch (galat) {
  if (galat instanceof kit.DossierError) {
    console.error(`Dossier tidak dapat dibuat: ${galat.message}`);
    process.exitCode = 1;
  } else {
    throw galat;
  }
}
