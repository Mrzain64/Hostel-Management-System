
const express = require('express')
const Complaint = require('../models/Complaint')
const { protect, allowRoles } = require('../middleware/authMiddleware')

const router = express.Router()

// Only authenticated students can use these endpoints.
router.use(protect, allowRoles('student'))

// Get complaints belonging only to the logged-in student.
router.get('/', async (req, res) => {
  try {
    if (!req.user.studentId) {
      return res.status(403).json({
        message: 'No student record is linked to this account.',
      })
    }

    const complaints = await Complaint.find({
      student: req.user.studentId,
    }).sort({ createdAt: -1 })

    return res.json({ complaints })
  } catch (error) {
    console.error('Student complaints fetch failed:', error.message)
    return res.status(500).json({
      message: 'Failed to fetch your complaints.',
    })
  }
})

// Submit a complaint for the logged-in student.
router.post('/', async (req, res) => {
  try {
    if (!req.user.studentId) {
      return res.status(403).json({
        message: 'No student record is linked to this account.',
      })
    }

    const { title, description, category, priority } = req.body

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof description !== 'string' ||
      !description.trim()
    ) {
      return res.status(400).json({
        message: 'Title and description are required.',
      })
    }

    const allowedCategories = [
      'Maintenance',
      'Cleanliness',
      'Food',
      'Electricity',
      'Water',
      'Internet',
      'Security',
      'Other',
    ]

    const allowedPriorities = ['Low', 'Medium', 'High']

    if (category && !allowedCategories.includes(category)) {
      return res.status(400).json({ message: 'Invalid complaint category.' })
    }

    if (priority && !allowedPriorities.includes(priority)) {
      return res.status(400).json({ message: 'Invalid priority.' })
    }

    const complaint = await Complaint.create({
      student: req.user.studentId,
      title: title.trim(),
      description: description.trim(),
      category: category || 'Other',
      priority: priority || 'Medium',
      // Status is intentionally not accepted from the student.
      status: 'Pending',
    })

    return res.status(201).json({ complaint })
  } catch (error) {
    console.error('Student complaint creation failed:', error.message)
    return res.status(400).json({
      message: 'Failed to submit your complaint.',
    })
  }
})

module.exports = router
