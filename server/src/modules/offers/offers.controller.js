import * as service from "./offers.service.js";

export const create = async (req, res, next) => {
  try {
    const data = await service.createOffer(req.user.id, req.body.applicationId, req.file);
    res.status(201).json({ success: true, message: "Offer sent", data });
  } catch (error) {
    next(error);
  }
};

export const listMine = async (req, res, next) => {
  try {
    const data = await service.listMyOffers(req.user.id);
    res.json({ success: true, message: "My offers", data });
  } catch (error) {
    next(error);
  }
};

export const respond = async (req, res, next) => {
  try {
    await service.respondToOffer(req.params.id, req.user.id, req.body.decision);
    res.json({ success: true, message: `Offer ${req.body.decision}` });
  } catch (error) {
    next(error);
  }
};