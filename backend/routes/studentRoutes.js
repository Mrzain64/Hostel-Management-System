const express = require('express');
const mongoose = require('mongoose');
const Student = require('../models/Student');
const User = require('../models/User');
const { protect, allowRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// All student routes require an authenticated Admin.
router.use(protect, allowRoles('admin'));

const allowedFields = ['name', 'registration', 'room', 'phone', 'status'];

// Get all students.
router.get('/', async (req, res) => {
  try {
    const students = await Student.find();
    res.json(students);
  } catch (error) {
    console.error('Failed to fetch students:', error.message);
    res.status(500).json({ message: 'Failed to fetch students.' });
  }
});

// Create a student.
router.post('/', async (req, res) => {
  try {
    const studentData = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        studentData[field] = req.body[field];
      }
    }

    const student = await Student.create(studentData);
    res.status(201).json(student);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A student with this registration number already exists.',
      });
    }

    res.status(400).json({
      message: 'Failed to create student.',
      error: error.message,
    });
  }
});

// Update a student and keep the linked login account name synchronized.
router.put('/:id', async (req, res) => {
  const session = await mongoose.startSession();

  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid student ID.' });
    }

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: 'Please provide at least one valid field to update.',
      });
    }

    let updatedStudent;

    await session.withTransaction(async () => {
      updatedStudent = await Student.findByIdAndUpdate(
        req.params.id,
        { $set: updates },
        {
          new: true,
          runValidators: true,
          session,
        }
      );

      if (!updatedStudent) {
        throw new Error('STUDENT_NOT_FOUND');
      }

      if (updates.name !== undefined) {
        await User.updateMany(
          { studentId: updatedStudent._id, role: 'student' },
          { $set: { name: updatedStudent.name } },
          { session, runValidators: true }
        );
      }
    });

    return res.json(updatedStudent);
  } catch (error) {
    if (error.message === 'STUDENT_NOT_FOUND') {
      return res.status(404).json({ message: 'Student not found.' });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A student with this registration number already exists.',
      });
    }

    console.error('Failed to update student:', error.message);
    return res.status(400).json({
      message: 'Failed to update student.',
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
});

// Delete a student.
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid student ID.' });
    }

    const deletedStudent = await Student.findByIdAndDelete(req.params.id);

    if (!deletedStudent) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    res.json({ message: 'Student deleted successfully.' });
  } catch (error) {
    console.error('Failed to delete student:', error.message);
    res.status(400).json({ message: 'Failed to delete student.' });
  }
});

module.exports = router;