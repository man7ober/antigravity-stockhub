import { Router } from 'express';
import { getReportSummary } from './report.controller';
import { protect } from '../../middleware/auth.middleware';

const router = Router();

router.route('/summary')
  .get(protect, getReportSummary);

export default router;
