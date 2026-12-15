const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

const validateCartBody = (body, res) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    res.status(400).json({ message: "Request body must be a JSON object" });
    return false;
  }

  return true;
};

const validateQuantity = (quantity, res) => {
  if (typeof quantity !== "number" || !Number.isFinite(quantity) || quantity < 1) {
    res.status(400).json({ message: "Quantity must be 1 or greater" });
    return false;
  }

  return true;
};

const validateId = (id, res) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(500).json({ message: "Invalid ID" });
    return false;
  }

  return true;
};

const addToCart = async (req, res) => {
  try {
    if (!validateCartBody(req.body, res)) return;
    if (!validateQuantity(req.body.quantity, res)) return;
    if (!validateId(req.body.productId, res)) return;

    if (typeof req.body.userName !== "string" || !req.body.userName.trim()) {
      return res.status(400).json({ message: "User name is required" });
    }

    const product = await Product.findById(req.body.productId);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.stock < 1 || req.body.quantity > product.stock) {
      return res.status(400).json({ message: "Insufficient product stock" });
    }

    const cartItem = await Cart.create({
      userName: req.body.userName,
      productId: product._id,
      quantity: req.body.quantity,
    });

    res.status(201).json({
      message: "Product added to cart successfully",
      cartItem,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUserCart = async (req, res) => {
  try {
    const cartItems = await Cart.find({ userName: req.params.userName })
      .populate("productId")
      .sort({ addedAt: -1 });

    res.status(200).json({
      count: cartItems.length,
      cartItems,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateCartItem = async (req, res) => {
  try {
    if (!validateId(req.params.id, res)) return;
    if (!validateCartBody(req.body, res)) return;
    if (!validateQuantity(req.body.quantity, res)) return;

    const cartItem = await Cart.findById(req.params.id);

    if (!cartItem) {
      return res.status(404).json({ message: "Cart item not found" });
    }

    const product = await Product.findById(cartItem.productId);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.stock < 1 || req.body.quantity > product.stock) {
      return res.status(400).json({ message: "Insufficient product stock" });
    }

    cartItem.quantity = req.body.quantity;
    await cartItem.save();

    res.status(200).json({
      message: "Cart quantity updated successfully",
      cartItem,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const removeCartItem = async (req, res) => {
  try {
    if (!validateId(req.params.id, res)) return;

    const cartItem = await Cart.findByIdAndDelete(req.params.id);

    if (!cartItem) {
      return res.status(404).json({ message: "Cart item not found" });
    }

    res.status(200).json({
      message: "Cart item removed successfully",
      cartItem,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addToCart,
  getUserCart,
  updateCartItem,
  removeCartItem,
};
