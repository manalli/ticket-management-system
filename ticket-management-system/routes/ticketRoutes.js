const express = require("express");
const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const ticketController = require("../controllers/ticketController")
const commentController = require("../controllers/commentController")

const router = express.Router();

router.post("/", protect, authorize("MANAGER", "USER"), ticketController.createTicket);

router.get("/", protect, authorize("MANAGER","SUPPORT", "USER"), ticketController.
getTickets);

router.patch("/:id/assign", protect, authorize("MANAGER", "SUPPORT"), ticketController.assignTicket);

router.patch("/:id/status", protect, authorize("MANAGER", "SUPPORT"), ticketController.updateTicketStatus);

router.delete("/:id", protect, authorize("MANAGER"), ticketController.deleteTicket);

router.post("/:ticketId/comments",protect, commentController.addComment);

router.get("/:ticketId/comments",protect, commentController.
getComments);

module.exports = router;