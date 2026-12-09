const mongoose = require('mongoose')

const feeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    month: {
      type: String,
      required: true,
    },

    dueDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ['Paid', 'Pending'],
      default: 'Pending',
    },

    paymentDate: {
      type: Date,
    },

    paymentMethod: {
        type: String,
        enum: ['Cash', 'Bank Transfer', 'JazzCash', 'Easypaisa'],
      },
  },
  {
    timestamps: true,
  }
)

module.exports = mongoose.model('Fee', feeSchema)