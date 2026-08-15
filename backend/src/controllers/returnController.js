const ReturnRequest = require("../models/ReturnRequest");
const Order = require("../models/Order");

const createReturnRequest = async (req, res, next) => {
  try {
    const { orderId, orderItemId, type, reason, images } = req.body;
    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    const item = order.items.id(orderItemId);
    if (!item) return res.status(404).json({ success: false, message: "Order item not found" });
    if (item.itemStatus !== "DELIVERED") {
      return res.status(400).json({ success: false, message: "Only delivered items can be returned" });
    }

    const request = await ReturnRequest.create({
      order: orderId,
      orderItemId,
      user: req.user._id,
      type,
      reason,
      images,
    });

    res.status(201).json({ success: true, data: request });
  } catch (err) {
    next(err);
  }
};

const getMyReturnRequests = async (req, res, next) => {
  try {
    const requests = await ReturnRequest.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: requests });
  } catch (err) {
    next(err);
  }
};

const getAllReturnRequests = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const requests = await ReturnRequest.find(filter).populate("user", "name email").sort({ createdAt: -1 });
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

    const request = await ReturnRequest.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (status === "REFUNDED") {
      await Order.updateOne(
        { _id: request.order, "items._id": request.orderItemId },
        { $set: { "items.$.itemStatus": "REFUNDED" } }
      );
    }
    res.status(200).json({ success: true, data: request });
  } catch (err) {
    next(err);
  }
};

module.exports = { createReturnRequest, getMyReturnRequests, getAllReturnRequests, updateReturnStatus };
