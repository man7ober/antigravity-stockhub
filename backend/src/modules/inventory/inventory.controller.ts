import { Request, Response } from 'express';
import { z } from 'zod';
import { InventoryItem } from './inventory.model';
import { StockMovement } from './stock-movement.model';
import { AuthRequest } from '../../middleware/auth.middleware';

const inventorySchema = z.object({
  name: z.string().min(1),
  SKU: z.string().min(1),
  category: z.string().min(1),
  description: z.string().optional(),
  quantity: z.number().min(0),
  reorderThreshold: z.number().min(0),
  unitCost: z.number().min(0),
  supplierId: z.string().optional().nullable(),
});

export const getItems = async (req: Request, res: Response): Promise<void> => {
  try {
    const { search, category, page = '1', limit = '10' } = req.query;
    const query: any = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { SKU: { $regex: search, $options: 'i' } }
      ];
    }
    if (category) {
      query.category = category;
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);

    const items = await InventoryItem.find(query)
      .populate('supplierId', 'name')
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    const total = await InventoryItem.countDocuments(query);

    res.json({
      items,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching inventory items' });
  }
};

export const getItemById = async (req: Request, res: Response): Promise<void> => {
  try {
    const item = await InventoryItem.findById(req.params.id).populate('supplierId', 'name') as any;
    if (!item) {
      res.status(404).json({ message: 'Item not found' });
      return;
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createItem = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = inventorySchema.parse(req.body);

    const existingSKU = await InventoryItem.findOne({ SKU: data.SKU });
    if (existingSKU) {
      res.status(400).json({ message: 'SKU already exists' });
      return;
    }

    const itemData: any = {
      name: data.name,
      SKU: data.SKU,
      category: data.category,
      description: data.description,
      quantity: data.quantity,
      reorderThreshold: data.reorderThreshold,
      unitCost: data.unitCost,
    };

    if (data.supplierId && data.supplierId.trim() !== '') {
      itemData.supplierId = data.supplierId;
    }

    const item = await InventoryItem.create(itemData);

    if (item.quantity > 0 && req.user) {
      await StockMovement.create({ ...({} as any),
        inventoryItemId: item._id as any,
        itemName: item.name,
        itemSKU: item.SKU,
        type: 'IN',
        quantity: item.quantity,
        previousQuantity: 0,
        newQuantity: item.quantity,
        referenceType: 'Manual',
        note: 'Initial stock',
        createdBy: req.user._id as any
      });
    }

    res.status(201).json(item);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateItem = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = inventorySchema.parse(req.body);
    const item = await InventoryItem.findById(req.params.id) as any;

    if (!item) {
      res.status(404).json({ message: 'Item not found' });
      return;
    }

    if (data.SKU !== item.SKU) {
      const existingSKU = await InventoryItem.findOne({ SKU: data.SKU });
      if (existingSKU) {
        res.status(400).json({ message: 'SKU already exists' });
        return;
      }
    }

    const previousQuantity = item.quantity;
    
    // Update fields
    item.name = data.name;
    item.SKU = data.SKU;
    item.category = data.category;
    if (data.description !== undefined) item.description = data.description;
    item.quantity = data.quantity;
    item.reorderThreshold = data.reorderThreshold;
    item.unitCost = data.unitCost;
    if (data.supplierId !== undefined) {
      item.supplierId = (data.supplierId && data.supplierId.trim() !== '') ? data.supplierId : undefined;
    }
    await item.save();

    // Record stock movement if quantity changed
    if (previousQuantity !== data.quantity && req.user) {
      const diff = data.quantity - previousQuantity;
      await StockMovement.create({ ...({} as any),
        inventoryItemId: item._id as any,
        itemName: item.name,
        itemSKU: item.SKU,
        type: diff > 0 ? 'IN' : 'ADJUST',
        quantity: Math.abs(diff),
        previousQuantity,
        newQuantity: data.quantity,
        referenceType: 'Manual',
        note: 'Manual adjustment',
        createdBy: req.user._id as any
      });
    }

    res.json(item);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: (error as any).errors });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteItem = async (req: Request, res: Response): Promise<void> => {
  try {
    const item = await InventoryItem.findById(req.params.id) as any;
    if (!item) {
      res.status(404).json({ message: 'Item not found' });
      return;
    }

    // Clean up associated stock movements when item is deleted
    await StockMovement.deleteMany({ inventoryItemId: item._id });
    await item.deleteOne();
    res.json({ message: 'Item removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
