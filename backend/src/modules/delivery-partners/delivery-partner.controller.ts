import { Request, Response } from 'express';
import { z } from 'zod';
import { DeliveryPartner } from './delivery-partner.model';
import { Shipment } from '../shipments/shipment.model';

const defaultSeedPartners = [
  {
    name: 'FedEx Express',
    code: 'FDX',
    contactPerson: 'David Miller',
    email: 'support@fedex.com',
    phone: '+1 800-463-3339',
    vehicleType: 'Van',
    status: 'Active',
    rating: 4.9,
    estimatedSpeed: '1-2 Days',
    coverageArea: 'National & Global',
    trackingUrlFormat: 'https://www.fedex.com/fedextrack/?trknbr={tracking}',
    notes: 'Primary express courier for priority regional and national fulfillment.'
  },
  {
    name: 'DHL Express',
    code: 'DHL',
    contactPerson: 'Elena Rostova',
    email: 'dispatch@dhl.com',
    phone: '+1 800-225-5345',
    vehicleType: 'Flight',
    status: 'Active',
    rating: 4.8,
    estimatedSpeed: '1-3 Days',
    coverageArea: 'International & Air',
    trackingUrlFormat: 'https://www.dhl.com/en/express/tracking.html?AWB={tracking}',
    notes: 'Handles high-value international cross-border dispatches and air cargo.'
  },
  {
    name: 'UPS Logistics',
    code: 'UPS',
    contactPerson: 'Marcus Vance',
    email: 'logistics@ups.com',
    phone: '+1 800-742-5877',
    vehicleType: 'Truck',
    status: 'Active',
    rating: 4.7,
    estimatedSpeed: '2-4 Days',
    coverageArea: 'Interstate Ground',
    trackingUrlFormat: 'https://www.ups.com/track?tracknum={tracking}',
    notes: 'Dedicated heavy pallet freight and high-volume ground carrier.'
  },
  {
    name: 'Shadowfax Hyperlocal',
    code: 'SFX',
    contactPerson: 'Aarav Sharma',
    email: 'partners@shadowfax.in',
    phone: '+91 80-6817-2500',
    vehicleType: 'Bike',
    status: 'Active',
    rating: 4.9,
    estimatedSpeed: 'Same Day (<4 hrs)',
    coverageArea: 'Metro Hyperlocal',
    trackingUrlFormat: 'https://tracker.shadowfax.in/track?orderId={tracking}',
    notes: 'Rapid on-demand motorbike fleet for instant local city deliveries.'
  },
  {
    name: 'Blue Dart Express',
    code: 'BLUEDART',
    contactPerson: 'Priya Nair',
    email: 'customersupport@bluedart.com',
    phone: '+91 1860-233-1234',
    vehicleType: 'Hybrid',
    status: 'Active',
    rating: 4.6,
    estimatedSpeed: '1-2 Days',
    coverageArea: 'Domestic Express',
    notes: 'Secured express courier with specialized temperature-controlled shipments.'
  }
];

const partnerSchema = z.object({
  name: z.string().min(2, 'Partner name is required'),
  code: z.string().min(2, 'Partner code is required'),
  contactPerson: z.string().optional(),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  phone: z.string().optional(),
  vehicleType: z.enum(['Bike', 'Van', 'Truck', 'Flight', 'Hybrid']).default('Van'),
  status: z.enum(['Active', 'Inactive']).default('Active'),
  rating: z.number().min(1).max(5).optional(),
  estimatedSpeed: z.string().optional(),
  coverageArea: z.string().optional(),
  notes: z.string().optional()
});

// Auto-seed default partners if empty and normalize status
export const ensureDefaultDeliveryPartners = async () => {
  try {
    const count = await DeliveryPartner.countDocuments({ archivedAt: null });
    if (count === 0) {
      await DeliveryPartner.insertMany(defaultSeedPartners);
      console.log('Seeded default Delivery Partners successfully.');
    } else {
      // Migrate any legacy 'On-Duty' status to 'Active'
      await DeliveryPartner.updateMany(
        { status: 'On-Duty' as any },
        { $set: { status: 'Active' } }
      );
    }
  } catch (err) {
    console.error('Error auto-seeding delivery partners:', err);
  }
};

