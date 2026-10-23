import { Request, Response } from 'express';
import { z } from 'zod';
import { Shipment } from './shipment.model';
import { Order } from '../orders/order.model';
import { AuthRequest } from '../../middleware/auth.middleware';
// We also need to trigger updateOrderStatus from here, or do it manually.
// For simplicity, we'll update the order status directly and run the logic, but the logic for order deduction is inside order controller.
// To avoid duplicating logic, we can just update the order status, but we must make sure we deduct stock. 
// Actually, it's better to update the order status string here, but wait... if we change order status here we MUST trigger the stock deduction.
// Since order.controller.ts has the logic, let's extract or duplicate the small part, or simply call an internal service. For V1, I'll copy the deduction logic here for simplicity if order becomes Shipped.

import { InventoryItem } from '../inventory/inventory.model';
import { StockMovement } from '../inventory/stock-movement.model';
import { generateTrackingNumber } from './shipment.utils';
import { sendOrderStatusUpdateToCustomer } from '../email/email.service';

const createShipmentSchema = z.object({
  orderId: z.string(),
  carrier: z.string().min(1),
  trackingNumber: z.string().optional(),
});

const updateShipmentStatusSchema = z.object({
  status: z.enum(['Preparing', 'In Transit', 'Delivered', 'Delayed', 'Cancelled']),
});

const generateShipmentNumber = () => `SHP-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`;

