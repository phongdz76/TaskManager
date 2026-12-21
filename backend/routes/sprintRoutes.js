import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import { updateSprint, deleteSprint } from "../controllers/sprintController.js";

const router = express.Router();

router.patch("/:sprintId", protect, updateSprint);
router.delete("/:sprintId", protect, deleteSprint);

export default router;
