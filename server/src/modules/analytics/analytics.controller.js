import * as service from "./analytics.service.js";

const handle = (action, message) => async (req, res, next) => {
  try {
    const data = await action(req);
    res.json({ success: true, message, data });
  } catch (error) {
    next(error);
  }
};

const sendCsv = (res, filename, rows) => {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(service.toCsv(rows));
};

export const dashboard = handle((req) => service.dashboardFor(req.user), "Dashboard");
export const placements = handle(() => service.placementStats(), "Placement statistics");
export const funnel = handle((req) => service.hiringFunnel(req.user), "Hiring funnel");

export const placementsCsv = async (req, res, next) => {
  try {
    sendCsv(res, "placements.csv", await service.placementReportRows());
  } catch (error) {
    next(error);
  }
};

export const applicationsCsv = async (req, res, next) => {
  try {
    sendCsv(res, "applications.csv", await service.applicationReportRows(req.user));
  } catch (error) {
    next(error);
  }
};