import fs from 'node:fs';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import mongoose from 'mongoose';
import Photo from '../models/Photo.js';

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function cloudinaryTransformUrl(url, transforms) {
  const marker = '/image/upload/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;
  return `${url.slice(0, idx + marker.length)}${transforms}/${url.slice(idx + marker.length)}`;
}

async function main() {
  const rootDir = process.cwd();
  loadEnvFile(path.join(rootDir, '.env'));
  loadEnvFile(path.join(rootDir, '.env.local'));

  const {
    MONGODB_URI,
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET,
  } = process.env;

  if (!MONGODB_URI) throw new Error('MONGODB_URI is required in .env');
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new Error('Cloudinary env vars are required in .env');
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });

  const htmlPath = path.join(rootDir, 'index_1.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  const humayunMatch = html.match(
    /\.thumb-humayun\{background:url\((data:image\/[^;]+;base64,[A-Za-z0-9+/=]+)\)/
  );
  const homeMatches = Array.from(
    html.matchAll(/<div class="ph"><img[^>]*src="(data:image\/[^;]+;base64,[A-Za-z0-9+/=]+)"[^>]*><\/div>/g)
  ).map((m) => m[1]);

  if (!humayunMatch && homeMatches.length === 0) {
    throw new Error('No base64 images found in index_1.html');
  }

  console.log(
    `Found ${humayunMatch ? 1 : 0} project thumbnail and ${homeMatches.length} home photos in index_1.html.`
  );

  await mongoose.connect(MONGODB_URI, { bufferCommands: false });

  if (humayunMatch) {
    const res = await cloudinary.uploader.upload(humayunMatch[1], {
      folder: 'arun-site/projects',
      public_id: 'humayun-tomb-thumb',
      overwrite: true,
      resource_type: 'image',
    });

    const optimizedThumb = cloudinaryTransformUrl(
      res.secure_url,
      'f_auto,q_auto,w_1200,c_limit'
    );

    const portfolioPath = path.join(rootDir, 'data', 'portfolio.js');
    let portfolioSource = fs.readFileSync(portfolioPath, 'utf8');
    portfolioSource = portfolioSource.replace(
      /(slug:\s*'yahan'[\s\S]*?thumbUrl:\s*)(?:null|'[^']*')/,
      `$1'${optimizedThumb}'`
    );
    portfolioSource = portfolioSource.replace(
      /(id:\s*'humayun-tomb'[\s\S]*?thumbUrl:\s*)(?:null|'[^']*')/,
      `$1'${optimizedThumb}'`
    );
    fs.writeFileSync(portfolioPath, portfolioSource, 'utf8');
    console.log(`Uploaded Humayun thumbnail -> ${res.public_id}`);
  }

  for (let i = 0; i < homeMatches.length; i++) {
    const dataUri = homeMatches[i];
    const publicId = `arun-site/photos/seed-home-${i + 1}`;
    const res = await cloudinary.uploader.upload(dataUri, {
      public_id: publicId,
      overwrite: true,
      resource_type: 'image',
    });

    await Photo.findOneAndUpdate(
      { publicId: res.public_id },
      {
        url: res.secure_url,
        publicId: res.public_id,
        width: res.width,
        height: res.height,
        createdAt: new Date(Date.now() - (homeMatches.length - i) * 1000),
      },
      { upsert: true, new: true }
    );
    console.log(`Uploaded & saved home photo ${i + 1} -> ${res.public_id}`);
  }

  await mongoose.disconnect();
  console.log('Migration complete.');
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
