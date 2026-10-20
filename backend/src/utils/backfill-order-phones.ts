import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();
import { Order } from '../modules/orders/order.model';

const areaCodes = ['212', '312', '415', '555', '617', '702', '800', '917', '305', '206'];

function getRandomPhoneNumber(): string {
  const area = areaCodes[Math.floor(Math.random() * areaCodes.length)];
  const mid = Math.floor(100 + Math.random() * 900);
  const last = Math.floor(1000 + Math.random() * 9000);
  return `+1 (${area}) ${mid}-${last}`;
}

async function backfillOrderPhones() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/stockhub');

  // Find all orders where phoneNumber is missing, null, or empty
  const ordersToUpdate = await Order.find({
    $or: [
      { phoneNumber: { $exists: false } },
      { phoneNumber: null },
      { phoneNumber: '' }
    ]
  });

  console.log(`Found ${ordersToUpdate.length} order(s) without phone numbers.`);

  for (const order of ordersToUpdate) {
    const randomPhone = getRandomPhoneNumber();
    order.phoneNumber = randomPhone;
    order.phone = randomPhone;
    await order.save();
    console.log(`Updated Order ${order.orderNumber} (${order.customerName}) -> ${randomPhone}`);
  }

  const remaining = await Order.countDocuments({
    $or: [
      { phoneNumber: { $exists: false } },
      { phoneNumber: null },
      { phoneNumber: '' }
    ]
  });

  console.log(`Remaining orders without phone numbers: ${remaining}`);
  await mongoose.disconnect();
}

backfillOrderPhones();
