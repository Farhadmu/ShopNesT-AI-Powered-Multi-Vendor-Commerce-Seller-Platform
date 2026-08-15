const express = require("express");
const { createTicket, getMyTickets } = require("../controllers/supportController");
const { createReturnRequest, getMyReturnRequests } = require("../controllers/returnController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);
router.post("/tickets", createTicket);
router.get("/tickets", getMyTickets);
router.post("/returns", createReturnRequest);
router.get("/returns", getMyReturnRequests);

module.exports = router;
