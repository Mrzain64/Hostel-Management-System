
const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: true,
    },

    date: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      required: true,
      enum: ['Present', 'Absent', 'Late', 'Leave'],
    },

    checkIn: {
      type: String,
      default: '',
    },

    checkOut: {
      type: String,
      default: '',
    },

    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

attendanceSchema.index(
  { staffId: 1, date: 1 },
  { unique: true }
);

module.exports = mongoose.model('Attendance', attendanceSchema);