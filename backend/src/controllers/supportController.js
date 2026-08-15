const SupportTicket = require("../models/SupportTicket");

const createTicket = async (req, res, next) => {
  try {
    const { category, subject, description, relatedOrder } = req.body;
    if (!category || !subject || !description) {
      return res.status(400).json({ success: false, message: "category, subject and description are required" });
    }
    const ticket = await SupportTicket.create({
      user: req.user._id,
      category,
      subject,
      description,
      relatedOrder: relatedOrder || null,
    });
    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

const getMyTickets = async (req, res, next) => {
  try {
    const tickets = await SupportTicket.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
};

const getAllTickets = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const tickets = await SupportTicket.find(filter).populate("user", "name email").sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
};

const replyToTicket = async (req, res, next) => {
  try {
    const { message, status } = req.body;
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: "Ticket not found" });

    if (message) ticket.messages.push({ sender: req.user._id, message });
    if (status) ticket.status = status;
    await ticket.save();

    res.status(200).json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

module.exports = { createTicket, getMyTickets, getAllTickets, replyToTicket };
