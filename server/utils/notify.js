const Notification = require('../models/Notification');

const createNotification = async ({ recipientId, type, message, rideId, requestId }) => {
  try {
    return await Notification.create({
      recipientId,
      type,
      message,
      rideId,
      requestId,
    });
  } catch (error) {
    console.error('Notification creation failed:', error.message);
    return null;
  }
};

module.exports = { createNotification };
