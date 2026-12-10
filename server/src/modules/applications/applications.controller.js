import * as service from "./applications.service.js";

export const apply = async (req, res, next) => {
  try {
    const application = await service.applyToJob(req.user.id, req.body, req.file);
    res.status(201).json({ success: true, message: "Application submitted", data: application });
  } catch (error) {
    next(error);
  }
};

export const listMine = async (req, res, next) => {
  try {
    const data = await service.listMyApplications(req.user.id);
    res.json({ success: true, message: "My applications", data });
  } catch (error) {
    next(error);
  }
};

export const getOne = async (req, res, next) => {
  try {
    const data = await service.getApplication(req.params.id, req.user);
    res.json({ success: true, message: "Application", data });
  } catch (error) {
    next(error);
  }
};

export const listApplicants = async (req, res, next) => {
  try {
    const data = await service.listApplicantsForJob(req.user.id, req.params.jobId, req.query);
    res.json({ success: true, message: "Applicants", data });
  } catch (error) {
    next(error);
  }
};

export const updateStatus = async (req, res, next) => {
  try {
    const data = await service.updateStatus(req.params.id, req.user.id, req.body.status, req.body.note);
    res.json({ success: true, message: "Status updated", data });
  } catch (error) {
    next(error);
  }
};

export const withdraw = async (req, res, next) => {
  try {
    const data = await service.withdrawApplication(req.params.id, req.user.id);
    res.json({ success: true, message: "Application withdrawn", data });
  } catch (error) {
    next(error);
  }
};

export const dashboard = async (req, res, next) => {
  try {
    const data = await service.getEmployerDashboard(req.user.id);
    res.json({ success: true, message: "Employer dashboard", data });
  } catch (error) {
    next(error);
  }
};