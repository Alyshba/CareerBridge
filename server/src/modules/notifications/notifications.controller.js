import * as service from "./notifications.service.js";

export const list = async (req, res, next) => {
  try {
    const data = await service.listMine(req.user.id);
    res.json({ success: true, message: "Notifications", data });
  } catch (error) {
    next(error);
  }
};

export const read = async (req, res, next) => {
  try {
    await service.markRead(req.params.id, req.user.id);
    res.json({ success: true, message: "Marked as read" });
  } catch (error) {
    next(error);
  }
};

export const readAll = async (req, res, next) => {
  try {
    await service.markAllRead(req.user.id);
    res.json({ success: true, message: "All marked as read" });
  } catch (error) {
    next(error);
  }
};