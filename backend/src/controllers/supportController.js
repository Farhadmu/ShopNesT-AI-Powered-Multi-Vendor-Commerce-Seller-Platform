const prisma = require("../lib/prisma");

const createTicket = async (req, res, next) => {
  try {
    const { category, subject, description, relatedOrder, relatedOrderId } = req.body;
    if (!category || !subject || !description) {
      return res.status(400).json({ success: false, message: "category, subject and description are required" });
    }
    const ticket = await prisma.supportTicket.create({
      data: {
        userId: req.user.id,
        category,
        subject,
        description,
        relatedOrderId: relatedOrderId || relatedOrder || null,
      },
    });
    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

const getMyTickets = async (req, res, next) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      where: { userId: req.user.id },
      include: { messages: true },
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
};

const getAllTickets = async (req, res, next) => {
  try {
    const { status } = req.query;
    const where = status ? { status } : {};
    const tickets = await prisma.supportTicket.findMany({
      where,
      include: { user: { select: { name: true, email: true } }, messages: true },
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
};

const replyToTicket = async (req, res, next) => {
  try {
    const { message, status } = req.body;
    const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
    if (!ticket) return res.status(404).json({ success: false, message: "Ticket not found" });

    if (message) {
      await prisma.ticketMessage.create({
        data: { ticketId: ticket.id, senderId: req.user.id, message },
      });
    }

    const updated = await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: { ...(status && { status }) },
      include: { messages: true },
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

module.exports = { createTicket, getMyTickets, getAllTickets, replyToTicket };
