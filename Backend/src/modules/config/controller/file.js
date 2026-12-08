import * as service from "../service/file.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { sendStored } from "../../../utils/storage.util.js";

export const view = asyncHandler(async (req, res) => {
    const { field } = req.params;

    const ref = await service.viewFile(field);

    await sendStored(res, ref, { isPublic: true });
});