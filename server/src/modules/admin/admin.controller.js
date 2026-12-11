import * as service from "./admin.service.js";

const handle = (action, message, status = 200) => async (req, res, next) => {
  try {
    const data = await action(req);
    res.status(status).json({ success: true, message, data });
  } catch (error) {
    next(error);
  }
};

export const createUser = handle((req) => service.createUser(req.user.id, req.body), "User created", 201);
export const listUsers = handle((req) => service.listUsers(req.query), "Users");
export const setActive = handle((req) => service.setActive(req.user.id, req.params.id, req.body.isActive), "User updated");
export const listAuditLogs = handle((req) => service.listAuditLogs(req.query), "Audit logs");