import { Router } from 'express';
import { login, logout, getMe, updatePassword, updateProfile } from './auth.controller';
import { protect } from '../../middleware/auth.middleware';

const router = Router();

router.post('/login', login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/password', protect, updatePassword);
router.put('/profile', protect, updateProfile);

export default router;
