import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from '../db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');

/**
 * Stream a study resource file from MongoDB GridFS (preferred) or local disk fallback.
 */
export function streamResourceFile(resource, res, { inline = false } = {}) {
  const safeName =
    resource.fileName ||
    `${(resource.title || 'study-guide').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  const contentType = resource.mimeType || 'application/pdf';
  const dispositionType = inline ? 'inline' : 'attachment';

  if (resource.gridFsId && db.isMongoConnected()) {
    const stream = db.openResourceStream(resource.gridFsId);
    if (stream) {
      res.setHeader('Content-Type', contentType);
      res.setHeader(
        'Content-Disposition',
        `${dispositionType}; filename="${encodeURIComponent(safeName)}"`
      );
      stream.on('error', (err) => {
        console.error('GridFS stream error:', err.message);
        if (!res.headersSent) {
          res.status(404).json({ error: 'Study file not found in GridFS storage' });
        }
      });
      stream.pipe(res);
      return true;
    }
  }

  const filename = path.basename(resource.fileUrl || '');
  const filePath = path.join(UPLOADS_DIR, filename);
  if (!filename || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Study material file not found on server' });
    return false;
  }

  if (inline) {
    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(safeName)}"`
    );
    fs.createReadStream(filePath).pipe(res);
    return true;
  }

  res.download(filePath, safeName);
  return true;
}
