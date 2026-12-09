
const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const User = require('../models/User');
const Student = require('../models/Student');
const { protect, allowRoles } = require('../middleware/authMiddleware');
const { sendEmail } = require('../utils/emailService');

const router = express.Router();

// Admin creates a login account for an existing student.
router.post(
  '/student-account',
  protect,
  allowRoles('admin'),
  async (req, res) => {
    try {
      const { studentId, email } = req.body;

      if (
        typeof studentId !== 'string' ||
        !/^[a-f\d]{24}$/i.test(studentId) ||
        typeof email !== 'string' ||
        !email.trim()
      ) {
        return res.status(400).json({
          message: 'A valid student ID and email are required.',
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      // Basic email validation.
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
          message: 'Please provide a valid email address.',
        });
      }

      const student = await Student.findById(studentId);

      if (!student) {
        return res.status(404).json({
          message: 'Student record not found.',
        });
      }

      const existingUser = await User.findOne({
        $or: [
          { email: normalizedEmail },
          { studentId: student._id },
        ],
      });

      if (existingUser) {
        return res.status(409).json({
          message: 'This email or student already has a login account.',
        });
      }

      // Generate a random temporary password.
      const temporaryPassword = crypto.randomBytes(18).toString('base64url');
      const hashedPassword = await bcrypt.hash(temporaryPassword, 12);

      // Save the account before sending email.
      const user = await User.create({
        name: student.name,
        email: normalizedEmail,
        password: hashedPassword,
        role: 'student',
        studentId: student._id,
        isActive: true,
        mustChangePassword: true,
      });

      try {
        await sendEmail({
          to: normalizedEmail,
          subject: 'Your Hostel Management student account',
          text:
            `Hello ${student.name},\n\n` +
            'Your student login account has been created.\n\n' +
            `Username: ${normalizedEmail}\n` +
            `Temporary password: ${temporaryPassword}\n\n` +
            'Please log in and change this temporary password immediately.\n' +
            'Do not share this password with anyone.',
          html:
            `<p>Hello ${escapeHtml(student.name)},</p>` +
            '<p>Your student login account has been created.</p>' +
            `<p><strong>Username:</strong> ${escapeHtml(normalizedEmail)}<br>` +
            `<strong>Temporary password:</strong> ${escapeHtml(temporaryPassword)}</p>` +
            '<p>Please log in and change this temporary password immediately. ' +
            'Do not share it with anyone.</p>',
        });
      } catch (emailError) {
        // Remove the account if delivery fails so admin can retry.
        await User.findByIdAndDelete(user._id);

        console.error('Student account email failed:', emailError.message);

        return res.status(502).json({
          message:
            'The student account email could not be sent. No account was kept; please check the email configuration and try again.',
        });
      }

      return res.status(201).json({
        message: 'Student account created and login details emailed successfully.',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          studentId: user.studentId,
          mustChangePassword: user.mustChangePassword,
        },
      });
    } catch (error) {
      console.error('Student account creation failed:', error.message);

      if (error.code === 11000) {
        return res.status(409).json({
          message: 'An account with this email already exists.',
        });
      }

      return res.status(500).json({
        message: 'Failed to create student account.',
      });
    }
  }
);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[character];
  });
}
// Admin updates the email of an existing student login account.
router.patch(
    '/student-account/:studentId',
    protect,
    allowRoles('admin'),
    async (req, res) => {
      try {
        const { studentId } = req.params;
        const { email } = req.body;
  
        if (!/^[a-f\d]{24}$/i.test(studentId)) {
          return res.status(400).json({ message: 'Invalid student ID.' });
        }
  
        if (typeof email !== 'string' || !email.trim()) {
          return res.status(400).json({
            message: 'A valid email address is required.',
          });
        }
  
        const normalizedEmail = email.trim().toLowerCase();
  
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
          return res.status(400).json({
            message: 'Please provide a valid email address.',
          });
        }
  
        const user = await User.findOne({
          studentId,
          role: 'student',
        });
  
        if (!user) {
          return res.status(404).json({
            message: 'No login account exists for this student.',
          });
        }
  
        const duplicate = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: user._id },
        });
  
        if (duplicate) {
          return res.status(409).json({
            message: 'This email address is already in use.',
          });
        }
  
        user.email = normalizedEmail;
        await user.save();
  
        return res.json({
          message: 'Student login email updated successfully.',
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            studentId: user.studentId,
          },
        });
      } catch (error) {
        console.error('Student email update failed:', error.message);
  
        if (error.code === 11000) {
          return res.status(409).json({
            message: 'This email address is already in use.',
          });
        }
  
        return res.status(500).json({
          message: 'Failed to update student email.',
        });
      }
    }
  );
  // Admin fetches the login email for one specific student.
router.get(
    '/student-account/:studentId',
    protect,
    allowRoles('admin'),
    async (req, res) => {
      try {
        const { studentId } = req.params;
  
        if (!/^[a-f\d]{24}$/i.test(studentId)) {
          return res.status(400).json({ message: 'Invalid student ID.' });
        }
  
        const user = await User.findOne({
          studentId,
          role: 'student',
        }).select('name email studentId');
  
        if (!user) {
          return res.status(404).json({
            message: 'No login account exists for this student.',
          });
        }
  
        return res.json({
          name: user.name,
          email: user.email,
          studentId: user.studentId,
        });
      } catch (error) {
        console.error('Student account lookup failed:', error.message);
  
        return res.status(500).json({
          message: 'Failed to load student login account.',
        });
      }
    }
  );

module.exports = router;
