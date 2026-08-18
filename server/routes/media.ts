import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { getSupabaseAdmin, isSupabaseBackendConfigured } from '../supabase.js';

const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer memory & disk storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB
  },
  fileFilter: (_req, file, cb) => {
    // Allow images, video, audio, pdf, doc, text, zip
    const allowedMimePrefixes = ['image/', 'video/', 'audio/', 'application/pdf', 'application/msword', 'application/vnd', 'text/', 'application/zip'];
    const isAllowed = allowedMimePrefixes.some(prefix => file.mimetype.startsWith(prefix) || file.mimetype === prefix);
    if (isAllowed) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} is not supported.`));
    }
  },
});

export function createMediaRouter() {
  const router = Router();

  // Upload endpoint (authenticated)
  router.post('/upload', authMiddleware, (req: AuthenticatedRequest, res: Response): void => {
    upload.single('file')(req, res, async (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'File upload failed' });
        return;
      }

      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded' });
        return;
      }

      const file = req.file;
      let mediaType = 'document';
      if (file.mimetype.startsWith('image/')) mediaType = 'image';
      else if (file.mimetype.startsWith('video/')) mediaType = 'video';
      else if (file.mimetype.startsWith('audio/')) mediaType = 'audio';

      const ext = path.extname(file.originalname) || '';
      const safeFilename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext.toLowerCase()}`;

      // Save locally to uploads folder as fallback/cache
      const localFilePath = path.join(UPLOADS_DIR, safeFilename);
      fs.writeFileSync(localFilePath, file.buffer);

      let mediaUrl = `/api/media/${safeFilename}`;

      // If Supabase Storage is configured, also upload to private bucket 'chat-media'
      if (isSupabaseBackendConfigured()) {
        try {
          const supabase = getSupabaseAdmin();
          if (supabase) {
            const storagePath = `uploads/${safeFilename}`;
            const { error: storageError } = await supabase.storage
              .from('chat-media')
              .upload(storagePath, file.buffer, {
                contentType: file.mimetype,
                upsert: true,
              });

            if (!storageError) {
              // Create signed URL for secure playback or use authenticated proxy URL
              const { data: signedUrlData } = await supabase.storage
                .from('chat-media')
                .createSignedUrl(storagePath, 60 * 60 * 24 * 7); // 7 days

              if (signedUrlData?.signedUrl) {
                mediaUrl = signedUrlData.signedUrl;
              }

              // Insert media metadata record in Supabase
              try {
                await supabase.from('media').insert({
                  sender_id: req.user?.id === 'bee' || req.user?.id === 'honey' ? undefined : req.user?.id,
                  storage_path: storagePath,
                  filename: file.originalname || safeFilename,
                  mime_type: file.mimetype,
                  size_bytes: file.size,
                  duration_seconds: req.body.duration ? parseFloat(req.body.duration) : null,
                });
              } catch {}
            }
          }
        } catch (storageErr) {
          console.warn('Supabase storage upload fallback to local storage:', storageErr);
        }
      }

      res.status(201).json({
        success: true,
        media: {
          url: mediaUrl,
          filename: file.originalname || safeFilename,
          size: file.size,
          mimeType: file.mimetype,
          type: mediaType,
          duration: req.body.duration ? parseFloat(req.body.duration) : undefined,
          width: req.body.width ? parseInt(req.body.width) : undefined,
          height: req.body.height ? parseInt(req.body.height) : undefined,
        },
      });
    });
  });

  // Serve media file (authenticated)
  router.get('/:filename', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
    const filename = path.basename(req.params.filename);
    const filePath = path.join(UPLOADS_DIR, filename);

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Media file not found' });
      return;
    }

    res.sendFile(filePath);
  });

  return router;
}
