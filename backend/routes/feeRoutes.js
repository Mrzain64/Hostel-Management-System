
const express = require('express');
const mongoose = require('mongoose');
const Fee = require('../models/Fee');
const { protect, allowRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// Get fees: Admin gets all; Student gets only their own
router.get('/', protect, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const fees = await Fee.find().populate('student');
      return res.json(fees);
    }

    if (req.user.role === 'student' && req.user.studentId) {
      const fees = await Fee.find({
        student: req.user.studentId,
      }).populate('student');

      return res.json(fees);
    }

    return res.status(403).json({
      message: 'No student record is linked to this account.',
    });
  } catch (error) {
    res.status(500).json({
      message: 'Failed to fetch fees',
    });
  }
});

// Admin only: Create fee
router.post('/', protect, allowRoles('admin'), async (req, res) => {
  try {
    const fee = new Fee(req.body);
    const savedFee = await fee.save();
    const populatedFee = await Fee.findById(savedFee._id).populate('student');

    res.status(201).json(populatedFee);
  } catch (error) {
    res.status(400).json({
      message: 'Failed to create fee',
      error: error.message,
    });
  }
});

// Admin only: Update fee
router.put('/:id', protect, allowRoles('admin'), async (req, res) => {
  try {
    const { student, amount, month, dueDate, status, paymentDate, paymentMethod } = req.body;

    const updateData = { student, amount, month, dueDate, status };

    if (status === 'Paid') {
      updateData.paymentDate = paymentDate;
      updateData.paymentMethod = paymentMethod;
    }

    const updatedFee = await Fee.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('student');

    if (!updatedFee) {
      return res.status(404).json({
        message: 'Fee record not found',
      });
    }

    res.json(updatedFee);
  } catch (error) {
    res.status(400).json({
      message: 'Failed to update fee',
      error: error.message,
    });
  }
});

// Admin only: Delete fee
router.delete('/:id', protect, allowRoles('admin'), async (req, res) => {
  try {
    const deletedFee = await Fee.findByIdAndDelete(req.params.id);

    if (!deletedFee) {
      return res.status(404).json({
        message: 'Fee record not found',
      });
    }

    res.json({
      message: 'Fee record deleted successfully',
    });
  } catch (error) {
    res.status(400).json({
      message: 'Failed to delete fee',
      error: error.message,
    });
  }
});

module.exports = router;