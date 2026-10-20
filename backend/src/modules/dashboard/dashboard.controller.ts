import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import { InventoryItem } from '../inventory/inventory.model';
import { StockMovement } from '../inventory/stock-movement.model';
import { Order } from '../orders/order.model';
import { Shipment } from '../shipments/shipment.model';
import { Supplier } from '../suppliers/supplier.model';

export const getDashboardData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // 1. KPI Data
    const totalStockResult = await InventoryItem.aggregate([
      { $group: { _id: null, totalQuantity: { $sum: '$quantity' } } }
    ]);
    const totalStock = totalStockResult.length > 0 ? totalStockResult[0].totalQuantity : 0;

    const processingOrders = await Order.countDocuments({ status: 'Processing' });

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const activeShipments = await Shipment.countDocuments({ 
      status: { $nin: ['Delivered', 'Cancelled'] } 
    });

    const activeSuppliers = await Supplier.countDocuments({
      archivedAt: null
    });

    const kpiData = {
      totalStock,
      pendingOrders: processingOrders,
      processingOrders,
      activeShipments,
      activeSuppliers
    };

    // 2. Recent Activity (last 5 valid stock movements)
    const recentActivityRaw = await StockMovement.find()
      .populate('inventoryItemId', 'name SKU')
      .sort({ createdAt: -1 })
      .limit(15);

    const recentActivity = recentActivityRaw
      .filter((act: any) => act.inventoryItemId?.name || act.itemName)
      .slice(0, 5);

    // 3. Recent Orders (last 5 orders)
    const recentOrders = await Order.find()
      .populate('items.inventoryItemId', 'name SKU category unitCost')
      .sort({ createdAt: -1 })
      .limit(5);

    // 4. Low Stock Items (quantity <= reorderThreshold, limit 5)
    const lowStockItems = await InventoryItem.find({
      $expr: { $lte: ['$quantity', '$reorderThreshold'] }
    })
      .select('name SKU quantity reorderThreshold')
      .sort({ quantity: 1 })
      .limit(5);

    res.json({
      user: {
        name: req.user?.name || 'User',
        firstName: req.user?.name?.split(' ')[0] || 'User',
      },
      kpiData,
      recentActivity,
      recentOrders,
      lowStockItems
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error generating dashboard data' });
  }
};
