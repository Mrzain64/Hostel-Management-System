
const express = require('express');
const { protect, allowRoles } = require('../middleware/authMiddleware');
const Allocation = require('../models/Allocation');
const Fee = require('../models/Fee');

const router = express.Router();

// Every endpoint requires a logged-in student.
router.use(protect, allowRoles('student'));

// Return only the logged-in student's active room allocation.
router.get('/room', async (req, res) => {
  try {
    if (!req.user.studentId) {
      return res.status(403).json({
        message: 'No student record is linked to this account.',
      });
    }

    const allocation = await Allocation.findOne({
      student: req.user.studentId,
      status: 'Active',
    }).populate('room', 'roomNumber hostel floor roomType capacity status');
    if (!allocation) {
      return res.json({ allocation: null });
    }

    return res.json({ allocation });
  } catch (error) {
    console.error('Student room fetch failed:', error.message);
    return res.status(500).json({
      message: 'Failed to fetch your room information.',
    });
  }
});

// Return only the logged-in student's fee records.
router.get('/fees', async (req, res) => {
  try {
    if (!req.user.studentId) {
      return res.status(403).json({
        message: 'No student record is linked to this account.',
      });
    }

    const fees = await Fee.find({
      student: req.user.studentId,
    }).sort({ dueDate: -1 });

    return res.json({ fees });
  } catch (error) {
    console.error('Student fees fetch failed:', error.message);
    return res.status(500).json({
      message: 'Failed to fetch your fee information.',
    });
  }
});

module.exports = router;
