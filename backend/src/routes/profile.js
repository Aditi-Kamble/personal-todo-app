const express = require('express');
const User = require('../models/User');

const router = express.Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, createdAt: u.createdAt });

router.get('/', (req, res) => res.json({ user: publicUser(req.user) }));

router.put('/', async (req, res, next) => {
  try {
    const name = String(req.body.name ?? req.user.name).trim();
    const email = String(req.body.email ?? req.user.email).trim().toLowerCase();
    if (!name) return res.status(400).json({ message: 'Name is required' });
    if (!EMAIL.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
    if (email !== req.user.email && (await User.exists({ email }))) {
      return res.status(409).json({ message: 'That email is already used by another account' });
    }
    req.user.name = name;
    req.user.email = email;
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  } catch (err) {
    next(err);
  }
});

router.put('/password', async (req, res, next) => {
  try {
    const { currentPassword = '', newPassword = '' } = req.body;
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.matches(String(currentPassword)))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    user.password = String(newPassword);
    await user.save();
    res.json({ message: 'Password updated' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
