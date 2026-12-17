import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";

// 1) Is the user logged in? Reads the token and fills req.user
export const protect = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new AppError("Please log in first", 401));
  }

  const token = header.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch {
    next(new AppError("Invalid or expired token", 401));
  }
};

// 2) Is this role allowed? Use after protect
export const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError("You are not allowed to do this", 403));
  }
  next();
};