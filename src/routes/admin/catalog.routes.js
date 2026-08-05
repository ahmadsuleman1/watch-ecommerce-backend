import { Router } from "express";
import { requireAdminAuth } from "../../middlewares/adminAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  createBrand, getAllBrands, getBrandById, updateBrand, deleteBrand,
} from "../../controllers/admin/brand.controller.js";
import {
  createCollection, getAllCollections, getCollectionById, updateCollection, deleteCollection,
} from "../../controllers/admin/collection.controller.js";
import {
  createProduct, getAllProducts, getProductById, updateProduct, deleteProduct,
} from "../../controllers/admin/product.controller.js";
import {
  createVariant, getAllVariants, getVariantById, updateVariant, deleteVariant,
} from "../../controllers/admin/variant.controller.js";
import {
  upsertSpecification, getSpecificationByVariant,
} from "../../controllers/admin/specification.controller.js";
import {
  receiveInventoryUnits, getUnitBySerialNumber, getUnitsByVariant,
} from "../../controllers/admin/inventory.controller.js";
import { getLowStockVariants } from "../../controllers/admin/lowStock.controller.js";

import {
  brandSchema, collectionSchema, productSchema, variantSchema, variantUpdateSchema, specificationSchema,
} from "../../utils/validators/catalog.validator.js";

const router = Router();
router.use(requireAdminAuth);

// Brands
router.post("/brands", validate(brandSchema), createBrand);
router.get("/brands", getAllBrands);
router.get("/brands/:id", getBrandById);
router.put("/brands/:id", validate(brandSchema.partial()), updateBrand);
router.delete("/brands/:id", deleteBrand);

// Collections
router.post("/collections", validate(collectionSchema), createCollection);
router.get("/collections", getAllCollections);
router.get("/collections/:id", getCollectionById);
router.put("/collections/:id", validate(collectionSchema.partial()), updateCollection);
router.delete("/collections/:id", deleteCollection);

// Products
router.post("/products", validate(productSchema), createProduct);
router.get("/products", getAllProducts);
router.get("/products/:id", getProductById);
router.put("/products/:id", validate(productSchema.partial()), updateProduct);
router.delete("/products/:id", deleteProduct);

// Variants
router.post("/variants", validate(variantSchema), createVariant);
router.get("/variants", getAllVariants);
router.get("/variants/:id", getVariantById);
router.put("/variants/:id", validate(variantUpdateSchema), updateVariant);
router.delete("/variants/:id", deleteVariant);

// Specs
router.post("/specifications", validate(specificationSchema), upsertSpecification);
router.get("/specifications/:variantId", getSpecificationByVariant);

// Inventory units
router.post("/inventory-units", receiveInventoryUnits);
router.get("/inventory-units/serial/:serialNumber", getUnitBySerialNumber);
router.get("/inventory-units/variant/:variantId", getUnitsByVariant);

// Low stock
router.get("/low-stock", getLowStockVariants);

export default router;
