import multer from 'multer';
import crypto from 'crypto';
import { deleteUploads, saveUpload } from '../utils/files.js';
import { MAX_PHOTOS } from '../models/Place.js';

const ONLY_IMAGES = 'Only JPG, PNG or WEBP images are allowed';

/**
 * The real type of a picture, read from its first bytes. The name and type a
 * browser sends can say anything, so neither is trusted.
 */
export const imageType = (buf) => {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
};

const fileFilter = (req, file, cb) => {
  if (/^image\/(jpeg|png|webp)$/.test(file.mimetype)) cb(null, true);
  else cb(new Error(ONLY_IMAGES));
};

// files stay in memory until their contents have been checked
const reader = (limits) =>
  multer({ storage: multer.memoryStorage(), fileFilter, limits: { fields: 20, ...limits } });

// Runs multer, checks every file, then saves them under names we choose
const save = (parse, makeName) => (req, res, next) => {
  parse(req, res, async (err) => {
    const files = req.files || (req.file ? [req.file] : []);
    const saved = [];
    try {
      if (err) throw err;
      const types = files.map((f) => imageType(f.buffer));
      if (types.includes(null)) throw new Error(ONLY_IMAGES);

      for (const [i, file] of files.entries()) {
        const ext = types[i];
        file.filename = `${makeName(req)}.${ext}`; // extension comes from the contents
        const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
        file.savedUrl = await saveUpload(file.filename, file.buffer, mime);
        saved.push(file.savedUrl);
        delete file.buffer;
      }
      next();
    } catch (error) {
      deleteUploads(saved);
      // problems with what was sent are the caller's fault, disk/storage errors are ours
      if (!error.status && !error.syscall) res.status(400);
      next(error);
    }
  });
};

const random = () => crypto.randomBytes(6).toString('hex');

// ---------- Multiple images (places): up to 6, 5 MB each ----------
export const uploadImages = save(
  reader({ fileSize: 5 * 1024 * 1024, files: MAX_PHOTOS }).array('images', MAX_PHOTOS),
  () => `${Date.now()}-${random()}`
);

// ---------- Single profile photo: 2 MB ----------
export const uploadProfilePhoto = save(
  reader({ fileSize: 2 * 1024 * 1024, files: 1 }).single('profilePhoto'),
  (req) => `profile-${req.user._id}-${Date.now()}-${random()}`
);
