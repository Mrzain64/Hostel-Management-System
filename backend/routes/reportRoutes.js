const express = require('express');
const router = express.Router();

const { protect, allowRoles } = require('../middleware/authMiddleware');

const Student = require('../models/Student');
const Room = require('../models/Room');
const Fee = require('../models/Fee');
const Complaint = require('../models/Complaint');
const Expense = require('../models/Expense');
const Attendance = require('../models/Attendance');
const Staff = require('../models/Staff');
const Inventory = require('../models/Inventory');

// Require a valid login and admin role for all report endpoints.
router.use(protect, allowRoles('admin'));

// GET: Reports and analytics summary
router.get('/', async (req, res) => {
try {
const now = new Date();


const currentMonthStart = new Date(
  now.getFullYear(),
  now.getMonth(),
  1
);

const nextMonthStart = new Date(
  now.getFullYear(),
  now.getMonth() + 1,
  1
);

// Start of the month, five months ago.
const sixMonthStart = new Date(
  now.getFullYear(),
  now.getMonth() - 5,
  1
);

const [
  totalStudents,
  activeStudents,
  inactiveStudents,
  totalRooms,
  roomData,
  paidFees,
  pendingFees,
  monthlyFees,
  monthlyExpenses,
  pendingExpenses,
  complaintCounts,
  totalStaff,
  activeStaff,
  attendanceCounts,
  inventoryItems,
] = await Promise.all([
  Student.countDocuments(),
  Student.countDocuments({ status: 'Active' }),
  Student.countDocuments({ status: 'Inactive' }),

  Room.countDocuments(),
  Room.find().select('capacity occupiedBeds status'),

  Fee.aggregate([
    { $match: { status: 'Paid' } },
    {
      $group: {
        _id: null,
        total: { $sum: '$amount' },
      },
    },
  ]),

  Fee.aggregate([
    { $match: { status: 'Pending' } },
    {
      $group: {
        _id: null,
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
  ]),

  Fee.aggregate([
    {
      $match: {
        status: 'Paid',
        paymentDate: {
          $gte: sixMonthStart,
          $lt: nextMonthStart,
        },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m',
            date: '$paymentDate',
          },
        },
        total: { $sum: '$amount' },
      },
    },
    { $sort: { _id: 1 } },
  ]),

  Expense.aggregate([
    {
      $match: {
        status: 'Paid',
        expenseDate: {
          $gte: sixMonthStart,
          $lt: nextMonthStart,
        },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m',
            date: '$expenseDate',
          },
        },
        total: { $sum: '$amount' },
      },
    },
    { $sort: { _id: 1 } },
  ]),

  Expense.aggregate([
    { $match: { status: 'Pending' } },
    {
      $group: {
        _id: null,
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
  ]),

  Complaint.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ]),

  Staff.countDocuments(),
  Staff.countDocuments({ status: 'Active' }),

  Attendance.aggregate([
    {
      $match: {
        date: {
          $gte: currentMonthStart,
          $lt: nextMonthStart,
        },
      },
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ]),

  Inventory.find().select(
    'quantity purchaseCost condition category'
  ),
]);

const totalBeds = roomData
  .filter((room) => room.status !== 'Maintenance')
  .reduce((sum, room) => sum + room.capacity, 0);

const occupiedBeds = roomData
  .filter((room) => room.status !== 'Maintenance')
  .reduce((sum, room) => sum + room.occupiedBeds, 0);

const availableBeds = Math.max(0, totalBeds - occupiedBeds);

const paidFeeTotal = paidFees[0]?.total || 0;
const pendingFeeTotal = pendingFees[0]?.total || 0;
const pendingExpenseTotal = pendingExpenses[0]?.total || 0;

const monthlyFeeMap = Object.fromEntries(
  monthlyFees.map((item) => [item._id, item.total])
);

const monthlyExpenseMap = Object.fromEntries(
  monthlyExpenses.map((item) => [item._id, item.total])
);

const monthlyFinancials = [];

for (let i = 0; i < 6; i++) {
  const monthDate = new Date(
    now.getFullYear(),
    now.getMonth() - 5 + i,
    1
  );

  const key = [
    monthDate.getFullYear(),
    String(monthDate.getMonth() + 1).padStart(2, '0'),
  ].join('-');

  monthlyFinancials.push({
    month: key,
    feesCollected: monthlyFeeMap[key] || 0,
    expensesPaid: monthlyExpenseMap[key] || 0,
  });
}

const complaints = {
  pending: 0,
  inProgress: 0,
  resolved: 0,
  total: 0,
};

complaintCounts.forEach((item) => {
  complaints.total += item.count;

  if (item._id === 'Pending') {
    complaints.pending = item.count;
  } else if (item._id === 'In Progress') {
    complaints.inProgress = item.count;
  } else if (item._id === 'Resolved') {
    complaints.resolved = item.count;
  }
});

const attendance = {
  present: 0,
  absent: 0,
  late: 0,
  leave: 0,
  total: 0,
};

attendanceCounts.forEach((item) => {
  attendance.total += item.count;

  if (item._id === 'Present') attendance.present = item.count;
  if (item._id === 'Absent') attendance.absent = item.count;
  if (item._id === 'Late') attendance.late = item.count;
  if (item._id === 'Leave') attendance.leave = item.count;
});

const totalInventoryQuantity = inventoryItems.reduce(
  (sum, item) => sum + Number(item.quantity || 0),
  0
);

const inventoryValue = inventoryItems.reduce(
  (sum, item) =>
    sum +
    Number(item.quantity || 0) * Number(item.purchaseCost || 0),
  0
);

const itemsNeedingAttention = inventoryItems
  .filter(
    (item) =>
      item.condition === 'Needs Repair' ||
      item.condition === 'Damaged'
  )
  .reduce((sum, item) => sum + Number(item.quantity || 0), 0);

res.json({
  students: {
    total: totalStudents,
    active: activeStudents,
    inactive: inactiveStudents,
  },

  rooms: {
    total: totalRooms,
    totalBeds,
    occupiedBeds,
    availableBeds,
    occupancyRate:
      totalBeds > 0
        ? Number(((occupiedBeds / totalBeds) * 100).toFixed(1))
        : 0,
  },

  fees: {
    paidTotal: paidFeeTotal,
    pendingTotal: pendingFeeTotal,
    pendingCount: pendingFees[0]?.count || 0,
    monthly: monthlyFinancials,
  },

  expenses: {
    pendingTotal: pendingExpenseTotal,
    pendingCount: pendingExpenses[0]?.count || 0,
    monthly: monthlyFinancials,
  },

  complaints,

  staff: {
    total: totalStaff,
    active: activeStaff,
    attendanceThisMonth: attendance,
  },

  inventory: {
    itemTypes: inventoryItems.length,
    totalQuantity: totalInventoryQuantity,
    estimatedValue: inventoryValue,
    itemsNeedingAttention,
  },
});


} catch (error) {
console.error('Reports API error:', error);


res.status(500).json({
  message: 'Failed to generate reports',
});


}
});

module.exports = router;
