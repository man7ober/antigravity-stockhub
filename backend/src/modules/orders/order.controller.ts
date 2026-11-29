import { Request, Response } from 'express';
import { z } from 'zod';
import { Order, IOrder, IOrderItem } from './order.model';
import { InventoryItem } from '../inventory/inventory.model';
import { StockMovement } from '../inventory/stock-movement.model';
import { Shipment } from '../shipments/shipment.model';
import { generateTrackingNumber } from '../shipments/shipment.utils';
import { AuthRequest } from '../../middleware/auth.middleware';
import {
  sendOrderStatusUpdateToCustomer
} from '../email/email.service';

const orderItemSchema = z.object({
  inventoryItemId: z.string(),
  quantity: z.number().min(1),
  unitPrice: z.number().min(0),
});

const isValidPhoneFormat = (val?: string) => {
  if (!val || !val.trim()) return true;
  const trimmed = val.trim();
  if (!/^[+]?[\d\s\-().]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};

const createOrderSchema = z.object({
  customerName: z.string().min(1, 'Customer name is required'),
  customerEmail: z.string().trim().email('Invalid email address format').optional().or(z.literal('')),
  phoneNumber: z.string().optional().refine(isValidPhoneFormat, {
    message: 'Phone number must contain between 7 and 15 digits',
  }),
  phone: z.string().optional().refine(isValidPhoneFormat, {
    message: 'Phone number must contain between 7 and 15 digits',
  }),
  customerAddress: z.string().optional(),
  address: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  pincode: z.string().optional(),
  pinCode: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(orderItemSchema).min(1, 'Order must contain at least one item'),
});

const updateStatusSchema = z.object({
  status: z.enum(['Created', 'Processing', 'Shipped', 'Delayed', 'Delivered', 'Cancelled']),
});

const generateOrderNumber = () => `ORD-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`;

export const getOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, search, page = '1', limit = '10' } = req.query;
    const query: any = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerEmail: { $regex: search, $options: 'i' } },
        { phoneNumber: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { customerAddress: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { state: { $regex: search, $options: 'i' } },
        { pincode: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);

    const orders = await Order.find(query)
      .populate('items.inventoryItemId', 'name SKU category unitCost')
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    const total = await Order.countDocuments(query);

    res.json({
      orders,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getOrderById = async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await Order.findById(req.params.id).populate('items.inventoryItemId', 'name SKU category unitCost');
    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = createOrderSchema.parse(req.body);

    let totalAmount = 0;
    const itemsWithDetails: Array<{ inventoryItemId: any; name: string; SKU: string; quantity: number; unitPrice: number }> = [];
    // Validate items and available stock
    for (const item of data.items) {
      const inv = await InventoryItem.findById(item.inventoryItemId);
      if (!inv) {
        res.status(400).json({ message: `Item ${item.inventoryItemId} not found` });
        return;
      }
      if (inv.quantity - inv.reservedQuantity < item.quantity) {
        res.status(400).json({ message: `Insufficient stock for ${inv.name}` });
        return;
      }
      totalAmount += item.quantity * item.unitPrice;
      itemsWithDetails.push({
        inventoryItemId: inv._id,
        name: inv.name,
        SKU: inv.SKU,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      });
    }

    const phoneVal = data.phoneNumber || data.phone || '';
    const emailVal = data.customerEmail ? data.customerEmail.trim().toLowerCase() : undefined;
    const addressVal = (data.customerAddress || data.address || '').trim();
    const pincodeVal = (data.pincode || data.pinCode || '').trim();
    const stateVal = (data.state || '').trim();
    const cityVal = (data.city || '').trim();

    const order = await Order.create({
      ...({} as any),
      orderNumber: generateOrderNumber(),
      customerName: data.customerName,
      customerEmail: emailVal,
      phoneNumber: phoneVal,
      phone: phoneVal,
      customerAddress: addressVal,
      address: addressVal,
      state: stateVal,
      city: cityVal,
      pincode: pincodeVal,
      pinCode: pincodeVal,
      items: data.items,
      totalAmount,
      notes: data.notes,
      createdBy: req.user!._id,
      status: 'Created'
    });

    // Send order confirmation email only to the customer/user (never to warehouse team)
    if (order.customerEmail) {
      try {
        await sendOrderStatusUpdateToCustomer(order, 'Created', {
          itemsDetails: itemsWithDetails,
        });
      } catch (err) {
        console.error('[Email Service] Error sending customer order confirmation email:', err);
      }
    }

    res.status(201).json(order);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }

    if (order.status !== 'Created') {
      res.status(400).json({ message: 'Can only edit orders that are in Created status' });
      return;
    }

    const data = createOrderSchema.parse(req.body);

    let totalAmount = 0;
    for (const item of data.items) {
      const inv = await InventoryItem.findById(item.inventoryItemId);
      if (!inv) {
        res.status(400).json({ message: `Item ${item.inventoryItemId} not found` });
        return;
      }
      if (inv.quantity - inv.reservedQuantity < item.quantity) {
        res.status(400).json({ message: `Insufficient stock for ${inv.name}` });
        return;
      }
      totalAmount += item.quantity * item.unitPrice;
    }

    order.customerName = data.customerName;
    if (data.customerEmail !== undefined) {
      order.customerEmail = data.customerEmail ? data.customerEmail.trim().toLowerCase() : undefined;
    }
    if (data.phoneNumber !== undefined || data.phone !== undefined) {
      const pVal = data.phoneNumber || data.phone || '';
      order.phoneNumber = pVal;
      order.phone = pVal;
    }
    if (data.customerAddress !== undefined || data.address !== undefined) {
      const addr = (data.customerAddress || data.address || '').trim();
      order.customerAddress = addr;
      order.address = addr;
    }
    if (data.state !== undefined) {
      order.state = data.state.trim();
    }
    if (data.city !== undefined) {
      order.city = data.city.trim();
    }
    if (data.pincode !== undefined || data.pinCode !== undefined) {
      const pin = (data.pincode || data.pinCode || '').trim();
      order.pincode = pin;
      order.pinCode = pin;
    }
    if (data.notes !== undefined) {
      order.notes = data.notes;
    }
    order.items = data.items as any;
    order.totalAmount = totalAmount;

    await order.save();
    res.json(order);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateOrderStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = updateStatusSchema.parse(req.body);
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }

    const oldStatus = order.status;
    if (oldStatus === status) {
      res.json(order);
      return;
    }

    // State machine logic
    for (const item of order.items) {
      const inv = await InventoryItem.findById(item.inventoryItemId);
      if (!inv) continue;

      if (status === 'Processing' && oldStatus === 'Created') {
        // Reserve stock
        if (inv.quantity - inv.reservedQuantity < item.quantity) {
          res.status(400).json({ message: `Insufficient stock to process ${inv.name}` });
          return;
        }
        inv.reservedQuantity += item.quantity;
        await StockMovement.create({
          ...({} as any),
          inventoryItemId: inv._id,
          itemName: inv.name,
          itemSKU: inv.SKU,
          type: 'RESERVE',
          quantity: item.quantity,
          previousQuantity: inv.quantity,
          newQuantity: inv.quantity,
          referenceType: 'Order',
          referenceId: order._id,
          createdBy: req.user!._id
        });
        await inv.save();
      }
      else if (status === 'Shipped') {
        if (oldStatus === 'Processing') {
          // Deduct physical stock, unreserve
          inv.reservedQuantity -= item.quantity;
          inv.quantity -= item.quantity;
        } else if (oldStatus === 'Created') {
          // Direct deduct physical stock
          if (inv.quantity - inv.reservedQuantity < item.quantity) {
            res.status(400).json({ message: `Insufficient stock for ${inv.name}` });
            return;
          }
          inv.quantity -= item.quantity;
        }
        await StockMovement.create({
          ...({} as any),
          inventoryItemId: inv._id,
          itemName: inv.name,
          itemSKU: inv.SKU,
          type: 'OUT',
          quantity: item.quantity,
          previousQuantity: inv.quantity + item.quantity,
          newQuantity: inv.quantity,
          referenceType: 'Order',
          referenceId: order._id,
          createdBy: req.user!._id
        });
        await inv.save();
      }
      else if (status === 'Cancelled' && oldStatus === 'Processing') {
        // Unreserve
        inv.reservedQuantity -= item.quantity;
        await StockMovement.create({
          ...({} as any),
          inventoryItemId: inv._id,
          itemName: inv.name,
          itemSKU: inv.SKU,
          type: 'UNRESERVE',
          quantity: item.quantity,
          previousQuantity: inv.quantity,
          newQuantity: inv.quantity,
          referenceType: 'Order',
          referenceId: order._id,
          createdBy: req.user!._id
        });
        await inv.save();
      }
      else if (status === 'Cancelled' && oldStatus === 'Shipped') {
        // Order was already shipped and deducted, so return stock to physical inventory
        inv.quantity += item.quantity;
        await StockMovement.create({
          ...({} as any),
          inventoryItemId: inv._id,
          itemName: inv.name,
          itemSKU: inv.SKU,
          type: 'IN',
          quantity: item.quantity,
          previousQuantity: inv.quantity - item.quantity,
          newQuantity: inv.quantity,
          referenceType: 'Order',
          referenceId: order._id,
          note: `Restocked after order ${order.orderNumber} was cancelled`,
          createdBy: req.user!._id
        });
        await inv.save();
      }
    }

    order.status = status;
    await order.save();

    let shipmentForStatus: any = null;

    // Auto-create shipment if order is marked as Shipped
    if (status === 'Shipped') {
      const existingShipment: any = await Shipment.findOne({ orderId: order._id } as any);
      if (!existingShipment) {
        const trackingNumber = await generateTrackingNumber();
        shipmentForStatus = await Shipment.create({
          ...({} as any),
          shipmentNumber: `SHP-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`,
          orderId: order._id as any,
          carrier: 'Default Carrier',
          trackingNumber,
          status: 'In Transit',
          dispatchDate: new Date()
        });
      } else if (existingShipment.status === 'Cancelled') {
        existingShipment.status = 'In Transit';
        if (!existingShipment.dispatchDate) existingShipment.dispatchDate = new Date();
        await existingShipment.save();
        shipmentForStatus = existingShipment;
      } else {
        shipmentForStatus = existingShipment;
      }
    } else if (status === 'Delayed') {
      const existingShipment: any = await Shipment.findOne({ orderId: order._id } as any);
      if (existingShipment && existingShipment.status !== 'Delivered' && existingShipment.status !== 'Cancelled') {
        existingShipment.status = 'In Transit';
        await existingShipment.save();
        shipmentForStatus = existingShipment;
      } else {
        shipmentForStatus = existingShipment;
      }
    } else if (status === 'Delivered') {
      // Sync delivery status to existing shipment or create if none
      const existingShipment: any = await Shipment.findOne({ orderId: order._id } as any);
      if (existingShipment) {
        if (existingShipment.status !== 'Delivered') {
          existingShipment.status = 'Delivered';
          existingShipment.deliveredAt = new Date();
          await existingShipment.save();
        }
        shipmentForStatus = existingShipment;
      } else {
        const trackingNumber = await generateTrackingNumber();
        shipmentForStatus = await Shipment.create({
          ...({} as any),
          shipmentNumber: `SHP-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`,
          orderId: order._id as any,
          carrier: 'Default Carrier',
          trackingNumber,
          status: 'Delivered',
          dispatchDate: new Date(),
          deliveredAt: new Date()
        });
      }
    } else if (status === 'Cancelled') {
      // Mark all associated shipments as Cancelled
      await Shipment.updateMany(
        { orderId: order._id as any, status: { $ne: 'Cancelled' } } as any,
        { $set: { status: 'Cancelled' } }
      );
    }

    // Send customer email on order lifecycle status updates (Processing, Shipped, Delivered, Cancelled)
    if (['Processing', 'Shipped', 'Delivered', 'Cancelled'].includes(status)) {
      try {
        const popOrder = await Order.findById(order._id).populate('items.inventoryItemId', 'name SKU');
        if (popOrder) {
          const itemsDetails = (popOrder.items || []).map((i: any) => ({
            name: i.inventoryItemId?.name || 'Item',
            SKU: i.inventoryItemId?.SKU,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
          }));

          if (!shipmentForStatus) {
            shipmentForStatus = await Shipment.findOne({ orderId: order._id } as any);
          }

          await sendOrderStatusUpdateToCustomer(popOrder, status as any, {
            carrier: shipmentForStatus?.carrier,
            trackingNumber: shipmentForStatus?.trackingNumber,
            dispatchDate: shipmentForStatus?.dispatchDate,
            deliveredAt: shipmentForStatus?.deliveredAt,
            itemsDetails,
          });
        }
      } catch (err) {
        console.error('[Email Service] Error sending customer status notification:', err);
      }
    }

    res.json(order);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
