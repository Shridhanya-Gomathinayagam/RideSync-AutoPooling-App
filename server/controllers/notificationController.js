const Notification = require('../models/Notification');

const getNotifications = async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipientId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(50),
      Notification.countDocuments({ recipientId: req.user._id, isRead: false }),
    ]);

    return res.status(200).json({ notifications, unreadCount });
  } catch (error) {
    return next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      res.status(404);
      return next(new Error('Notification not found'));
    }

    if (notification.recipientId.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('You can only update your own notifications'));
    }

    if (!notification.isRead) {
      notification.isRead = true;
      await notification.save();
    }

    const unreadCount = await Notification.countDocuments({
      recipientId: req.user._id,
      isRead: false,
    });

    return res.status(200).json({ notification, unreadCount });
  } catch (error) {
    return next(error);
  }
};

const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipientId: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    return res.status(200).json({
      message: 'All notifications marked as read',
      unreadCount: 0,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getNotifications, markAsRead, markAllAsRead };
