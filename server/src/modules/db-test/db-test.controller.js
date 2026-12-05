import { getCurrentTime } from "./db-test.service.js";

export const testDatabase = async (req, res, next) => {
  try {
    const time = await getCurrentTime();
    res.json({ success: true, message: "Database connected", data: time });
  } catch (error) {
    next(error);
  }
};