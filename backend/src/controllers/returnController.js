const prisma = require("../lib/prisma");

const createReturnRequest = async (req, res, next) => {
  try {
    const { orderId, orderItemId, type, reason, images } = req.body;
    const order = await prisma.order.findFirst({ where: { id: orderId, userId: req.user.id }, include: { items: true } });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    const item = order.items.find((i) => i.id === orderItemId);
    if (!item) return res.status(404).json({ success: false, message: "Order item not found" });
    if (item.itemStatus !== "DELIVERED") {
      return res.status(400).json({ success: false, message: "Only delivered items can be returned" });
    }

    const request = await prisma.returnRequest.create({
      data: {
        orderId,
        orderItemId,
        userId: req.user.id,
        type,
        reason,
        images: images || [],
      },
    });

    res.status(201).json({ success: true, data: request });
  } catch (err) {
    next(err);
  }
};

const getMyReturnRequests = async (req, res, next) => {
  try {
    const requests = await prisma.returnRequest.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json({ success: true, data: requests });
  } catch (err) {
    next(err);
  }
};

const getAllReturnRequests = async (req, res, next) => {
  try {
    const { status } = req.query;
    const where = status ? { status } : {};
    const requests = await prisma.returnRequest.findMany({
      where,
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json({ success: true, data: requests });
  } catch (err) {
    next(err);
  }
};

const updateReturnStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const valid = ["REQUESTED", "APPROVED", "PICKUP", "RECEIVED", "REFUNDED", "REJECTED"];
    if (!valid.includes(status)) return res.status(400).json({ success: false, message: "Invalid status" });

    const request = await prisma.returnRequest.update({ where: { id: req.params.id }, data: { status } });

    if (status === "REFUNDED") {
      await prisma.orderItem.update({ where: { id: request.orderItemId }, data: { itemStatus: "REFUNDED" } });
    }

    res.status(200).json({ success: true, data: request });
  } catch (err) {
    next(err);
  }
};

module.exports = { createReturnRequest, getMyReturnRequests, getAllReturnRequests, updateReturnStatus };
