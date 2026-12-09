
const express = require('express');
const router = express.Router();

const Attendance = require('../models/Attendance');
const Staff = require('../models/Staff');
const { protect, allowRoles } = require('../middleware/authMiddleware');

// Only logged-in admins can manage staff attendance
router.use(protect, allowRoles('admin'));

// GET: All attendance records
router.get('/', async (req, res) => {
  try {
    const records = await Attendance.find()
      .populate('staffId', 'name role')
      .sort({ date: -1 });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Mark staff attendance
router.post('/', async (req, res) => {
  try {
    const { staffId, date, status, checkIn, checkOut, notes } = req.body;

    const staffExists = await Staff.findById(staffId);

    if (!staffExists) {
      return res.status(404).json({
        message: 'Staff member not found',
      });
    }

    const attendanceDate = new Date(date);

    if (!date || Number.isNaN(attendanceDate.getTime())) {
      return res.status(400).json({
        message: 'A valid attendance date is required',
      });
    }

    attendanceDate.setUTCHours(0, 0, 0, 0);

    const record = await Attendance.create({
      staffId,
      date: attendanceDate,
      status,
      checkIn,
      checkOut,
      notes,
    });

    const populatedRecord = await record.populate('staffId', 'name role');

    res.status(201).json(populatedRecord);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Attendance for this staff member and date already exists',
      });
    }

    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: error.message });
  }
});

// PUT: Update attendance
router.put('/:id', async (req, res) => {
  try {
    const record = await Attendance.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('staffId', 'name role');

    if (!record) {
      return res.status(404).json({
        message: 'Attendance record not found',
      });
    }

    res.json(record);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Attendance for this staff member and date already exists',
      });
    }

    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: error.message });
  }
});

// DELETE: Remove attendance
router.delete('/:id', async (req, res) => {
  try {
    const record = await Attendance.findByIdAndDelete(req.params.id);

    if (!record) {
      return res.status(404).json({
        message: 'Attendance record not found',
      });
    }

    res.json({ message: 'Attendance deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;