
const express = require('express')
const Room = require('../models/Room')
const Student = require('../models/Student')
const Allocation = require('../models/Allocation')
const { protect, allowRoles } = require('../middleware/authMiddleware')

const router = express.Router()

// Require Admin authentication for every allocation endpoint
router.use(protect, allowRoles('admin'))

// Sync room occupancy with active allocations
const syncRoomOccupancy = async (roomId) => {
  const room = await Room.findById(roomId)

  if (!room) {
    throw new Error('Room not found')
  }

  const activeAllocations = await Allocation.countDocuments({
    room: roomId,
    status: 'Active',
  })

  room.occupiedBeds = activeAllocations

  if (room.status !== 'Maintenance') {
    room.status =
      activeAllocations >= room.capacity ? 'Full' : 'Available'
  }

  await room.save()
  return room
}

// Get all allocations
router.get('/', async (req, res) => {
  try {
    const allocations = await Allocation.find()
      .populate('student')
      .populate('room')

    res.json(allocations)
  } catch (error) {
    res.status(500).json({
      message: 'Failed to fetch allocations',
      error: error.message,
    })
  }
})

// Create an allocation
router.post('/', async (req, res) => {
  try {
    const { student, room, bedNumber } = req.body

    if (!student || !room || !Number.isInteger(Number(bedNumber))) {
      return res.status(400).json({
        message: 'Student, room and a valid bed number are required',
      })
    }

    const studentExists = await Student.findById(student)

    if (!studentExists) {
      return res.status(404).json({ message: 'Student not found' })
    }

    const roomExists = await Room.findById(room)

    if (!roomExists) {
      return res.status(404).json({ message: 'Room not found' })
    }

    const bed = Number(bedNumber)

    if (bed < 1 || bed > roomExists.capacity) {
      return res.status(400).json({
        message: 'Bed number must be within the room capacity',
      })
    }

    if (roomExists.status === 'Maintenance') {
      return res.status(400).json({
        message: 'Room is under maintenance',
      })
    }

    const existingStudentAllocation = await Allocation.findOne({
      student,
      status: 'Active',
    })

    if (existingStudentAllocation) {
      return res.status(400).json({
        message: 'Student already has an active room allocation',
      })
    }

    const existingBedAllocation = await Allocation.findOne({
      room,
      bedNumber: bed,
      status: 'Active',
    })

    if (existingBedAllocation) {
      return res.status(400).json({
        message: 'This bed is already occupied',
      })
    }

    const activeAllocations = await Allocation.countDocuments({
      room,
      status: 'Active',
    })

    if (activeAllocations >= roomExists.capacity) {
      return res.status(400).json({ message: 'Room is already full' })
    }

    const allocation = new Allocation({
      student,
      room,
      bedNumber: bed,
    })

    const savedAllocation = await allocation.save()

    await syncRoomOccupancy(room)

    const populatedAllocation = await Allocation.findById(savedAllocation._id)
      .populate('student')
      .populate('room')

    res.status(201).json(populatedAllocation)
  } catch (error) {
    res.status(400).json({
      message: 'Failed to create allocation',
      error: error.message,
    })
  }
})


router.put('/:id', async (req, res) => {
  try {
    const allocation = await Allocation.findById(req.params.id)

    if (!allocation) {
      return res.status(404).json({ message: 'Allocation not found' })
    }

    if (allocation.status === 'Vacated') {
      return res.status(400).json({
        message: 'A vacated allocation cannot be edited',
      })
    }

    const { student, room, bedNumber } = req.body

    const newStudentId = student || allocation.student.toString()
    const newRoomId = room || allocation.room.toString()
    const newBedNumber =
      bedNumber !== undefined ? Number(bedNumber) : allocation.bedNumber

    const studentExists = await Student.findById(newStudentId)
    if (!studentExists) {
      return res.status(404).json({ message: 'Student not found' })
    }

    const roomExists = await Room.findById(newRoomId)
    if (!roomExists) {
      return res.status(404).json({ message: 'Room not found' })
    }

    if (
      !Number.isInteger(newBedNumber) ||
      newBedNumber < 1 ||
      newBedNumber > roomExists.capacity
    ) {
      return res.status(400).json({
        message: 'Bed number must be within the room capacity',
      })
    }

    if (roomExists.status === 'Maintenance') {
      return res.status(400).json({
        message: 'Room is under maintenance',
      })
    }

    const duplicateStudent = await Allocation.findOne({
      student: newStudentId,
      status: 'Active',
      _id: { $ne: allocation._id },
    })

    if (duplicateStudent) {
      return res.status(400).json({
        message: 'Student already has another active room allocation',
      })
    }

    const duplicateBed = await Allocation.findOne({
      room: newRoomId,
      bedNumber: newBedNumber,
      status: 'Active',
      _id: { $ne: allocation._id },
    })

    if (duplicateBed) {
      return res.status(400).json({
        message: 'This bed is already occupied',
      })
    }

    allocation.student = newStudentId
    allocation.room = newRoomId
    allocation.bedNumber = newBedNumber

    await allocation.save()

    const roomIds = new Set([
      allocation.room.toString(),
      newRoomId.toString(),
    ])

    // Refresh room occupancy after saving the allocation.
    for (const roomId of roomIds) {
      await syncRoomOccupancy(roomId)
    }

    const updatedAllocation = await Allocation.findById(allocation._id)
      .populate('student')
      .populate('room')

    res.json(updatedAllocation)
  } catch (error) {
    res.status(400).json({
      message: 'Failed to update allocation',
      error: error.message,
    })
  }
})

// Vacate a student
router.put('/:id/vacate', async (req, res) => {
  try {
    const allocation = await Allocation.findById(req.params.id)

    if (!allocation) {
      return res.status(404).json({ message: 'Allocation not found' })
    }

    if (allocation.status === 'Vacated') {
      return res.status(400).json({
        message: 'Student is already vacated',
      })
    }

    allocation.status = 'Vacated'
    await allocation.save()

    const room = await syncRoomOccupancy(allocation.room)

    res.json({
      message: 'Student vacated successfully',
      allocation,
      room,
    })
  } catch (error) {
    res.status(400).json({
      message: 'Failed to vacate student',
      error: error.message,
    })
  }
})

// Delete an allocation
router.delete('/:id', async (req, res) => {
  try {
    const deletedAllocation = await Allocation.findByIdAndDelete(
      req.params.id
    )

    if (!deletedAllocation) {
      return res.status(404).json({ message: 'Allocation not found' })
    }

    await syncRoomOccupancy(deletedAllocation.room)

    res.json({ message: 'Allocation deleted successfully' })
  } catch (error) {
    res.status(400).json({
      message: 'Failed to delete allocation',
      error: error.message,
    })
  }
})

module.exports = router