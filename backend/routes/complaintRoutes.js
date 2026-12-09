
const express = require('express')
const Complaint = require('../models/Complaint')
const { protect, allowRoles } = require('../middleware/authMiddleware')

const router = express.Router()

// Only logged-in admins can access complaints
router.use(protect, allowRoles('admin'))

// Get all complaints
router.get('/', async (req, res) => {
  try {
    const complaints = await Complaint.find()
      .populate('student')
      .sort({ createdAt: -1 })

    res.json(complaints)
  } catch (error) {
    res.status(500).json({
      message: 'Failed to fetch complaints',
      error: error.message,
    })
  }
})

// Create complaint
router.post('/', async (req, res) => {
  try {
    const complaint = new Complaint(req.body)
    const savedComplaint = await complaint.save()

    const populatedComplaint = await Complaint.findById(savedComplaint._id)
      .populate('student')

    res.status(201).json(populatedComplaint)
  } catch (error) {
    res.status(400).json({
      message: 'Failed to create complaint',
      error: error.message,
    })
  }
})

// Update complaint
router.put('/:id', async (req, res) => {
  try {
    const updatedComplaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    ).populate('student')

    if (!updatedComplaint) {
      return res.status(404).json({
        message: 'Complaint not found',
      })
    }

    res.json(updatedComplaint)
  } catch (error) {
    res.status(400).json({
      message: 'Failed to update complaint',
      error: error.message,
    })
  }
})

// Delete complaint
router.delete('/:id', async (req, res) => {
  try {
    const deletedComplaint = await Complaint.findByIdAndDelete(req.params.id)

    if (!deletedComplaint) {
      return res.status(404).json({
        message: 'Complaint not found',
      })
    }

    res.json({
      message: 'Complaint deleted successfully',
    })
  } catch (error) {
    res.status(400).json({
      message: 'Failed to delete complaint',
      error: error.message,
    })
  }
})

module.exports = router