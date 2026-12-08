import express from "express";
import * as controller from "../controller/controller.js";

const router = express.Router();

// Publik semua -- dipanggil dari landing page, gak perlu login.
router.get("/", controller.getCount);
router.post("/track", controller.track);

export default router;
