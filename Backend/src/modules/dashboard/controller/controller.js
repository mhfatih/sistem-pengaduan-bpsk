import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const getSummary = asyncHandler(async (req, res) => {
    const data = await service.getSummary(req.user, { from: req.query.from, to: req.query.to, work_area_id: req.query.work_area_id });

    res.json({
      status: 200,
      success: true,
      message: "Sukses",
      data,
    });
});
