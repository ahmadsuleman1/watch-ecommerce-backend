import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { addressSchema, addressUpdateSchema } from "../utils/validators/address.validator.js";
import { getAddresses, createAddress, updateAddress, deleteAddress } from "../controllers/address.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", getAddresses);
router.post("/", validate(addressSchema), createAddress);
router.put("/:id", validate(addressUpdateSchema), updateAddress);
router.delete("/:id", deleteAddress);

export default router;
