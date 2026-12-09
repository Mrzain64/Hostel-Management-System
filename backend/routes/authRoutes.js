
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const { sendEmail } = require('../utils/emailService');

const router = express.Router();

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isStrongPassword(password) {
  return (
    typeof password === 'string' &&
    password.length >= 12 &&
    password.length <= 128
  );
}

function hashOtp(email, otp) {
  return crypto
    .createHash('sha256')
    .update(`${email}:${otp}:${process.env.JWT_SECRET}`)
    .digest('hex');
}

function safeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    studentId: user.studentId,
    mustChangePassword: user.mustChangePassword,
  };
}

// Login
router.post('/login', async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;

    if (!email || typeof password !== 'string' || !password) {
      return res.status(400).json({
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: 'Authentication configuration is missing.',
      });
    }

    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.json({
      message: 'Login successful.',
      token,
      user: safeUser(user),
    });
  } catch (error) {
    console.error('Login error:', error.message);

    return res.status(500).json({
      message: 'Login failed.',
    });
  }
});

// Current logged-in user
router.get('/me', protect, (req, res) => {
  return res.json({ user: safeUser(req.user) });
});

// Change password while logged in.
// The first-login temporary password must be changed through this route.
router.post('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({
        message: 'New password must be 12 to 128 characters long.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Account is unavailable.' });
    }

    const matches = await bcrypt.compare(currentPassword || '', user.password);

    if (!matches) {
      return res.status(400).json({
        message: 'Current password is incorrect.',
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: 'New password must be different from the current password.',
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.mustChangePassword = false;

    // Clear any outstanding password-reset challenge.
    user.passwordResetOtpHash = undefined;
    user.passwordResetOtpExpires = undefined;
    user.passwordResetAttempts = 0;
    user.passwordResetRequestedAt = undefined;

    await user.save();

    return res.json({
      message: 'Password changed successfully.',
      user: safeUser(user),
    });
  } catch (error) {
    console.error('Change password error:', error.message);

    return res.status(500).json({
      message: 'Unable to change password.',
    });
  }
});

// Request a password-reset OTP.
// Return the same generic message whether the account exists or not.
router.post('/forgot-password', async (req, res) => {
  const genericMessage =
    'If an active account exists for this email, a verification code will be sent.';

  try {
    const email = normalizeEmail(req.body.email);

    if (!isValidEmail(email)) {
      return res.json({ message: genericMessage });
    }

    const user = await User.findOne({ email, isActive: true })
      .select('+passwordResetOtpHash +passwordResetOtpExpires +passwordResetAttempts +passwordResetRequestedAt');

    if (!user) {
      return res.json({ message: genericMessage });
    }

    const now = Date.now();

    if (
      user.passwordResetRequestedAt &&
      now - user.passwordResetRequestedAt.getTime() < OTP_COOLDOWN_MS
    ) {
      return res.json({ message: genericMessage });
    }

    const otp = crypto.randomInt(0, 1000000).toString().padStart(6, '0');

    user.passwordResetOtpHash = hashOtp(email, otp);
    user.passwordResetOtpExpires = new Date(now + OTP_EXPIRY_MS);
    user.passwordResetAttempts = 0;
    user.passwordResetRequestedAt = new Date(now);

    await user.save();

    try {
      await sendEmail({
        to: user.email,
        subject: 'Hostel Management password reset code',
        text:
          `Your password reset code is ${otp}.\n\n` +
          'It expires in 10 minutes. Do not share this code with anyone.',
        html:
          `<p>Your password reset code is <strong>${otp}</strong>.</p>` +
          '<p>It expires in 10 minutes. Do not share this code with anyone.</p>',
      });
    } catch (emailError) {
      console.error('Password reset email failed:', emailError.message);

      user.passwordResetOtpHash = undefined;
      user.passwordResetOtpExpires = undefined;
      user.passwordResetAttempts = 0;
      user.passwordResetRequestedAt = undefined;
      await user.save();

      return res.status(502).json({
        message: 'Unable to send a verification email right now. Please try again later.',
      });
    }

    return res.json({ message: genericMessage });
  } catch (error) {
    console.error('Forgot password error:', error.message);

    return res.status(500).json({
      message: 'Unable to process the password reset request.',
    });
  }
});

// Verify OTP and reset password in one operation.
router.post('/reset-password', async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { otp, newPassword } = req.body;

    if (!isValidEmail(email) || !/^\d{6}$/.test(String(otp || ''))) {
      return res.status(400).json({
        message: 'A valid email and six-digit verification code are required.',
      });
    }

    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({
        message: 'New password must be 12 to 128 characters long.',
      });
    }

    const user = await User.findOne({ email, isActive: true }).select(
      '+passwordResetOtpHash +passwordResetOtpExpires +passwordResetAttempts'
    );

    if (
      !user ||
      !user.passwordResetOtpHash ||
      !user.passwordResetOtpExpires ||
      user.passwordResetOtpExpires.getTime() < Date.now()
    ) {
      return res.status(400).json({
        message: 'The verification code is invalid or expired. Request a new code.',
      });
    }

    if (user.passwordResetAttempts >= MAX_OTP_ATTEMPTS) {
      user.passwordResetOtpHash = undefined;
      user.passwordResetOtpExpires = undefined;
      user.passwordResetAttempts = 0;
      user.passwordResetRequestedAt = undefined;
      await user.save();

      return res.status(429).json({
        message: 'Too many incorrect attempts. Request a new verification code.',
      });
    }

    const suppliedHash = hashOtp(email, String(otp));

    const matches =
      suppliedHash.length === user.passwordResetOtpHash.length &&
      crypto.timingSafeEqual(
        Buffer.from(suppliedHash, 'hex'),
        Buffer.from(user.passwordResetOtpHash, 'hex')
      );

    if (!matches) {
      user.passwordResetAttempts += 1;

      if (user.passwordResetAttempts >= MAX_OTP_ATTEMPTS) {
        user.passwordResetOtpHash = undefined;
        user.passwordResetOtpExpires = undefined;
        user.passwordResetAttempts = 0;
        user.passwordResetRequestedAt = undefined;
      }

      await user.save();

      return res.status(400).json({
        message: 'The verification code is invalid or expired.',
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.mustChangePassword = false;
    user.passwordResetOtpHash = undefined;
    user.passwordResetOtpExpires = undefined;
    user.passwordResetAttempts = 0;
    user.passwordResetRequestedAt = undefined;

    await user.save();

    return res.json({
      message: 'Password reset successfully. You can now log in.',
    });
  } catch (error) {
    console.error('Reset password error:', error.message);

    return res.status(500).json({
      message: 'Unable to reset the password.',
    });
  }
});

module.exports = router;
