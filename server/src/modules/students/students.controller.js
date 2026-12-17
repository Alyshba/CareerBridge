import * as service from "./students.service.js";

// one small wrapper so we don't repeat try/catch in every function
const handle = (action, message, status = 200) => async (req, res, next) => {
  try {
    const data = await action(req);
    res.status(status).json({ success: true, message, data });
  } catch (error) {
    next(error);
  }
};

export const getProfile = handle((req) => service.getProfile(req.user.id), "Profile");
export const updateProfile = handle((req) => service.updateProfile(req.user.id, req.body), "Profile updated");
export const uploadCv = handle((req) => service.saveCv(req.user.id, req.file), "CV uploaded");
export const addEducation = handle((req) => service.addEducation(req.user.id, req.body), "Education added", 201);
export const deleteEducation = handle((req) => service.deleteEducation(req.user.id, req.params.id), "Education removed");
export const setSkills = handle((req) => service.setSkills(req.user.id, req.body.skills), "Skills updated");
export const listSkills = handle(() => service.listSkills(), "Skills");
export const listDepartments = handle(() => service.listDepartments(), "Departments");
export const listSaved = handle((req) => service.listSavedJobs(req.user.id), "Saved jobs");
export const saveJob = handle(async (req) => { await service.saveJob(req.user.id, req.params.jobId); }, "Job saved", 201);
export const unsaveJob = handle(async (req) => { await service.unsaveJob(req.user.id, req.params.jobId); }, "Job removed from saved");