import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

const app = express();
const port = Number(process.env.PORT || 5000);
const uri = process.env.MONGODB_URI;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

const studentSchema = new mongoose.Schema({
  rollNo: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  age: { type: Number, required: true, min: 1, validate: Number.isInteger },
  branch: { type: String, required: true, trim: true }
}, { timestamps: true });
const Student = mongoose.model('Student', studentSchema);
const fields = ['rollNo', 'name', 'age', 'branch'];

function studentData(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const data = {};
  for (const field of fields) if (Object.hasOwn(body, field)) data[field] = body[field];
  return Object.keys(data).length ? data : null;
}

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.param('id', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ message: 'Invalid student ID' });
  next();
});

app.get('/api/students', async (req, res, next) => {
  try { res.json(await Student.find().sort({ createdAt: -1 })); }
  catch (error) { next(error); }
});

app.post('/api/students', async (req, res, next) => {
  try {
    const data = studentData(req.body);
    if (!data) return res.status(400).json({ message: 'Student data is required' });
    res.status(201).json(await Student.create(data));
  } catch (error) { next(error); }
});

app.put('/api/students/:id', async (req, res, next) => {
  try {
    const data = studentData(req.body);
    if (!data) return res.status(400).json({ message: 'Student data is required' });
    const student = await Student.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true });
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json(student);
  } catch (error) { next(error); }
});

app.delete('/api/students/:id', async (req, res, next) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json({ message: 'Student deleted' });
  } catch (error) { next(error); }
});

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed' || error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  console.error('API error:', error.message);
  res.status(500).json({ message: 'Internal server error' });
});

async function start() {
  if (!uri) {
    console.error('Set MONGODB_URI in the environment.');
    process.exitCode = 1;
    return;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log('MongoDB connected');
    const server = app.listen(port, '0.0.0.0', () => console.log(`API running on port ${port}`));
    server.on('error', async (error) => {
      console.error('Server error:', error.message);
      await mongoose.disconnect();
      process.exitCode = 1;
    });
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exitCode = 1;
  }
}
start();
