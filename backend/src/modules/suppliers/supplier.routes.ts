import { Router } from 'express';
import { getSuppliers, getSupplierById, createSupplier, updateSupplier, deleteSupplier, getSupplierProducts } from './supplier.controller';
import { protect } from '../../middleware/auth.middleware';

const router = Router();

router.route('/')
  .get(protect, getSuppliers)
  .post(protect, createSupplier);

router.route('/:id')
  .get(protect, getSupplierById)
  .put(protect, updateSupplier)
  .delete(protect, deleteSupplier);

router.route('/:id/products')
  .get(protect, getSupplierProducts);

export default router;
