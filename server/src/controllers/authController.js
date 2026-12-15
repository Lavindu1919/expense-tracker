const jwt = require("jsonwebtoken");
const User = require("../models/User");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });

const serializeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  currency: user.currency,
});

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: "All fields are required" });

    if (await User.findOne({ email }))
      return res.status(409).json({ message: "Email already registered" });

    const user = await User.create({ name, email, password });
    res.status(201).json({
      token: signToken(user._id),
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ message: "Invalid email or password" });

    res.status(200).json({
      token: signToken(user._id),
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = (req, res) => res.status(200).json({ user: req.user });

exports.updateMe = async (req, res, next) => {
  try {
    const { name, email, currency } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (trimmed.length < 2)
        return res.status(400).json({ message: "Name must be at least 2 characters" });
      user.name = trimmed;
    }

    if (email !== undefined) {
      const normalized = String(email).trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(normalized))
        return res.status(400).json({ message: "Enter a valid email" });

      const existing = await User.findOne({ email: normalized, _id: { $ne: user._id } });
      if (existing)
        return res.status(409).json({ message: "Email already in use" });
      user.email = normalized;
    }

    if (currency !== undefined) {
      const code = String(currency).trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(code))
        return res.status(400).json({ message: "Currency must be a 3-letter code" });
      user.currency = code;
    }

    await user.save();
    res.status(200).json({ user: serializeUser(user) });
  } catch (err) {
    next(err);
  }
};

exports.updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword)
      return res.status(400).json({ message: "Current and new password are required" });

    if (String(newPassword).length < 6)
      return res.status(400).json({ message: "New password must be at least 6 characters" });

    const user = await User.findById(req.user._id).select("+password");
    if (!user || !(await user.matchPassword(currentPassword)))
      return res.status(401).json({ message: "Current password is incorrect" });

    user.password = newPassword;
    await user.save();
    res.status(200).json({ message: "Password updated" });
  } catch (err) {
    next(err);
  }
};
