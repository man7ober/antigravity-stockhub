import express from 'express';
import { getDashboardData } from './dashboard.controller';
import { protect } from '../../middleware/auth.middleware';

const router = express.Router();

router.use(protect); // Secure the route

router.get('/', getDashboardData);

export default router;
