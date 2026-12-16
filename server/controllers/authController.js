const bcrypt = require('bcryptjs');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  studentId: user.studentId,
  email: user.email,
  phone: user.phone,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const register = async (req, res, next) => {
  try {
    const { name, studentId, email, phone, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedStudentId = studentId.trim().toUpperCase();

    const allowedDomain = process.env.ALLOWED_EMAIL_DOMAIN;
    if (allowedDomain && !normalizedEmail.endsWith(`@${allowedDomain.toLowerCase()}`)) {
      res.status(400);
      return next(new Error(`Email must belong to @${allowedDomain}`));
    }

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { studentId: normalizedStudentId }],
    });

    if (existing) {
      res.status(409);
      const conflictField = existing.email === normalizedEmail ? 'Email' : 'Student ID';
      return next(new Error(`${conflictField} is already registered`));
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      studentId: normalizedStudentId,
      email: normalizedEmail,
      phone: phone.trim(),
      passwordHash,
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!user || !(await user.matchPassword(password))) {
      res.status(401);
      return next(new Error('Invalid email or password'));
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

const getMe = (req, res) => {
  return res.status(200).json({ user: formatUser(req.user) });
};

module.exports = { register, login, getMe };
