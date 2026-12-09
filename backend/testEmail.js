
require('dotenv').config();

const { sendEmail } = require('./utils/emailService');

async function testEmail() {
  try {
    const result = await sendEmail({
      to: process.env.EMAIL_USER,
      subject: 'Hostel Management System - Email Test',
      text: 'your email configuration is working successfully.',
      html: '<h2>Hostel Management System</h2><p>Email configuration is working successfully.</p>',
    });

    console.log('Email sent successfully.');
    console.log('Message ID:', result.messageId);
  } catch (error) {
    console.error('Email test failed:', error.message);
  }
}

testEmail();
