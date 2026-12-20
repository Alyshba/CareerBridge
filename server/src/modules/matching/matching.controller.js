import * as service from "./matching.service.js";

const handle = (action, message) => async (req, res, next) => {
  try {
    const data = await action(req);
    res.json({ success: true, message, data });
  } catch (error) {
    next(error);
  }
};

export const recommended = handle((req) => service.recommendedJobs(req.user.id), "Recommended jobs");
export const forJob = handle((req) => service.matchForJob(req.user.id, req.params.jobId), "Match score");
export const applicants = handle((req) => service.rankApplicants(req.user.id, req.params.jobId), "Applicants ranked by match");