import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const track = asyncHandler(async (req, res) => {
  const total_visits = await service.trackVisit();

  res.json({
    status: 200,
    success: true,
    message: "Sukses",
    data: { total_visits },
  });
});

export const getCount = asyncHandler(async (req, res) => {
  const total_visits = await service.getCount();

  res.json({
    status: 200,
    success: true,
    message: "Sukses",
    data: { total_visits },
  });
});
