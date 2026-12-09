
const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Login required. Authentication token missing.',
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: 'Authentication configuration is missing.',
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId);

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: 'Account not found or inactive.',
      });
    }

    req.user = user;

    // Temporary-password accounts can only access password change
    // or account information needed to complete first-time setup.
    if (
      user.mustChangePassword &&
      !(
        req.baseUrl === '/api/auth' &&
        (
          req.path === '/change-password' ||
          req.path === '/me'
        )
      )
    ) {
      return res.status(403).json({
        message: 'You must change your temporary password before continuing.',
        code: 'PASSWORD_CHANGE_REQUIRED',
      });
    }

    return next();
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired authentication token.',
    });
  }
}

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'You do not have permission to access this resource.',
      });
    }

    return next();
  };
}

module.exports = { protect, allowRoles };
