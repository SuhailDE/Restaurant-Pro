import { v2 as cloudinary } from 'cloudinary';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { config } from '../config/env.js';

const hasCloudinary =
  Boolean(config.cloudinary.cloudName) &&
  Boolean(config.cloudinary.apiKey) &&
  Boolean(config.cloudinary.apiSecret);

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
  });
}

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

const ALLOWED_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export async function uploadImageAsset(file) {
  if (!file || !file.buffer) {
    throw new Error('No image file provided');
  }

  const ext = ALLOWED_EXTENSIONS[file.mimetype];
  if (!ext) {
    throw new Error('Only JPEG, PNG, and WebP images are supported');
  }

  if (hasCloudinary) {
    const dataUri = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: 'restaurantpro/foods',
      resource_type: 'image',
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      provider: 'cloudinary',
    };
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const filename = `dish_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, filename);

  // Confine output path strictly inside UPLOADS_DIR
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload destination');
  }

  fs.writeFileSync(targetPath, file.buffer);
  return {
    url: `/uploads/${filename}`,
    publicId: filename,
    provider: 'local',
  };
}
