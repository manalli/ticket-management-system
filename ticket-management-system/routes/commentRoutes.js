const express = require("express");
const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const commentController = require("../controllers/commentController")

const router = express.Router();

router.patch("/comments/:id", protect, authorize("MANAGER", "USER"), commentController.editComment);

router.delete("/comments/:id", protect, authorize("MANAGER", "USER"), commentController.deleteComment);

module.exports = router;