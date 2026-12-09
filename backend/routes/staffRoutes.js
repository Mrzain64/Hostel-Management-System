
const express = require('express')
const router = express.Router()
const Staff = require('../models/Staff')
const { protect, allowRoles } = require('../middleware/authMiddleware')

// Require an authenticated admin for all staff operations
router.use(protect, allowRoles('admin'))

// Get all staff members
router.get('/', async (req, res) => {
  try {
    const staff = await Staff.find().sort({ createdAt: -1 })
    res.json(staff)
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch staff' })
  }
})

// Add a staff member
router.post('/', async (req, res) => {
  try {
    const staff = await Staff.create(req.body)
    res.status(201).json(staff)
  } catch (error) {
    res.status(400).json({
      message: error.message || 'Failed to add staff',
    })
  }
})

// Update a staff member
router.put('/:id', async (req, res) => {
  try {
    const staff = await Staff.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )

    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' })
    }

    res.json(staff)
  } catch (error) {
    res.status(400).json({
      message: error.message || 'Failed to update staff',
    })
  }
})

// Delete a staff member
router.delete('/:id', async (req, res) => {
  try {
    const staff = await Staff.findByIdAndDelete(req.params.id)

    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' })
    }

    res.json({ message: 'Staff member deleted successfully' })
  } catch (error) {
    res.status(400).json({ message: 'Invalid staff ID' })
  }
})

module.exports = router