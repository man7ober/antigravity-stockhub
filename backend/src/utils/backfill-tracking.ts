import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();
import { Shipment } from '../modules/shipments/shipment.model';
import { generateTrackingNumber } from '../modules/shipments/shipment.utils';

async function backfill() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/stockhub');

  // Find all shipments where trackingNumber is missing, null, or empty string
  const missingShipments = await Shipment.find({
    $or: [
      { trackingNumber: { $exists: false } },
      { trackingNumber: null },
      { trackingNumber: '' }
    ]
  }).sort({ createdAt: 1 });

  console.log(`Found ${missingShipments.length} shipment(s) with missing tracking numbers.`);

  for (const shipment of missingShipments) {
    const trackingNumber = await generateTrackingNumber();
    shipment.trackingNumber = trackingNumber;
    await shipment.save();
    console.log(`Updated shipment ${shipment.shipmentNumber} with trackingNumber: ${trackingNumber}`);
  }

  // Verify all shipments now have tracking numbers
  const remaining = await Shipment.countDocuments({
    $or: [
      { trackingNumber: { $exists: false } },
      { trackingNumber: null },
      { trackingNumber: '' }
    ]
  });
  console.log(`Remaining shipments with missing tracking numbers: ${remaining}`);

  await mongoose.disconnect();
}

backfill();
