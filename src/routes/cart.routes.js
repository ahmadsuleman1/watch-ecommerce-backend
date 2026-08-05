import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { addCartItemSchema, updateCartItemSchema } from "../utils/validators/cart.validator.js";
import { getCart, addCartItem, updateCartItem, removeCartItem } from "../controllers/cart.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", getCart);
router.post("/items", validate(addCartItemSchema), addCartItem);
router.put("/items/:itemId", validate(updateCartItemSchema), updateCartItem);
router.delete("/items/:itemId", removeCartItem);

export default router;
