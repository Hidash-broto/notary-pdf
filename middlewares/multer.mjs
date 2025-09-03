import multer from 'multer'
import path, {dirname} from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename)

export const upload = multer({ dest: path.join(__dirname, '../uploads/') });