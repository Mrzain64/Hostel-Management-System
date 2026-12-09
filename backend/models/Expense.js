const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
{
title: {
type: String,
required: true,
trim: true,
},
category: {
type: String,
required: true,
enum: [
'Electricity',
'Gas',
'Water',
'Groceries',
'Staff Salary',
'Maintenance',
'Internet',
'Cleaning',
'Other',
],
},
amount: {
type: Number,
required: true,
min: 0,
},
expenseDate: {
type: Date,
required: true,
default: Date.now,
},
paidTo: {
type: String,
trim: true,
default: '',
},
paymentMethod: {
type: String,
enum: ['Cash', 'Bank Transfer', 'Easypaisa', 'Jazzcash', 'Other'],
default: 'Cash',
},
description: {
type: String,
trim: true,
default: '',
},
status: {
type: String,
enum: ['Paid', 'Pending'],
default: 'Paid',
},
},
{ timestamps: true }
);

module.exports = mongoose.model('Expense', expenseSchema);
