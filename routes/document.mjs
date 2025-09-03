import express from 'express';
import { createEmbedded, signTheDocument } from '../controllers/document.mjs'
import { authenticate } from '../middlewares/authentication.mjs';
import { upload } from '../middlewares/multer.mjs';

const router = express.Router();

router.post('/create-embedded', authenticate, upload.single('file'), signTheDocument);

export default router;