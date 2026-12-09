
const express = require('express')
const mongoose = require('mongoose')
const router = express.Router()

const Notice = require('../models/Notice')
const Student = require('../models/Student')
const { protect, allowRoles } = require('../middleware/authMiddleware')

// Only logged-in admins can manage notices
router.use(protect, allowRoles('admin'))

async function validateAudience(data) {
  if (data.targetAudience !== 'Specific Students') {
    return { specificStudents: [] }
  }

  const ids = Array.isArray(data.specificStudents)
    ? [...new Set(data.specificStudents.map(String))]
    : []

  if (ids.length === 0) {
    throw new Error('Please select at least one student.')
  }

  if (!ids.every((id) => mongoose.isValidObjectId(id))) {
    throw new Error('One or more selected student IDs are invalid.')
  }

  const students = await Student.find({
    _id: { $in: ids },
  }).select('_id')

  if (students.length !== ids.length) {
    throw new Error('One or more selected students were not found.')
  }

  return { specificStudents: ids }
}

// GET: Fetch all notices
router.get('/', async (req, res) => {
  try {
    const notices = await Notice.find()
      .populate('specificStudents', 'name registrationNumber')
      .sort({ createdAt: -1 })

    res.json(notices)
  } catch (error) {
    res.status(500).json({
      message: 'Failed to fetch notices',
      error: error.message,
    })
  }
})

// POST: Create notice
router.post('/', async (req, res) => {
  try {
    const audienceData = await validateAudience(req.body)

    const notice = await Notice.create({
      ...req.body,
      ...audienceData,
    })

    res.status(201).json(notice)
  } catch (error) {
    res.status(400).json({
      message: error.message || 'Failed to create notice',
    })
  }
})

// PUT: Update notice
router.put('/:id', async (req, res) => {
  try {
    const audienceData = await validateAudience(req.body)

    const notice = await Notice.findByIdAndUpdate(
      req.params.id,
      { ...req.body, ...audienceData },
      { new: true, runValidators: true }
    ).populate('specificStudents', 'name registrationNumber')

    if (!notice) {
      return res.status(404).json({
        message: 'Notice not found',
      })
    }

    res.json(notice)
  } catch (error) {
    res.status(400).json({
      message: error.message || 'Failed to update notice',
    })
  }
})

// DELETE: Delete notice
router.delete('/:id', async (req, res) => {
  try {
    const notice = await Notice.findByIdAndDelete(req.params.id)

    if (!notice) {
      return res.status(404).json({
        message: 'Notice not found',
      })
    }

    res.json({
      message: 'Notice deleted successfully',
    })
  } catch (error) {
    res.status(400).json({
      message: 'Failed to delete notice',
    })
  }
})

module.exports = router