export const getDeliveryPartners = async (req: Request, res: Response): Promise<void> => {
  try {
    await ensureDefaultDeliveryPartners();

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = (req.query.search as string || '').trim();
    const status = req.query.status as string;
    const vehicleType = req.query.vehicleType as string;

    const filter: any = { archivedAt: null };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } },
        { coverageArea: { $regex: search, $options: 'i' } }
      ];
    }

    if (status && status !== 'All') {
      filter.status = status;
    }

    if (vehicleType && vehicleType !== 'All') {
      filter.vehicleType = vehicleType;
    }

    const total = await DeliveryPartner.countDocuments(filter);
    const partners = await DeliveryPartner.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    // Calculate active shipments handled per partner
    const enrichedPartners = await Promise.all(
      partners.map(async (partner) => {
        try {
          const activeShipmentCount = await Shipment.countDocuments({
            carrier: { $regex: partner.name.split(' ')[0] || partner.name, $options: 'i' },
            status: { $in: ['Preparing', 'In Transit'] }
          });
          return {
            ...partner,
            activeDeliveries: activeShipmentCount
          };
        } catch {
          return { ...partner, activeDeliveries: 0 };
        }
      })
    );

    // Global partner stats
    const totalCount = await DeliveryPartner.countDocuments({ archivedAt: null });
    const activeCount = await DeliveryPartner.countDocuments({ archivedAt: null, status: 'Active' });
    const inactiveCount = await DeliveryPartner.countDocuments({ archivedAt: null, status: 'Inactive' });

    res.json({
      partners: enrichedPartners,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      total,
      stats: {
        total: totalCount,
        active: activeCount,
        inactive: inactiveCount,
        avgRating: 4.8
      }
    });
  } catch (error) {
    console.error('Error fetching delivery partners:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getDeliveryPartnerById = async (req: Request, res: Response): Promise<void> => {
  try {
    const partner = await DeliveryPartner.findOne({ _id: req.params.id, archivedAt: null });
    if (!partner) {
      res.status(404).json({ message: 'Delivery Partner not found' });
      return;
    }

    const activeShipments = await Shipment.find({
      carrier: { $regex: partner.name.split(' ')[0] || partner.name, $options: 'i' }
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('orderId', 'orderNumber customerName');

    res.json({
      partner,
      recentShipments: activeShipments
    });
  } catch (error) {
    console.error('Error fetching delivery partner by id:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const createDeliveryPartner = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = partnerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Validation error' });
      return;
    }

    const existing = await DeliveryPartner.findOne({
      code: parsed.data.code.toUpperCase(),
      archivedAt: null
    });

    if (existing) {
      res.status(400).json({ message: `Delivery partner with code '${parsed.data.code.toUpperCase()}' already exists` });
      return;
    }

    const partner = await DeliveryPartner.create({
      ...parsed.data,
      code: parsed.data.code.toUpperCase()
    });

    res.status(201).json(partner);
  } catch (error) {
    console.error('Error creating delivery partner:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const updateDeliveryPartner = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = partnerSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Validation error' });
      return;
    }

    const updateData: any = { ...parsed.data };
    if (updateData.code) {
      updateData.code = updateData.code.toUpperCase();
    }

    const partner = await DeliveryPartner.findOneAndUpdate(
      { _id: req.params.id, archivedAt: null },
      { $set: updateData },
      { new: true }
    );

    if (!partner) {
      res.status(404).json({ message: 'Delivery Partner not found' });
      return;
    }

    res.json(partner);
  } catch (error) {
    console.error('Error updating delivery partner:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const deleteDeliveryPartner = async (req: Request, res: Response): Promise<void> => {
  try {
    const partner = await DeliveryPartner.findOneAndUpdate(
      { _id: req.params.id, archivedAt: null },
      { $set: { archivedAt: new Date() } },
      { new: true }
    );

    if (!partner) {
      res.status(404).json({ message: 'Delivery Partner not found' });
      return;
    }

    res.json({ message: 'Delivery Partner archived successfully' });
  } catch (error) {
    console.error('Error deleting delivery partner:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
