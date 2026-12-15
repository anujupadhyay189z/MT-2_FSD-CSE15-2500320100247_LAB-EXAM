const express = require("express");
const {
  addToCart,
  getUserCart,
  updateCartItem,
  removeCartItem,
} = require("../controllers/cartController");

const router = express.Router();

router.route("/").post(addToCart);
router.route("/:userName").get(getUserCart);
router.route("/:id").put(updateCartItem).delete(removeCartItem);

module.exports = router;
