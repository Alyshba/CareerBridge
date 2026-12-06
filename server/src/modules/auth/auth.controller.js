import { registerUser, loginUser, getUserById } from "./auth.service.js";

export const register = async (req, res, next) => {
  try {
    const user = await registerUser(req.body);
    res.status(201).json({ success: true, message: "Registered successfully", data: user });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const data = await loginUser(req.body);
    res.json({ success: true, message: "Login successful", data });
  } catch (error) {
    next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await getUserById(req.user.id);
    res.json({ success: true, message: "Current user", data: user });
  } catch (error) {
    next(error);
  }
};