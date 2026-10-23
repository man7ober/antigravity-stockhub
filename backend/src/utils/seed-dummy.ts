import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { User } from '../modules/auth/user.model';
import { Supplier } from '../modules/suppliers/supplier.model';
import { InventoryItem } from '../modules/inventory/inventory.model';
import { Order } from '../modules/orders/order.model';
import { Shipment } from '../modules/shipments/shipment.model';
import { StockMovement } from '../modules/inventory/stock-movement.model';

dotenv.config();

export const seedDummyData = async (exitOnComplete = false) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/stockhub');
    }
    console.log('Connected to MongoDB. Clearing warehouse data (preserving users)...');

    await Supplier.deleteMany({});
    await InventoryItem.deleteMany({});
    await Order.deleteMany({});
    await Shipment.deleteMany({});
    await StockMovement.deleteMany({});

    console.log('Warehouse data cleared. Seeding new data...');

    // Preserve existing admin user or create default admin if none exists
    let admin = await User.findOne({ email: 'admin@stockhub.com' }) || await User.findOne({ role: 'admin' });
    if (!admin) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash('admin12345', salt);
      admin = await User.create({
        name: 'Mayank Nagora',
        email: 'admin@stockhub.com',
        passwordHash,
        role: 'admin',
      });
      console.log('Default admin user created (admin@stockhub.com / admin123)');
    } else {
      console.log(`Preserving existing admin user: ${admin.name} (${admin.email})`);
    }

    // 2. Suppliers (10)
    const supplierDocs = [];
    const realSuppliers = [
      "TechTronics Solutions", "Global Office Supplies", "ErgoFurniture Co.",
      "Apex Hardware", "NextGen Electronics", "BlueSky Logistics",
      "Quantum Devices", "Summit Office Needs", "Pioneer Components", "Horizon Tech"
    ];
    for (let i = 0; i < 10; i++) {
      const sName = realSuppliers[i]!;
      supplierDocs.push({
        name: sName,
        contactPerson: `Contact Person ${i + 1}`,
        email: `contact@${sName.toLowerCase().replace(/\s+/g, '')}.com`,
        phone: `+1 555-010${i}`,
        address: `${i + 1}00 Business Blvd, City`
      });
    }
    const suppliers = await Supplier.insertMany(supplierDocs);
    console.log('10 Suppliers created');

    // 3. Inventory Items (100)
    const inventoryDocs = [];
    const categories = ['Electronics', 'Furniture', 'Accessories', 'Office Supplies', 'Hardware'];
    const realProducts = [
      "MacBook Pro 16-inch", "Dell XPS 15", "ThinkPad T14", "iPad Pro 12.9",
      "Samsung Galaxy S23", "Sony WH-1000XM5", "AirPods Pro", "Logitech MX Master 3",
      "Razer DeathAdder", "LG 27 inch 4K Monitor", "Samsung Odyssey G7",
      "Apple Watch Series 9", "Kindle Paperwhite", "GoPro HERO11", "DJI Mini 3 Pro",
      "Nintendo Switch", "PlayStation 5", "Xbox Series X", "Raspberry Pi 4",
      "Nvidia RTX 4090", "Ergonomic Office Chair", "Standing Desk Pro",
      "Bookshelf", "Filing Cabinet", "Conference Table", "Leather Sofa",
      "Coffee Table", "Desk Lamp", "Whiteboard", "Corkboard", "USB-C Hub",
      "HDMI Cable 6ft", "Wireless Charger", "Laptop Stand", "Mouse Pad",
      "Mechanical Keyboard", "Webcam 1080p", "Microphone", "Speakers",
      "External Hard Drive 2TB", "Flash Drive 128GB", "Monitor Arm",
      "A4 Paper Ream", "Gel Pens 12-pack", "Sticky Notes", "Stapler",
      "Paper Clips", "Binders", "Folders", "Highlighters", "Notebooks",
      "Envelopes", "Scissors", "Tape Dispenser", "Cordless Drill",
      "Screwdriver Set", "Hammer", "Tape Measure", "Wrench Set", "Pliers",
      "Nail Assortment", "Screws Assortment", "Safety Glasses", "Work Gloves",
      "Level", "Utility Knife", "Sony A7 IV Camera", "Canon EOS R5",
      "Bose QuietComfort 45", "Asus ROG Zephyrus", "Acer Predator",
      "HP Envy x360", "Microsoft Surface Pro 9", "Google Pixel 8",
      "OnePlus 11", "Anker PowerBank 20000mAh", "Samsung T7 SSD 1TB",
      "SanDisk Extreme MicroSD", "Corsair Vengeance RAM 32GB", "Intel Core i9",
      "AMD Ryzen 9", "EVGA Power Supply 850W", "NZXT PC Case",
      "Noctua CPU Cooler", "Office Trash Can", "Desk Organizer",
      "Whiteboard Markers", "Ergonomic Footrest", "Ring Light",
      "Green Screen Backdrop", "Stream Deck", "Capture Card",
      "Gaming Headset", "Surge Protector", "Ethernet Cable 50ft",
      "WiFi 6 Router", "Mesh Network System", "Smart Home Hub",
      "LED Light Strip", "Smart Thermostat", "Security Camera"
    ];
    for (let i = 0; i < 100; i++) {
      const isLowStock = i % 10 === 0;
      const isOutOfStock = i % 15 === 0;

      let qty = Math.floor(Math.random() * 200) + 20;
      if (isLowStock) qty = Math.floor(Math.random() * 5) + 1;
      if (isOutOfStock) qty = 0;

      inventoryDocs.push({
        name: realProducts[i] || `Extra Product ${i}`,
        SKU: `PRD-${1000 + i}`,
        category: categories[i % categories.length],
        quantity: qty,
        reservedQuantity: isOutOfStock ? 0 : Math.floor(Math.random() * 10),
        reorderThreshold: 15,
        unitCost: Math.floor(Math.random() * 500) + 10,
        supplierId: suppliers[i % 10]!._id
      });
    }
    const items = await InventoryItem.insertMany(inventoryDocs);
    console.log('100 Inventory items created');

    // Stock movements for items
    const movements = items.map(item => ({
      inventoryItemId: item._id,
      type: 'IN',
      quantity: item.quantity + item.reservedQuantity,
      previousQuantity: 0,
      newQuantity: item.quantity + item.reservedQuantity,
      referenceType: 'Manual',
      note: 'Initial stock load',
      createdBy: admin._id
    }));
    await StockMovement.insertMany(movements);

    // 4. Orders (50)
    const orderDocs = [];
    const statuses = ['Created', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    const realCustomers = [
      "Acme Corp", "Stark Industries", "Wayne Enterprises", "Daily Planet",
      "Oscorp", "Cyberdyne Systems", "Umbrella Corp", "InGen", "Massive Dynamic",
      "Globex Corporation", "Soylent Corp", "Gringotts", "Tyrell Corporation"
    ];
    for (let i = 1; i <= 50; i++) {
      const orderItems = [];
      const numItems = Math.floor(Math.random() * 3) + 1; // 1 to 3 items per order
      let totalAmount = 0;

      for (let j = 0; j < numItems; j++) {
        const item = items[Math.floor(Math.random() * items.length)]!;
        const qty = Math.floor(Math.random() * 5) + 1;
        orderItems.push({
          inventoryItemId: item._id as any,
          name: item.name,
          quantity: qty,
          unitPrice: item.unitCost
        });
        totalAmount += (qty * item.unitCost);
      }

      const date = new Date();
      date.setDate(date.getDate() - Math.floor(Math.random() * 30));

      const areaCodes = ['212', '312', '415', '555', '617', '702', '800', '917', '305', '206'];
      const area = areaCodes[Math.floor(Math.random() * areaCodes.length)];
      const randomPhone = `+1 (${area}) ${Math.floor(100 + Math.random() * 900)}-${Math.floor(1000 + Math.random() * 9000)}`;

      const custName = realCustomers[i % realCustomers.length]!;
      const cleanCustName = custName.toLowerCase().replace(/[^a-z0-9]/g, '');
      const custEmail = `orders@${cleanCustName}.com`;

      orderDocs.push({
        orderNumber: `ORD-${2000 + i}`,
        customerName: custName,
        customerEmail: custEmail,
        phoneNumber: randomPhone,
        phone: randomPhone,
        items: orderItems,
        status: statuses[i % statuses.length],
        totalAmount,
        createdBy: admin._id,
        createdAt: date
      });
    }
    const orders = await Order.insertMany(orderDocs);
    console.log('50 Orders created');

    // 5. Shipments (30)
    const shipmentDocs = [];
    const shipmentStatuses = ['Preparing', 'In Transit', 'Delivered', 'In Transit'];
    const carriers = ['FedEx', 'UPS', 'DHL', 'USPS'];

    // Pick first 30 orders to attach shipments to
    for (let i = 0; i < 30; i++) {
      const order = orders[i]!;
      const date = new Date(order.createdAt);
      date.setDate(date.getDate() + 1); // Dispatch 1 day after order

      const status = shipmentStatuses[i % shipmentStatuses.length];

      shipmentDocs.push({
        shipmentNumber: `SHP-${9000 + i}`,
        orderId: order._id as any,
        carrier: carriers[i % carriers.length],
        trackingNumber: `TRK${1000000 + i}`,
        status: status,
        dispatchDate: date,
        estimatedDeliveryDate: new Date(date.getTime() + 4 * 24 * 60 * 60 * 1000),
        deliveredAt: status === 'Delivered' ? new Date(date.getTime() + 3 * 24 * 60 * 60 * 1000) : undefined
      });
    }
    await Shipment.insertMany(shipmentDocs);
    console.log('30 Shipments created');

    console.log('🎉 Huge amount of dummy data seeded successfully!');
    if (exitOnComplete) {
      process.exit(0);
    }
  } catch (error) {
    console.error('Error seeding dummy data:', error);
    if (exitOnComplete) {
      process.exit(1);
    }
    throw error;
  }
};

if (typeof process !== 'undefined' && process.argv[1]?.includes('seed-dummy')) {
  seedDummyData(true);
}

