const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')
require('dotenv').config()
const studentRoutes = require('./routes/studentRoutes')
const roomRoutes = require('./routes/roomRoutes')
const allocationRoutes = require('./routes/allocationRoutes')
const feeRoutes = require('./routes/feeRoutes')
const complaintRoutes = require('./routes/complaintRoutes')
const noticeRoutes = require('./routes/noticeRoutes')
const staffRoutes = require('./routes/staffRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const staffAttendanceRoutes = require('./routes/staffAttendanceRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const reportRoutes = require('./routes/reportRoutes');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const studentPortalRoutes = require('./routes/studentPortalRoutes');
const studentComplaintRoutes = require('./routes/studentComplaintRoutes');
const studentNoticeRoutes = require('./routes/studentNoticeRoutes')

const app = express()

app.use(cors())
app.use(express.json())
app.use('/api/students', studentRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api/allocations', allocationRoutes)
app.use('/api/fees', feeRoutes)
app.use('/api/complaints', complaintRoutes)
app.use('/api/notices', noticeRoutes)
app.use('/api/staff', staffRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/staff-attendance', staffAttendanceRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/student-portal', studentPortalRoutes);
app.use('/api/student-complaints', studentComplaintRoutes);
app.use('/api/student-notices', studentNoticeRoutes);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected successfully')
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message)
  })

app.get('/', (req, res) => {
  res.send('Hostel Management API is running')
})

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})