import { Router } from 'express';
import { protect } from '../../middleware/auth.middleware';
import {
  getDeliveryPartners,
  getDeliveryPartnerById,
  createDeliveryPartner,
  updateDeliveryPartner,
  deleteDeliveryPartner
} from './delivery-partner.controller';

const router = Router();

router.use(protect);

router.get('/', getDeliveryPartners);
router.get('/:id', getDeliveryPartnerById);
router.post('/', createDeliveryPartner);
router.put('/:id', updateDeliveryPartner);
router.delete('/:id', deleteDeliveryPartner);

export default router;
