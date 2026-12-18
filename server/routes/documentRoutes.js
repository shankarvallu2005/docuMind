import { Router } from 'express';
import { DocumentController } from '../controllers/documentController.js';
import { uploadMiddleware } from '../middlewares/uploadMiddleware.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/health', DocumentController.health);
router.post('/upload', uploadMiddleware, asyncHandler(DocumentController.upload));
router.post('/ask', asyncHandler(DocumentController.ask));
router.post('/insight', asyncHandler(DocumentController.insight));
router.post('/translate', asyncHandler(DocumentController.translate));

export default router;
