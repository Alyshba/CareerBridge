import * as service from "./interviews.service.js";

export const schedule = async (req, res, next) => {
  try {
    const data = await service.scheduleInterview(req.user.id, req.body);
    res.status(201).json({ success: true, message: "Interview scheduled", data });
  } catch (error) {
    next(error);
  }
};

export const listMine = async (req, res, next) => {
  try {
    const data = await service.listMyInterviews(req.user);
    res.json({ success: true, message: "Interviews", data });
  } catch (error) {
    next(error);
  }
};

export const feedback = async (req, res, next) => {
  try {
    const data = await service.submitFeedback(req.params.id, req.user.id, req.body);
    res.status(201).json({ success: true, message: "Feedback saved", data });
  } catch (error) {
    next(error);
  }
};