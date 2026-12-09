
const express = require('express');
const Notice = require('../models/Notice');
const { protect, allowRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// Only authenticated students can access this route.
router.use(protect, allowRoles('student'));

// Get published notices relevant to the logged-in student.
router.get('/', async (req, res) => {
  try {
    if (!req.user.studentId) {
      return res.status(403).json({
        message: 'No student record is linked to this account.',
      });
    }

    const studentId = req.user.studentId;
    const now = new Date();

    const notices = await Notice.find({
      status: 'Published',
      publishDate: { $lte: now },
      $and: [
        {
          $or: [
            { expiryDate: null },
            { expiryDate: { $exists: false } },
            { expiryDate: { $gte: now } },
          ],
        },
        {
          $or: [
            { targetAudience: 'All Students' },
            {
              targetAudience: 'Specific Students',
              specificStudents: studentId,
            },
          ],
        },
      ],
    }).sort({ publishDate: -1 });

    return res.json({ notices });
  } catch (error) {
    console.error('Student notices fetch failed:', error.message);

    return res.status(500).json({
      message: 'Failed to load notices.',
    });
  }
});

module.exports = router;
