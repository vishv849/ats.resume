// Custom error classes for better error handling
class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message, details = null) {
    super(message, 400, details);
    this.name = 'ValidationError';
  }
}

class DatabaseError extends AppError {
  constructor(message, details = null) {
    super(message, 500, details);
    this.name = 'DatabaseError';
  }
}

class FileError extends AppError {
  constructor(message, details = null) {
    super(message, 400, details);
    this.name = 'FileError';
  }
}

class AuthenticationError extends AppError {
  constructor(message, details = null) {
    super(message, 401, details);
    this.name = 'AuthenticationError';
  }
}

class AuthorizationError extends AppError {
  constructor(message, details = null) {
    super(message, 403, details);
    this.name = 'AuthorizationError';
  }
}

class NotFoundError extends AppError {
  constructor(message, details = null) {
    super(message, 404, details);
    this.name = 'NotFoundError';
  }
}

class RateLimitError extends AppError {
  constructor(message, details = null) {
    super(message, 429, details);
    this.name = 'RateLimitError';
  }
}

// Error response formatter
const formatErrorResponse = (error, includeStackTrace = false) => {
  const response = {
    success: false,
    error: {
      name: error.name,
      message: error.message,
      statusCode: error.statusCode || 500,
      timestamp: new Date().toISOString()
    }
  };

  if (error.details) {
    response.error.details = error.details;
  }

  if (includeStackTrace && process.env.NODE_ENV === 'development') {
    response.error.stack = error.stack;
  }

  return response;
};

// Error logger
const errorLogger = {
  logError: (error, context = {}) => {
    const logEntry = {
      timestamp: new Date().toISOString(),
      name: error.name,
      message: error.message,
      stack: error.stack,
      context,
      ...(error.statusCode && { statusCode: error.statusCode }),
      ...(error.details && { details: error.details })
    };

    console.error('❌ ERROR:', JSON.stringify(logEntry, null, 2));
    
    // In production, you might want to send this to a logging service
    if (process.env.NODE_ENV === 'production') {
      // Example: send to Sentry, LogRocket, etc.
      console.log('📊 Production error logging would be sent here');
    }
  },

  logWarning: (message, context = {}) => {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level: 'WARNING',
      message,
      context
    };

    console.warn('⚠️ WARNING:', JSON.stringify(logEntry, null, 2));
  },

  logInfo: (message, context = {}) => {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level: 'INFO',
      message,
      context
    };

    console.info('ℹ️ INFO:', JSON.stringify(logEntry, null, 2));
  }
};

// Error handler middleware
const errorHandler = (err, req, res, next) => {
  let error = err;

  // Log the error
  errorLogger.logError(error, {
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  // Handle specific error types
  if (error.name === 'ValidationError') {
    error = new ValidationError('Validation failed', error.errors);
  } else if (error.name === 'CastError') {
    error = new ValidationError('Invalid ID format');
  } else if (error.code === 11000) {
    error = new ValidationError('Duplicate field value entered');
  } else if (error.name === 'JsonWebTokenError') {
    error = new AuthenticationError('Invalid token');
  } else if (error.name === 'TokenExpiredError') {
    error = new AuthenticationError('Token expired');
  } else if (!error.isOperational) {
    // Generic operational error
    error = new AppError('Something went wrong', 500);
  }

  // Send error response
  const errorResponse = formatErrorResponse(error, process.env.NODE_ENV === 'development');
  res.status(error.statusCode).json(errorResponse);
};

// Async error wrapper
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Validation utilities
const validateRequiredFields = (fields, data) => {
  const missingFields = fields.filter(field => !data[field]);
  if (missingFields.length > 0) {
    throw new ValidationError(`Missing required fields: ${missingFields.join(', ')}`);
  }
};

const validateFileType = (file, allowedTypes) => {
  if (!file) {
    throw new FileError('No file provided');
  }

  if (!allowedTypes.includes(file.mimetype)) {
    throw new FileError(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`);
  }
};

const validateFileSize = (file, maxSize) => {
  if (file.size > maxSize) {
    throw new FileError(`File too large. Maximum size: ${maxSize / 1024 / 1024}MB`);
  }
};

module.exports = {
  AppError,
  ValidationError,
  DatabaseError,
  FileError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  RateLimitError,
  formatErrorResponse,
  errorLogger,
  errorHandler,
  asyncHandler,
  validateRequiredFields,
  validateFileType,
  validateFileSize
};
