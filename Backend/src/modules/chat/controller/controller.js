import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const send = asyncHandler(async (req, res) => {
  const { message, sessionId } = req.body;
  const data = await service.send(message, sessionId, req.user);

  res.json({ status: 200, success: true, message: "Sukses", data });
});

export const caseStatus = asyncHandler(async (req, res) => {
  const data = await service.caseStatus(req.query.caseNumber);

  res.json({ status: 200, success: true, message: "Sukses", data });
});

export const myCases = asyncHandler(async (req, res) => {
  const data = await service.myCases(req.query.userId);

  res.json({ status: 200, success: true, message: "Sukses", data });
});

export const workAreas = asyncHandler(async (req, res) => {
  const data = await service.workAreas();

  res.json({ status: 200, success: true, message: "Sukses", data });
});

export const knowledge = asyncHandler(async (req, res) => {
  const data = await service.knowledge();

  res.json({ status: 200, success: true, message: "Sukses", data });
});
