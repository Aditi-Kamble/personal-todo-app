const express = require('express');
const mongoose = require('mongoose');
const Task = require('../models/Task');

const router = express.Router();
const PRIORITIES = ['low', 'medium', 'high'];
const RANK = { high: 0, medium: 1, low: 2 };
const DAY = 24 * 60 * 60 * 1000;

/**
 * PRIVACY: every query below starts from `owned(req)`, so a task is only ever
 * found when it belongs to the logged-in user. Someone else's task id behaves
 * exactly like an id that does not exist (404).
 */
const owned = (req, extra = {}) => ({ user: req.user._id, ...extra });
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function statusQuery(status) {
  const now = new Date();
  switch (status) {
    case 'pending':
      return { completed: false };
    case 'completed':
      return { completed: true };
    case 'overdue':
      return { completed: false, dueDate: { $lt: now } };
    case 'upcoming': // pending and due within the next 7 days
      return { completed: false, dueDate: { $gte: now, $lte: new Date(now.getTime() + 7 * DAY) } };
    default:
      return {};
  }
}

function readBody(body) {
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const priority = body.priority || 'medium';
  let dueDate = null;
  if (body.dueDate) {
    dueDate = new Date(body.dueDate);
    if (Number.isNaN(dueDate.getTime())) return { error: 'Due date is not valid' };
  }
  if (!title) return { error: 'Title is required' };
  if (title.length > 120) return { error: 'Title must be 120 characters or fewer' };
  if (description.length > 1000) return { error: 'Description must be 1000 characters or fewer' };
  if (!PRIORITIES.includes(priority)) return { error: 'Priority must be low, medium or high' };
  return { data: { title, description, priority, dueDate } };
}

// Reject malformed ids with the same 404 a missing task gets.
router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Task not found' });
  next();
});

// Counts for the dashboard (only this user's tasks)
router.get('/stats', async (req, res, next) => {
  try {
    const [all, pending, completed, overdue, upcoming] = await Promise.all(
      ['all', 'pending', 'completed', 'overdue', 'upcoming'].map((s) =>
        Task.countDocuments(owned(req, statusQuery(s)))
      )
    );
    res.json({ all, pending, completed, overdue, upcoming });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { status, search, priority, sort = 'due' } = req.query;
    const filter = owned(req, statusQuery(status));
    if (PRIORITIES.includes(priority)) filter.priority = priority;
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ title: rx }, { description: rx }];
    }

    const tasks = await Task.find(filter).lean();
    const byDue = (a, b) =>
      (a.dueDate ? +new Date(a.dueDate) : Infinity) - (b.dueDate ? +new Date(b.dueDate) : Infinity);
    if (sort === 'priority') tasks.sort((a, b) => RANK[a.priority] - RANK[b.priority] || byDue(a, b));
    else if (sort === 'newest') tasks.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    else tasks.sort((a, b) => a.completed - b.completed || byDue(a, b));

    res.json({ tasks });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { data, error } = readBody(req.body);
    if (error) return res.status(400).json({ message: error });
    const task = await Task.create({ ...data, user: req.user._id });
    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOne(owned(req, { _id: req.params.id }));
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ task });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { data, error } = readBody(req.body);
    if (error) return res.status(400).json({ message: error });
    const task = await Task.findOneAndUpdate(owned(req, { _id: req.params.id }), data, {
      new: true,
      runValidators: true,
    });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ task });
  } catch (err) {
    next(err);
  }
});

// Complete / reopen
router.patch('/:id/toggle', async (req, res, next) => {
  try {
    const task = await Task.findOne(owned(req, { _id: req.params.id }));
    if (!task) return res.status(404).json({ message: 'Task not found' });
    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date() : null;
    await task.save();
    res.json({ task });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete(owned(req, { _id: req.params.id }));
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
