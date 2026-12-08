import express from 'express';
import { getMyOrders, getMyPayments, createOrder } from '../controllers/orderController.js';
import { createVnpayOrder, handleVnpayReturn } from '../controllers/vnpayController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', authenticate, getMyOrders);
router.get('/payments', authenticate, getMyPayments);
router.post('/', authenticate, createOrder);

// Thanh toán VNPay
router.post('/vnpay/create', authenticate, createVnpayOrder);
router.get('/vnpay/return', handleVnpayReturn);

export default router;
