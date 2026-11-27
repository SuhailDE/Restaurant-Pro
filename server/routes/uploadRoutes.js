import express from 'express';
import multer from 'multer';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { uploadImageAsset } from '../services/cloudinaryService.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post('/', protect, authorize('admin'), upload.single('image'), async (req, res, next) => {
  try {
    const uploaded = await uploadImageAsset(req.file);
    return res.status(200).json({
      success: true,
      ...uploaded,
    });
  } catch (err) {
    return next(Object.assign(new Error(err.message || 'Image upload failed'), { statusCode: 400 }));
  }
});

export default router;
