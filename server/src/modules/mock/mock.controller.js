import * as service from "./mock.service.js";

const handle = (action, message, status = 200) => async (req, res, next) => {
  try {
    const data = await action(req);
    res.status(status).json({ success: true, message, data });
  } catch (error) {
    next(error);
  }
};

export const addQuestion = handle((req) => service.addQuestion(req.body), "Question added", 201);
export const listQuestions = handle(() => service.listQuestions(), "Question bank");
export const categories = handle(() => service.listCategories(), "Categories");
export const start = handle((req) => service.startAttempt(req.user.id, req.body), "Mock interview started", 201);
export const submit = handle((req) => service.submitAnswers(req.params.id, req.user.id, req.body.answers), "Mock interview scored");
export const mine = handle((req) => service.listMyAttempts(req.user.id), "My attempts");