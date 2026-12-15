const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");

const createHttpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateObjectId = (id, res) => {
  if (typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id)) {
    res.status(400).json({ message: "Invalid ID" });
    return false;
  }

  return true;
};

const validateOrderBody = (body, res) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    res.status(400).json({ message: "Request body must be a JSON object" });
    return false;
  }

  const unsupportedFields = Object.keys(body).filter(
    (field) => !["userName", "items"].includes(field),
  );

  if (unsupportedFields.length > 0) {
    res.status(400).json({
      message: `Unsupported field(s): ${unsupportedFields.join(", ")}`,
    });
    return false;
  }

  if (typeof body.userName !== "string" || !body.userName.trim()) {
    res.status(400).json({ message: "User name is required" });
    return false;
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    res.status(400).json({ message: "At least one order item is required" });
    return false;
  }

  const quantitiesByProduct = new Map();

  for (const item of body.items) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      res.status(400).json({ message: "Each order item must be an object" });
      return false;
    }

    const unsupportedItemFields = Object.keys(item).filter(
      (field) => !["productId", "quantity"].includes(field),
    );

    if (unsupportedItemFields.length > 0) {
      res.status(400).json({
        message: `Unsupported order item field(s): ${unsupportedItemFields.join(", ")}`,
      });
      return false;
    }

    if (!validateObjectId(item.productId, res)) return false;

    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
      res
        .status(400)
        .json({ message: "Quantity must be a whole number of 1 or more" });
      return false;
    }

    const productId = item.productId.toLowerCase();
    quantitiesByProduct.set(
      productId,
      (quantitiesByProduct.get(productId) || 0) + item.quantity,
    );
  }

  return Array.from(quantitiesByProduct, ([productId, quantity]) => ({
    productId,
    quantity,
  }));
};

const createOrder = async (req, res) => {
  let session;

  try {
    const orderItemsInput = validateOrderBody(req.body, res);
    if (!orderItemsInput) return;

    session = await mongoose.startSession();
    let order;

    await session.withTransaction(async () => {
      const items = [];
      let totalAmount = 0;

      for (const item of orderItemsInput) {
        const product = await Product.findById(item.productId).session(session);

        if (!product) {
          throw createHttpError(`Product ${item.productId} not found`, 404);
        }

        if (product.stock < item.quantity) {
          throw createHttpError(
            `Insufficient stock for product ${product.productName}`,
            400,
          );
        }

        const stockUpdate = await Product.updateOne(
          {
            _id: product._id,
            stock: { $gte: item.quantity },
          },
          { $inc: { stock: -item.quantity } },
          { session },
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw createHttpError(
            `Insufficient stock for product ${product.productName}`,
            400,
          );
        }

        items.push({
          productId: product._id,
          productName: product.productName,
          quantity: item.quantity,
          unitPrice: product.price,
        });
        totalAmount += product.price * item.quantity;
      }

      [order] = await Order.create(
        [
          {
            userName: req.body.userName,
            items,
            totalAmount,
          },
        ],
        { session },
      );
    });

    const populatedOrder = await Order.findById(order._id).populate(
      "items.productId",
    );

    res.status(201).json({
      message: "Order placed successfully",
      order: populatedOrder,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

const getOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("items.productId")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: orders.length,
      orders,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrderById = async (req, res) => {
  try {
    if (!validateObjectId(req.params.id, res)) return;

    const order = await Order.findById(req.params.id).populate(
      "items.productId",
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({ order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    if (!validateObjectId(req.params.id, res)) return;

    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body) ||
      !["Shipped", "Delivered"].includes(req.body.status)
    ) {
      return res.status(400).json({
        message: "Status must be Shipped or Delivered",
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true },
    ).populate("items.productId");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
};
