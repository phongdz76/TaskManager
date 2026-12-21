import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import {
  getDocumentById,
  updateDocument,
  deleteDocument,
  restoreDocument,
  restoreDocumentVersion,
  linkTaskToDocument,
  unlinkTaskFromDocument,
  getDocumentsByTask,
} from "../controllers/documentController.js";

const router = express.Router();

router.get("/by-task/:taskId", protect, getDocumentsByTask);
router.get("/:docId", protect, getDocumentById);
router.patch("/:docId", protect, updateDocument);
router.delete("/:docId", protect, deleteDocument);
router.post("/:docId/restore", protect, restoreDocument);
router.post(
  "/:docId/versions/:versionId/restore",
  protect,
  restoreDocumentVersion,
);
router.post("/:docId/links", protect, linkTaskToDocument);
router.delete("/:docId/links/:taskId", protect, unlinkTaskFromDocument);

export default router;
