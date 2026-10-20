import { Router } from 'express';
import { getShipments, getShipmentById, createShipment, updateShipmentStatus, getNextTrackingNumber } from './shipment.controller';
import { protect } from '../../middleware/auth.middleware';

const router = Router();

router.get('/next-tracking-number', protect, getNextTrackingNumber);

router.route('/')
  .get(protect, getShipments)
  .post(protect, createShipment);

router.route('/:id')
  .get(protect, getShipmentById);

router.route('/:id/status')
  .patch(protect, updateShipmentStatus);

export default router;
