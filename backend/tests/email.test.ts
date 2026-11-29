import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';

import { User } from '../src/modules/auth/user.model';
import { InventoryItem } from '../src/modules/inventory/inventory.model';
import { Order } from '../src/modules/orders/order.model';
import { Shipment } from '../src/modules/shipments/shipment.model';
import authRoutes from '../src/modules/auth/auth.routes';
import orderRoutes from '../src/modules/orders/order.routes';
import shipmentRoutes from '../src/modules/shipments/shipment.routes';
import { getSentEmails, clearSentEmails } from '../src/modules/email/email.service';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/shipments', shipmentRoutes);

let token = '';
let testAdmin: any;

beforeAll(async () => {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/stockhub_email_test';
  await mongoose.connect(mongoUri);

  await User.deleteMany({});
  await Order.deleteMany({});
  await Shipment.deleteMany({});
  await InventoryItem.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('adminpassword123', salt);

  testAdmin = await User.create({
    name: 'Email Test Admin',
    email: 'admin@emailtest.com',
    passwordHash,
    role: 'admin',
  });

  const loginRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'admin@emailtest.com', password: 'adminpassword123' });

  const cookies = loginRes.headers['set-cookie'] as unknown as string[];
  const cookie = cookies?.[0] || '';
  token = cookie.split(';')[0]?.split('=')[1] || '';
});

afterAll(async () => {
  await mongoose.connection.db?.dropDatabase();
  await mongoose.connection.close();
});

beforeEach(() => {
  clearSentEmails();
});

