import multer from 'multer';

export function errorHandler(err, _req, res, _next) {
  console.error('[documind]', err.message || err);
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File is too large. Maximum size is 15 MB.' });
  }
  const status = err.status || (err instanceof multer.MulterError ? 400 : 500);
  res.status(status).json({ error: err.message || 'Something went wrong on the server.' });
}
