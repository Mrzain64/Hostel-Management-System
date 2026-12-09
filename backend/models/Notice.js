const mongoose = require('mongoose')

const noticeSchema = new mongoose.Schema(
{
title: {
type: String,
required: true,
trim: true,
},
message: {
type: String,
required: true,
trim: true,
},
category: {
type: String,
enum: ['General', 'Fee', 'Maintenance', 'Event', 'Rules', 'Other'],
default: 'General',
},
priority: {
type: String,
enum: ['Normal', 'Important', 'Urgent'],
default: 'Normal',
},
targetAudience: {
type: String,
enum: ['All Students', 'Specific Students', 'Staff'],
default: 'All Students',
},
specificStudents: [
{
type: mongoose.Schema.Types.ObjectId,
ref: 'Student',
},
],
publishDate: {
type: Date,
default: Date.now,
},
expiryDate: {
type: Date,
default: null,
},
status: {
type: String,
enum: ['Published', 'Draft'],
default: 'Published',
},
},
{ timestamps: true }
)

module.exports = mongoose.model('Notice', noticeSchema)
