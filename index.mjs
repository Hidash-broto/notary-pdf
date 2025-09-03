import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { connectDb } from './utils/db.mjs';
import morgan from 'morgan';
import authRouter from './routes/auth.mjs'
import documentRouter from './routes/document.mjs'

const app = express();
const port = process.env.PORT;
connectDb();

app.use(cors());
app.use(express.json());
app.use(morgan('tiny'));

app.use('/api/auth', authRouter);
app.use('/api/document', documentRouter);

app.listen(port, () => console.log(`Port is running on ${port}`));