import * as service from "./jobs.service.js";

export const create = async (req, res, next) => {
  try {
    const job = await service.createJob(req.user.id, req.body);
    res.status(201).json({ success: true, message: "Job submitted for approval", data: job });
  } catch (error) {
    next(error);
  }
};

export const listMine = async (req, res, next) => {
  try {
    const jobs = await service.listMyJobs(req.user.id);
    res.json({ success: true, message: "My postings", data: jobs });
  } catch (error) {
    next(error);
  }
};

export const listPending = async (req, res, next) => {
  try {
    const jobs = await service.listJobsByStatus(req.query.status || "pending");
    res.json({ success: true, message: "Postings", data: jobs });
  } catch (error) {
    next(error);
  }
};

export const review = async (req, res, next) => {
  try {
    const job = await service.reviewJob(req.params.id, req.user.id, req.body.status, req.body.remarks);
    res.json({ success: true, message: `Posting ${job.status}`, data: job });
  } catch (error) {
    next(error);
  }
};

export const search = async (req, res, next) => {
  try {
    const data = await service.searchJobs(req.query);
    res.json({ success: true, message: "Jobs", data });
  } catch (error) {
    next(error);
  }
};

export const getOne = async (req, res, next) => {
  try {
    const job = await service.getJobById(req.params.id, req.user);
    res.json({ success: true, message: "Job details", data: job });
  } catch (error) {
    next(error);
  }
};