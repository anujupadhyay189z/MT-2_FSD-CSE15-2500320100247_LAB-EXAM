const Product = require("../models/Product");

const allowedFields = new Set([
  "productName",
  "description",
  "price",
  "category",
  "stock",
]);

// Validate product body
const validateProductBody = (body, res) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    res.status(400).json({ message: "Request body must be a JSON object" });
    return false;
  }

  const unsupportedFields = Object.keys(body).filter(
    (field) => !allowedFields.has(field),
  );

  if (unsupportedFields.length > 0) {
    res.status(400).json({
      message: `Unsupported field(s): ${unsupportedFields.join(", ")}`,
    });
    return false;
  }

  return true;
};

// Validate MongoDB ID
const validateProductId = (id, res) => {
  if (!/^[a-f\d]{24}$/i.test(id)) {
    res.status(400).json({ message: "Invalid product ID" });
    return false;
  }

  return true;
};

// Create Product
const createProduct = async (req, res) => {
  try {
    if (!validateProductBody(req.body, res)) return;

    const product = await Product.create(req.body);

    res.status(201).json({
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Get All Products
const getProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });

    res.status(200).json({
      count: products.length,
      products,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Product By ID
const getProductById = async (req, res) => {
  try {
    if (!validateProductId(req.params.id, res)) return;

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({ product });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update Product
const updateProduct = async (req, res) => {
  try {
    if (!validateProductId(req.params.id, res)) return;
    if (!validateProductBody(req.body, res)) return;

    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete Product
const deleteProduct = async (req, res) => {
  try {
    if (!validateProductId(req.params.id, res)) return;

    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({
      message: "Product deleted successfully",
      product,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