export const getShipments = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, search, orderId, page = '1', limit = '10' } = req.query;
    const query: any = {};
    if (status) query.status = status === 'Delayed' ? 'In Transit' : status;
    if (orderId) query.orderId = orderId;
    if (search) {
      query.$or = [
        { shipmentNumber: { $regex: search, $options: 'i' } },
        { trackingNumber: { $regex: search, $options: 'i' } },
        { carrier: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);

    const shipments = await Shipment.find(query)
      .populate({
        path: 'orderId',
        select: 'orderNumber customerName phoneNumber phone status totalAmount items',
        populate: {
          path: 'items.inventoryItemId',
          select: 'name SKU category unitCost'
        }
      })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    const total = await Shipment.countDocuments(query);

    const normalizedShipments = shipments.map((s: any) => {
      const doc = s.toObject ? s.toObject() : { ...s };
      if (doc.status === 'Delayed') {
        doc.status = 'In Transit';
      }
      return doc;
    });

    res.json({
      shipments: normalizedShipments,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getShipmentById = async (req: Request, res: Response): Promise<void> => {
  try {
    const shipment = await Shipment.findById(req.params.id)
      .populate({
        path: 'orderId',
        select: 'orderNumber customerName phoneNumber phone status totalAmount items',
        populate: {
          path: 'items.inventoryItemId',
          select: 'name SKU category unitCost'
        }
      });
    if (!shipment) {
      res.status(404).json({ message: 'Shipment not found' });
      return;
    }
    const doc = shipment.toObject ? shipment.toObject() : { ...shipment };
    if (doc.status === 'Delayed') {
      doc.status = 'In Transit';
    }
    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getShipmentByOrderId = async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderId } = req.params;
    let shipment: any = await Shipment.findOne({ orderId: orderId as any })
      .populate({
        path: 'orderId',
        select: 'orderNumber customerName phoneNumber phone status totalAmount items',
        populate: {
          path: 'items.inventoryItemId',
          select: 'name SKU category unitCost'
        }
      });

    // Auto-create shipment if order is Shipped or Delayed but doesn't have shipment record
    if (!shipment) {
      const order = await Order.findById(orderId);
      if (order && (order.status === 'Shipped' || order.status === 'Delayed')) {
        const trackingNumber = await generateTrackingNumber();
        const createdShipment = await Shipment.create({
          ...({} as any),
          shipmentNumber: generateShipmentNumber(),
          orderId: order._id as any,
          carrier: 'Default Carrier',
          trackingNumber,
          status: 'In Transit',
          dispatchDate: new Date()
        });
        shipment = await Shipment.findById(createdShipment._id).populate({
          path: 'orderId',
          select: 'orderNumber customerName phoneNumber phone status totalAmount items',
          populate: {
            path: 'items.inventoryItemId',
            select: 'name SKU category unitCost'
          }
        });
      }
    }

    if (!shipment) {
      res.status(404).json({ message: 'Shipment not found for this order' });
      return;
    }

    const doc = shipment.toObject ? shipment.toObject() : { ...shipment };
    if (doc.status === 'Delayed') {
      doc.status = 'In Transit';
    }

    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching shipment by order' });
  }
};

export const createShipment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = createShipmentSchema.parse(req.body);

    const order = await Order.findById(data.orderId);
    if (!order) {
      res.status(404).json({ message: 'Order not found' });
      return;
    }

    const trackingNumber = (data.trackingNumber && data.trackingNumber.trim() !== '')
      ? data.trackingNumber.trim()
      : await generateTrackingNumber();

    const shipment = await Shipment.create({ ...({} as any),
      shipmentNumber: generateShipmentNumber(),
      orderId: data.orderId as any,
      carrier: data.carrier,
      trackingNumber,
      status: 'Preparing'
    });

    res.status(201).json(shipment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const getNextTrackingNumber = async (_req: Request, res: Response): Promise<void> => {
  try {
    const trackingNumber = await generateTrackingNumber();
    res.json({ trackingNumber });
  } catch (error) {
    res.status(500).json({ message: 'Server error generating tracking number' });
  }
};

export const updateShipmentStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    let { status } = updateShipmentStatusSchema.parse(req.body);
    // Wherever there is "delayed" change the status to "in-transit" in shipment
    if (status === 'Delayed') {
      status = 'In Transit';
    }

    const shipment = await Shipment.findById(req.params.id);

    if (!shipment) {
      res.status(404).json({ message: 'Shipment not found' });
      return;
    }

    const oldStatus = shipment.status;
    shipment.status = status;

    if (status === 'In Transit' && !shipment.dispatchDate) {
      shipment.dispatchDate = new Date();
    }
    if (status === 'Delivered' && !shipment.deliveredAt) {
      shipment.deliveredAt = new Date();
    }

    await shipment.save();

    // Sync with Order Status
    if (status === 'In Transit') {
      const order = await Order.findById(shipment.orderId);
      if (order && order.status === 'Processing') {
        // Sync order to Shipped and deduct stock
        for (const item of order.items) {
          const inv = await InventoryItem.findById(item.inventoryItemId);
          if (!inv) continue;

          inv.reservedQuantity -= item.quantity;
          inv.quantity -= item.quantity;
          await StockMovement.create({ ...({} as any),
            inventoryItemId: inv._id as any,
            itemName: inv.name,
            itemSKU: inv.SKU,
            type: 'OUT',
            quantity: item.quantity,
            previousQuantity: inv.quantity + item.quantity,
            newQuantity: inv.quantity,
            referenceType: 'Shipment',
            referenceId: shipment._id as any,
            createdBy: req.user!._id as any
          });
          await inv.save();
        }
        order.status = 'Shipped';
        await order.save();

        // Notify customer that order has shipped
        try {
          const popOrder = await Order.findById(order._id).populate('items.inventoryItemId', 'name SKU');
          const itemsDetails = (popOrder?.items || []).map((i: any) => ({
            name: (i.inventoryItemId as any)?.name || 'Item',
            SKU: (i.inventoryItemId as any)?.SKU,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
          }));

          await sendOrderStatusUpdateToCustomer(order, 'Shipped', {
            carrier: shipment.carrier,
            trackingNumber: shipment.trackingNumber,
            dispatchDate: shipment.dispatchDate || new Date(),
            itemsDetails,
          });
        } catch (err) {
          console.error('[Email Service] Error sending customer shipped email via shipment update:', err);
        }
      }
    } else if (status === 'Delivered') {
      const order = await Order.findById(shipment.orderId);
      if (order && order.status !== 'Delivered') {
        order.status = 'Delivered';
        await order.save();

        // Notify customer that order has been delivered
        try {
          const popOrder = await Order.findById(order._id).populate('items.inventoryItemId', 'name SKU');
          const itemsDetails = (popOrder?.items || []).map((i: any) => ({
            name: (i.inventoryItemId as any)?.name || 'Item',
            SKU: (i.inventoryItemId as any)?.SKU,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
          }));

          await sendOrderStatusUpdateToCustomer(order, 'Delivered', {
            carrier: shipment.carrier,
            trackingNumber: shipment.trackingNumber,
            deliveredAt: shipment.deliveredAt || new Date(),
            itemsDetails,
          });
        } catch (err) {
          console.error('[Email Service] Error sending customer delivered email via shipment update:', err);
        }
      }
    } else if (status === 'Cancelled') {
      const order = await Order.findById(shipment.orderId);
      if (order && order.status !== 'Cancelled') {
        if (order.status === 'Shipped') {
          for (const item of order.items) {
            const inv = await InventoryItem.findById(item.inventoryItemId);
            if (!inv) continue;

            inv.quantity += item.quantity;
            await StockMovement.create({ ...({} as any),
              inventoryItemId: inv._id as any,
              itemName: inv.name,
              itemSKU: inv.SKU,
              type: 'IN',
              quantity: item.quantity,
              previousQuantity: inv.quantity - item.quantity,
              newQuantity: inv.quantity,
              referenceType: 'Shipment',
              referenceId: shipment._id as any,
              note: `Restocked from cancelled shipment ${shipment.shipmentNumber}`,
              createdBy: req.user!._id as any
            });
            await inv.save();
          }
        } else if (order.status === 'Processing') {
          for (const item of order.items) {
            const inv = await InventoryItem.findById(item.inventoryItemId);
            if (!inv) continue;

            inv.reservedQuantity -= item.quantity;
            await StockMovement.create({ ...({} as any),
              inventoryItemId: inv._id as any,
              type: 'UNRESERVE',
              quantity: item.quantity,
              previousQuantity: inv.quantity,
              newQuantity: inv.quantity,
              referenceType: 'Shipment',
              referenceId: shipment._id as any,
              note: `Unreserved from cancelled shipment ${shipment.shipmentNumber}`,
              createdBy: req.user!._id as any
            });
            await inv.save();
          }
        }
        order.status = 'Cancelled';
        await order.save();

        const popOrder = await Order.findById(order._id).populate('items.inventoryItemId', 'name SKU');
        const itemsDetails = (popOrder?.items || []).map((i: any) => ({
          name: (i.inventoryItemId as any)?.name || 'Item',
          SKU: (i.inventoryItemId as any)?.SKU,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        }));

        try {
          await sendOrderStatusUpdateToCustomer(order, 'Cancelled', {
            carrier: shipment.carrier,
            trackingNumber: shipment.trackingNumber,
            itemsDetails,
          });
        } catch (err) {
          console.error('[Email Service] Error sending customer cancelled email via shipment update:', err);
        }
      }
    }

    res.json(shipment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};
