import * as service from "./internships.service.js";

const handle = (action, message, status = 200) => async (req, res, next) => {
  try {
    const data = await action(req);
    res.status(status).json({ success: true, message, data });
  } catch (error) {
    next(error);
  }
};

export const list = handle((req) => service.listInternships(req.user, req.query.status), "Internships");
export const getOne = handle((req) => service.getInternship(req.params.id, req.user), "Internship");
export const decide = handle((req) => service.decideInternship(req.params.id, req.user.id, req.body), "Decision saved");
export const assign = handle((req) => service.assignSupervisors(req.params.id, req.user.id, req.body), "Supervisors assigned");
export const listLogbook = handle((req) => service.listLogbook(req.params.id, req.user), "Logbook");
export const addLogbook = handle((req) => service.addLogbookEntry(req.params.id, req.user, req.body), "Logbook entry saved", 201);
export const reviewLogbook = handle((req) => service.reviewLogbookEntry(req.params.id, req.params.entryId, req.user, req.body), "Entry reviewed");
export const listAttendance = handle((req) => service.listAttendance(req.params.id, req.user), "Attendance");
export const addAttendance = handle((req) => service.recordAttendance(req.params.id, req.user, req.body), "Attendance saved", 201);
export const addEvaluation = handle((req) => service.submitEvaluation(req.params.id, req.user, req.body), "Evaluation saved", 201);
export const submitReport = handle((req) => service.submitReport(req.params.id, req.user, req.file), "Report submitted", 201);
export const reviewReport = handle((req) => service.reviewReport(req.params.id, req.user, req.body), "Report reviewed");
export const addFeedback = handle((req) => service.submitFeedback(req.params.id, req.user, req.body), "Feedback saved", 201);
export const staff = handle(() => service.listStaff(), "Staff");