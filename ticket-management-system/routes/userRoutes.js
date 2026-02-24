const express = require("express");
const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const userController = require("../controllers/userController");

const router = express.Router();

router.post("/", protect, authorize("MANAGER"), userController.createUser);
router.get("/", protect, authorize("MANAGER"), userController.getUsers);

module.exports = router;