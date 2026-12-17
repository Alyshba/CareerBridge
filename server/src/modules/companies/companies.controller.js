import * as service from "./companies.service.js";

export const saveMine = async (req, res, next) => {
  try {
    const company = await service.saveMyCompany(req.user.id, req.body);
    res.json({ success: true, message: "Company profile saved", data: company });
  } catch (error) {
    next(error);
  }
};

export const getMine = async (req, res, next) => {
  try {
    const company = await service.getMyCompany(req.user.id);
    res.json({ success: true, message: "Company profile", data: company });
  } catch (error) {
    next(error);
  }
};

export const listByStatus = async (req, res, next) => {
  try {
    const status = req.query.status || "pending";
    const companies = await service.listCompaniesByStatus(status);
    res.json({ success: true, message: "Companies", data: companies });
  } catch (error) {
    next(error);
  }
};

export const verify = async (req, res, next) => {
  try {
    const company = await service.verifyCompany(req.params.id, req.user.id, req.body.status);
    res.json({ success: true, message: `Company ${company.verification_status}`, data: company });
  } catch (error) {
    next(error);
  }
};