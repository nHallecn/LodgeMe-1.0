
const VisitRequestService = require("../services/VisitRequestService");

exports.createVisitRequest = async (req, res, next) => {
  try {
    const { propertyId, requestedDate, requestedTime, notes } = req.body;
    const { date } = require("../middleware/validation");
    if (!date(requestedDate) || requestedDate < new Date().toISOString().slice(0,10) || typeof requestedTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(requestedTime) || (notes != null && (typeof notes !== "string" || notes.length > 1000))) return res.status(400).json({ message: "Invalid visit date, time or notes" });
    const visitId = await VisitRequestService.createVisitRequest(
      propertyId, req.user.id, requestedDate, requestedTime, notes
    );
    res.status(201).json({ message: "Visit request sent successfully", visitId });
  } catch (e) { next(e); }
};

exports.getVisitRequestById = async (req, res, next) => {
  try {
    const visit = await VisitRequestService.getVisitRequestById(req.params.id);
    if (!visit) return res.status(404).json({ message: "Not found" });
    res.status(200).json(visit);
  } catch (e) { next(e); }
};

exports.getGuestVisits = async (req, res, next) => {
  try {
    const visits = await VisitRequestService.getVisitRequestsByGuest(req.user.id);
    res.status(200).json(visits);
  } catch (e) { next(e); }
};

exports.getLandlordVisits = async (req, res, next) => {
  try {
    const visits = await VisitRequestService.getVisitRequestsByLandlord(req.user.id);
    res.status(200).json(visits);
  } catch (e) { next(e); }
};

exports.updateVisitStatus = async (req, res, next) => {
  try {
    if (!["approved","rejected"].includes(req.body.status)) return res.status(400).json({message:"Choose approved or rejected"});
    const affected = await VisitRequestService.updateVisitStatus(req.params.id, req.body.status);
    if (affected === 0) return res.status(409).json({ message: "Visit request is no longer pending" });
    res.status(200).json({ message: "Visit status updated" });
  } catch (e) { next(e); }
};
