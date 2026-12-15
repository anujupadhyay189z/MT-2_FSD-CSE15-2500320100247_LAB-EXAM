const express = require("express");
const {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
} = require("../controllers/orderController");

const router = express.Router();

router.route("/").post(createOrder).get(getOrders);
router.route("/:id").get(getOrderById);
router.route("/:id/status").put(updateOrderStatus);

module.exports = router;
