const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());
app.use(cors());

mongoose.connect('mongodb://127.0.0.1:27017/codveda_tasks')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error(err));

const UserSchema = new mongoose.Schema({
  username: String,
  password: String
});
const TaskSchema = new mongoose.Schema({
  userId: String,
  text: String
});
const User = mongoose.model('User', UserSchema);
const Task = mongoose.model('Task', TaskSchema);

app.post('/register', async (req, res) => {
  const { username, password } = req.body;
  const hashed = await bcrypt.hash(password, 10);
  const user = new User({ username, password: hashed });
  await user.save();
  res.json({ message: 'User registered' });
});

app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });
  if(!user) return res.status(400).json({ error: 'User not found' });
  const valid = await bcrypt.compare(password, user.password);
  if(!valid) return res.status(400).json({ error: 'Invalid password' });
  const token = jwt.sign({ id: user._id }, 'secret');
  res.json({ token });
});

function auth(req, res, next) {
  const token = req.headers['authorization'];
  if(!token) return res.status(401).json({ error: 'No token' });
  jwt.verify(token, 'secret', (err, decoded) => {
    if(err) return res.status(401).json({ error: 'Invalid token' });
    req.userId = decoded.id;
    next();
  });
}

app.post('/tasks', auth, async (req, res) => {
  const task = new Task({ userId: req.userId, text: req.body.text });
  await task.save();
  res.json(task);
});

app.get('/tasks', auth, async (req, res) => {
  const tasks = await Task.find({ userId: req.userId });
  res.json(tasks);
});

app.delete('/tasks/:id', auth, async (req, res) => {
  await Task.findByIdAndDelete(req.params.id);
  res.json({ message: 'Task deleted' });
});

app.listen(5000, () => console.log('Server running on port 5000'));
