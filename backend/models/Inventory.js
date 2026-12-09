
const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      enum: [
        'Furniture',
        'Appliances',
        'Electronics',
        'Kitchen',
        'Bedding',
        'Cleaning Supplies',
        'Plumbing',
        'Electrical',
        'Other',
      ],
    },

    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
    },

    condition: {
      type: String,
      required: true,
      enum: ['New', 'Good', 'Needs Repair', 'Damaged'],
      default: 'Good',
    },

    purchaseDate: {
      type: Date,
      default: Date.now,
    },

    purchaseCost: {
      type: Number,
      min: 0,
      default: 0,
    },

    supplier: {
      type: String,
      trim: true,
      default: '',
    },

    location: {
      type: String,
      trim: true,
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

module.exports = mongoose.model('Inventory', inventorySchema);