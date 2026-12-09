
const express = require('express')
const Room = require('../models/Room')
const { protect, allowRoles } = require('../middleware/authMiddleware')

const router = express.Router()

// All room routes require an authenticated Admin
router.use(protect, allowRoles('admin'))

// Get all rooms
router.get('/', async (req, res) => {
  try {
    const rooms = await Room.find()
    res.json(rooms)
  } catch (error) {
    res.status(500).json({
      message: 'Failed to fetch rooms',
      error: error.message,
    })
  }
})

// Create a room
router.post('/', async (req, res) => {
  try {
    const room = new Room(req.body)
    const savedRoom = await room.save()

    res.status(201).json(savedRoom)
  } catch (error) {
    res.status(400).json({
      message: 'Failed to create room',
      error: error.message,
    })
  }
})

// Update a room
router.put('/:id', async (req, res) => {
  try {
    const updatedRoom = await Room.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    )

    if (!updatedRoom) {
      return res.status(404).json({
        message: 'Room not found',
      })
    }

    res.json(updatedRoom)
  } catch (error) {
    res.status(400).json({
      message: 'Failed to update room',
      error: error.message,
    })
  }
})

// Delete a room
router.delete('/:id', async (req, res) => {
  try {
    const deletedRoom = await Room.findByIdAndDelete(req.params.id)

    if (!deletedRoom) {
      return res.status(404).json({
        message: 'Room not found',
      })
    }

    res.json({
      message: 'Room deleted successfully',
    })
  } catch (error) {
    console.error('ROOM DELETE ERROR:', error.message)

    res.status(400).json({
      message: 'Failed to delete room',
      error: error.message,
    })
  }
})

module.exports = router