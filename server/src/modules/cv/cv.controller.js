import * as service from "./cv.service.js";

export const parse = async (req, res, next) => {
  try {
    const data = await service.parseMyCv(req.user.id);
    res.json({ success: true, message: "Suggestions from your CV. Please review them.", data });
  } catch (error) {
    next(error);
  }
};

export const applySkills = async (req, res, next) => {
  try {
    const data = await service.addSkills(req.user.id, req.body.skills);
    res.json({ success: true, message: "Skills added", data });
  } catch (error) {
    next(error);
  }
};