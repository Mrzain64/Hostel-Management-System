const mongoose = require('mongoose')

const roomSchema = new mongoose.Schema(
  {
    roomNumber: {
      type: String,
      required: true,
    },

    hostel: {
      type: String,
      required: true,
    },

    floor: {
      type: Number,
      required: true,
    },

    capacity: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
      },

      occupiedBeds: {
        type: Number,
        default: 0,
        min: 0,
      },

    status: {
      type: String,
      enum: ['Available', 'Full', 'Maintenance'],
      default: 'Available',
    },
  },
  {
    timestamps: true,
  }
)

module.exports = mongoose.model('Room', roomSchema)