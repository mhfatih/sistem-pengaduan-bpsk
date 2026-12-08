import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const get = asyncHandler(async (req, res) => {
  const data = await service.get();

  res.json({
    status: 200,
    success: true,
    message: "Sukses",
    data: data
  });
});

export const getPublic = asyncHandler(async (req, res) => {
  const data = await service.getPublic();

  res.json({
    status: 200,
    success: true,
    message: "Sukses",
    data: data
  });
});

export const update = asyncHandler(async (req, res) => {
  const { name, description, contact_phone, contact_email, contact_hours, show_stats } = req.body;
  const files = {
    auth_picture_file: req.files?.auth_picture_file?.[0]?.path,
    logo_file: req.files?.logo_file?.[0]?.path,
  };
  const removeFlags = {
    auth_picture_file: req.body.remove_auth_picture_file === "1",
    logo_file: req.body.remove_logo_file === "1",
  };
  const data = await service.update(name, description, contact_phone, contact_email, contact_hours, show_stats === "1" || show_stats === "true" ? 1 : 0, files, removeFlags);

  res.json({
    status: 200,
    success: true,
    message: "Sukses",
    data: data
  });
});