describe('StockHub Email Functionality Integration Tests', () => {
  it('1. should send an order confirmation email ONLY to the user (customer) when an order is created, and NOT to the warehouse team', async () => {
    // Create an inventory item first
    const item = await InventoryItem.create({
      name: 'Wireless Barcode Scanner',
      SKU: `SKU-SCAN-${Date.now()}`,
      category: 'Hardware',
      quantity: 50,
      reservedQuantity: 0,
      reorderThreshold: 5,
      unitCost: 120,
    });

    const createOrderPayload = {
      customerName: 'Acme Logistics Co.',
      customerEmail: 'purchasing@acme.com',
      phoneNumber: '+1 (555) 345-6789',
      customerAddress: '742 Evergreen Terrace, Sector 12',
      state: 'Karnataka',
      city: 'Bengaluru',
      pincode: '560001',
      notes: 'Please expedite delivery for urgent project.',
      items: [
        {
          inventoryItemId: item._id.toString(),
          quantity: 3,
          unitPrice: 120,
        },
      ],
    };

    const res = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send(createOrderPayload);

    expect(res.status).toBe(201);
    expect(res.body.orderNumber).toBeDefined();
    expect(res.body.customerEmail).toBe('purchasing@acme.com');
    expect(res.body.customerAddress).toBe('742 Evergreen Terrace, Sector 12');
    expect(res.body.state).toBe('Karnataka');
    expect(res.body.city).toBe('Bengaluru');
    expect(res.body.pincode).toBe('560001');

    // Give asynchronous email promise micro-tick to complete
    await new Promise((resolve) => setTimeout(resolve, 50));

    const sentEmails = getSentEmails();
    expect(sentEmails.length).toBe(1);

    // Verify confirmation was sent to the user/customer with "Order Confirmation"
    const customerMail = sentEmails.find((m) => m.to === 'purchasing@acme.com');
    expect(customerMail).toBeDefined();
    expect(customerMail!.subject).toContain(`[StockHub] Order Confirmation: ${res.body.orderNumber}`);
    expect(customerMail!.html).toContain(res.body.orderNumber);
    expect(customerMail!.html).toContain('Acme Logistics Co.');
    expect(customerMail!.html).toContain('Wireless Barcode Scanner');
    expect(customerMail!.html).toContain('Order Created');
    expect(customerMail!.html).toContain('742 Evergreen Terrace, Sector 12');
    expect(customerMail!.html).toContain('Karnataka');
    expect(customerMail!.html).toContain('Bengaluru');
    expect(customerMail!.html).toContain('560001');
    expect(customerMail!.text).toContain('742 Evergreen Terrace, Sector 12');
    expect(customerMail!.text).toContain('Karnataka');
    expect(customerMail!.text).toContain('Bengaluru');
    expect(customerMail!.text).toContain('560001');
    expect(customerMail!.text).toContain('$360.00');

    // Verify warehouse team was NOT sent an email (only the customer received an email)
    const nonCustomerMails = sentEmails.filter((m) => m.to !== 'purchasing@acme.com');
    expect(nonCustomerMails.length).toBe(0);
  });

  it('2. should send an email to the customer when the order is processed', async () => {
    const item = await InventoryItem.create({
      name: 'Label Thermal Printer',
      SKU: `SKU-PRINT-${Date.now()}`,
      category: 'Hardware',
      quantity: 20,
      reservedQuantity: 0,
      reorderThreshold: 2,
      unitCost: 250,
    });

    // Create order -> sends initial Created confirmation email
    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Stark Enterprises',
        customerEmail: 'orders@stark.com',
        phoneNumber: '+1 555-0182',
        items: [{ inventoryItemId: item._id.toString(), quantity: 2, unitPrice: 250 }],
      });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body._id;

    clearSentEmails();

    // Advance order to Processing
    const processRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Processing' });
    expect(processRes.status).toBe(200);

    await new Promise((resolve) => setTimeout(resolve, 50));

    // Email should be sent to customer when order is in processing
    const sentEmails = getSentEmails();
    expect(sentEmails.length).toBe(1);
    const processMail = sentEmails.find((m) => m.to === 'orders@stark.com');
    expect(processMail).toBeDefined();
    expect(processMail!.subject).toContain(`[StockHub] Order In Process: ${orderRes.body.orderNumber}`);
    expect(processMail!.html).toContain('actively being processed');
  });

  it('3. should send an email to the customer once the order is shipped', async () => {
    const item = await InventoryItem.create({
      name: 'Industrial Tape Dispenser',
      SKU: `SKU-TAPE-${Date.now()}`,
      category: 'Supplies',
      quantity: 40,
      reservedQuantity: 0,
      reorderThreshold: 5,
      unitCost: 15,
    });

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Wayne Enterprises',
        customerEmail: 'bruce@wayne-enterprises.com',
        items: [{ inventoryItemId: item._id.toString(), quantity: 4, unitPrice: 15 }],
      });
    const orderId = orderRes.body._id;

    // Transition to Processing first
    await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Processing' });

    clearSentEmails();

    // Now transition to Shipped
    const shipRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Shipped' });
    expect(shipRes.status).toBe(200);

    await new Promise((resolve) => setTimeout(resolve, 50));

    const sentEmails = getSentEmails();
    const customerMail = sentEmails.find((m) => m.to === 'bruce@wayne-enterprises.com' && m.subject.includes('Shipped'));
    expect(customerMail).toBeDefined();
    expect(customerMail!.subject).toContain(`[StockHub] Your Order Has Shipped: ${orderRes.body.orderNumber}`);
    expect(customerMail!.html).toContain('dispatched from our warehouse');
    expect(customerMail!.html).toContain('Default Carrier');
  });

  it('4. should NOT send an email to the customer when the order is marked delayed (not in 5 lifecycle steps)', async () => {
    const item = await InventoryItem.create({
      name: 'Cargo Straps Heavy Duty',
      SKU: `SKU-STRAP-${Date.now()}`,
      category: 'Supplies',
      quantity: 25,
      reservedQuantity: 0,
      reorderThreshold: 3,
      unitCost: 40,
    });

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Queen Consolidated',
        customerEmail: 'oliver@queen.com',
        items: [{ inventoryItemId: item._id.toString(), quantity: 2, unitPrice: 40 }],
      });
    const orderId = orderRes.body._id;

    // Move to Shipped
    await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Shipped' });

    clearSentEmails();

    // Transition to Delayed
    const delayRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Delayed' });
    expect(delayRes.status).toBe(200);

    await new Promise((resolve) => setTimeout(resolve, 50));

    // No email should be sent for Delayed status
    const sentEmails = getSentEmails();
    expect(sentEmails.length).toBe(0);
  });

  it('5. should send an email to the customer once the order is delivered', async () => {
    const item = await InventoryItem.create({
      name: 'Safety Steel-Toe Boots',
      SKU: `SKU-BOOT-${Date.now()}`,
      category: 'Safety',
      quantity: 15,
      reservedQuantity: 0,
      reorderThreshold: 2,
      unitCost: 85,
    });

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Oscorp Labs',
        customerEmail: 'supplies@oscorp.com',
        items: [{ inventoryItemId: item._id.toString(), quantity: 1, unitPrice: 85 }],
      });
    const orderId = orderRes.body._id;

    // Move to Shipped
    await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Shipped' });

    clearSentEmails();

    // Now transition to Delivered
    const deliverRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Delivered' });
    expect(deliverRes.status).toBe(200);

    await new Promise((resolve) => setTimeout(resolve, 50));

    const sentEmails = getSentEmails();
    const customerMail = sentEmails.find((m) => m.to === 'supplies@oscorp.com' && m.subject.includes('Delivered'));
    expect(customerMail).toBeDefined();
    expect(customerMail!.subject).toContain(`[StockHub] Order Delivered: ${orderRes.body.orderNumber}`);
    expect(customerMail!.html).toContain('successfully delivered');
    expect(customerMail!.html).toContain('Delivered');
  });

  it('6. should send an email to the customer once the order is cancelled', async () => {
    const item = await InventoryItem.create({
      name: 'Forklift Safety Lights',
      SKU: `SKU-LIGHT-${Date.now()}`,
      category: 'Safety',
      quantity: 12,
      reservedQuantity: 0,
      reorderThreshold: 2,
      unitCost: 95,
    });

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'LexCorp Industries',
        customerEmail: 'lex@lexcorp.com',
        items: [{ inventoryItemId: item._id.toString(), quantity: 1, unitPrice: 95 }],
      });
    const orderId = orderRes.body._id;

    clearSentEmails();

    // Cancel order
    const cancelRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Cancelled' });
    expect(cancelRes.status).toBe(200);

    await new Promise((resolve) => setTimeout(resolve, 50));

    const sentEmails = getSentEmails();
    const customerMail = sentEmails.find((m) => m.to === 'lex@lexcorp.com' && m.subject.includes('Cancellation'));
    expect(customerMail).toBeDefined();
    expect(customerMail!.subject).toContain(`[StockHub] Order Cancellation: ${orderRes.body.orderNumber}`);
    expect(customerMail!.html).toContain('has been cancelled');
    expect(customerMail!.html).toContain('Cancelled');
  });

  it('7. should notify customer when shipment status transitions to In Transit (Shipped) or Delivered, but NOT on Delayed', async () => {
    const item = await InventoryItem.create({
      name: 'Pallet Jack 5000lb',
      SKU: `SKU-JACK-${Date.now()}`,
      category: 'Hardware',
      quantity: 10,
      reservedQuantity: 0,
      reorderThreshold: 1,
      unitCost: 450,
    });

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Cyberdyne Systems',
        customerEmail: 'procurement@cyberdyne.com',
        items: [{ inventoryItemId: item._id.toString(), quantity: 1, unitPrice: 450 }],
      });
    const orderId = orderRes.body._id;

    // Move to Processing
    await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Processing' });

    // Create a shipment in Preparing
    const shipmentRes = await request(app)
      .post('/api/v1/shipments')
      .set('Cookie', `token=${token}`)
      .send({
        orderId,
        carrier: 'DHL Express',
        trackingNumber: 'DHL-EXP-77291',
      });
    expect(shipmentRes.status).toBe(201);
    const shipmentId = shipmentRes.body._id;

    clearSentEmails();

    // 1. Update shipment to 'In Transit' -> triggers Shipped notification to customer
    const transitRes = await request(app)
      .patch(`/api/v1/shipments/${shipmentId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'In Transit' });
    expect(transitRes.status).toBe(200);

    await new Promise((resolve) => setTimeout(resolve, 50));

    let sentEmails = getSentEmails();
    let shippedMail = sentEmails.find((m) => m.to === 'procurement@cyberdyne.com');
    expect(shippedMail).toBeDefined();
    expect(shippedMail!.subject).toContain(`[StockHub] Your Order Has Shipped: ${orderRes.body.orderNumber}`);
    expect(shippedMail!.html).toContain('DHL Express');
    expect(shippedMail!.html).toContain('DHL-EXP-77291');

    clearSentEmails();

    // 2. Update shipment to 'Delayed' -> does NOT send an email
    const delayShipRes = await request(app)
      .patch(`/api/v1/shipments/${shipmentId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Delayed' });
    expect(delayShipRes.status).toBe(200);

    await new Promise((resolve) => setTimeout(resolve, 50));

    sentEmails = getSentEmails();
    expect(sentEmails.length).toBe(0);

    clearSentEmails();

    // 3. Update shipment to 'Delivered' -> triggers Delivered notification to customer
    const deliveredRes = await request(app)
      .patch(`/api/v1/shipments/${shipmentId}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Delivered' });
    expect(deliveredRes.status).toBe(200);

    await new Promise((resolve) => setTimeout(resolve, 50));

    sentEmails = getSentEmails();
    let deliveredMail = sentEmails.find((m) => m.to === 'procurement@cyberdyne.com');
    expect(deliveredMail).toBeDefined();
    expect(deliveredMail!.subject).toContain(`[StockHub] Order Delivered: ${orderRes.body.orderNumber}`);
  });

  it('8. should gracefully skip customer emails if no customer email was provided without failing order operations', async () => {
    const item = await InventoryItem.create({
      name: 'Bubble Wrap 500ft',
      SKU: `SKU-BUBBLE-${Date.now()}`,
      category: 'Supplies',
      quantity: 50,
      reservedQuantity: 0,
      reorderThreshold: 5,
      unitCost: 30,
    });

    // Order created without customerEmail
    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', `token=${token}`)
      .send({
        customerName: 'Walk-in Anonymous Customer',
        phoneNumber: '+1 555-9999',
        items: [{ inventoryItemId: item._id.toString(), quantity: 1, unitPrice: 30 }],
      });
    expect(orderRes.status).toBe(201);

    await new Promise((resolve) => setTimeout(resolve, 50));

    // No emails sent to warehouse team and no errors
    const sentEmails = getSentEmails();
    expect(sentEmails.length).toBe(0);

    // Advance to Processing, Shipped, Delivered without errors
    const processRes = await request(app)
      .patch(`/api/v1/orders/${orderRes.body._id}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Processing' });
    expect(processRes.status).toBe(200);

    const shipRes = await request(app)
      .patch(`/api/v1/orders/${orderRes.body._id}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Shipped' });
    expect(shipRes.status).toBe(200);

    const delivRes = await request(app)
      .patch(`/api/v1/orders/${orderRes.body._id}/status`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'Delivered' });
    expect(delivRes.status).toBe(200);

    await new Promise((resolve) => setTimeout(resolve, 50));

    // Still no emails
    expect(getSentEmails().length).toBe(0);
  });
});
