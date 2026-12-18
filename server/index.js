import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config/config.js';
import documentRoutes from './routes/documentRoutes.js';
import { errorHandler } from './middlewares/errorMiddleware.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.use('/api', documentRoutes);

app.use(errorHandler);

// Serve the built frontend when available.
if (fs.existsSync(config.distDir)) {
  app.use(express.static(config.distDir));
  app.get('*', (_req, res) => res.sendFile(path.join(config.distDir, 'index.html')));
}

app.listen(config.port, () => {
  console.log(`DocuMind backend running on http://localhost:${config.port}`);
});
