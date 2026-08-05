import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { addWishlistItemSchema } from "../utils/validators/cart.validator.js";
import { getWishlist, addWishlistItem, removeWishlistItem } from "../controllers/wishlist.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", getWishlist);
router.post("/items", validate(addWishlistItemSchema), addWishlistItem);
router.delete("/items/:itemId", removeWishlistItem);

export default router;
