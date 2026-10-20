import { Router } from 'express';
import { getOrders, getOrderById, createOrder, updateOrder, updateOrderStatus } from './order.controller';
import { protect } from '../../middleware/auth.middleware';

const router = Router();

router.route('/')
  .get(protect, getOrders)
  .post(protect, createOrder);

router.route('/:id')
  .get(protect, getOrderById)
  .put(protect, updateOrder);

router.route('/:id/status')
  .patch(protect, updateOrderStatus);

export default router;
