import nodemailer, { Transporter } from 'nodemailer';
import { IOrder } from '../orders/order.model';
import { InventoryItem } from '../inventory/inventory.model';

export interface SentEmailRecord {
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
  date: Date;
  messageId?: string;
}

// In-memory log of sent emails (especially useful for tests and local inspection)
const sentEmailsLog: SentEmailRecord[] = [];

export const getSentEmails = (): SentEmailRecord[] => [...sentEmailsLog];
export const clearSentEmails = (): void => {
  sentEmailsLog.length = 0;
};

// Determine default sender and warehouse recipient
export const getEmailConfig = () => ({
  from: process.env.EMAIL_FROM || '"StockHub Warehouse" <notifications@stockhub.com>',
  warehouseEmail: process.env.WAREHOUSE_EMAIL || 'warehouse@stockhub.com',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
});

let transporter: Transporter | null = null;

export const getTransporter = (): Transporter => {
  if (transporter) return transporter;

  const config = getEmailConfig();

  if (config.smtpHost && process.env.NODE_ENV !== 'test') {
    transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpSecure,
      auth: config.smtpUser ? {
        user: config.smtpUser,
        pass: config.smtpPass
      } : undefined,
    });
  } else {
    // In test or local dev without SMTP server configured, use JSON/stream transporter
    transporter = nodemailer.createTransport({
      streamTransport: true,
      newline: 'windows',
    });
  }

  return transporter;
};

// Send raw email with error containment
export const sendEmail = async (options: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ success: boolean; messageId?: string; error?: any }> => {
  try {
    const config = getEmailConfig();
    const mailTransporter = getTransporter();

    const info = await mailTransporter.sendMail({
      from: config.from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    const record: SentEmailRecord = {
      to: options.to,
      from: config.from,
      subject: options.subject,
      text: options.text,
      html: options.html,
      date: new Date(),
      messageId: info.messageId,
    };

    sentEmailsLog.push(record);
    console.log(`[Email Service] Sent "${options.subject}" to ${options.to}`);

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[Email Service] Failed to send email to ${options.to}:`, error);
    return { success: false, error };
  }
};

// Helper: Common responsive HTML email template wrapper
const renderEmailLayout = (title: string, badge: string, contentHtml: string, badgeColor: string = '#2563eb'): string => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 0;
      background-color: #0b1120;
      color: #e2e8f0;
    }
    .wrapper {
      width: 100%;
      background-color: #0b1120;
      padding: 30px 15px;
      box-sizing: border-box;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #111827;
      border: 1px solid #1f2937;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4);
    }
    .header {
      background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
      padding: 24px 30px;
      border-bottom: 1px solid #1f2937;
    }
    .logo {
      font-size: 20px;
      font-weight: 700;
      color: #38bdf8;
      letter-spacing: -0.5px;
      margin-bottom: 8px;
    }
    .header h1 {
      margin: 0;
      font-size: 22px;
      color: #ffffff;
      font-weight: 600;
    }
    .badge {
      display: inline-block;
      margin-top: 10px;
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      background-color: ${badgeColor};
      color: #ffffff;
    }
    .content {
      padding: 30px;
      line-height: 1.6;
      color: #cbd5e1;
    }
    .info-card {
      background-color: #1e293b;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 16px;
      margin: 20px 0;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 6px 0;
      border-bottom: 1px solid #334155;
      font-size: 14px;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .info-label {
      color: #94a3b8;
      font-weight: 500;
    }
    .info-value {
      color: #f8fafc;
      font-weight: 600;
    }
    table.items-table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
      font-size: 14px;
    }
    table.items-table th {
      background-color: #1e293b;
      color: #94a3b8;
      text-align: left;
      padding: 10px 12px;
      font-weight: 600;
      border-bottom: 1px solid #334155;
    }
    table.items-table td {
      padding: 12px;
      border-bottom: 1px solid #1f2937;
      color: #e2e8f0;
    }
    .total-section {
      text-align: right;
      margin-top: 16px;
      padding-top: 12px;
      border-top: 1px solid #334155;
      font-size: 16px;
      font-weight: 700;
      color: #38bdf8;
    }
    .footer {
      background-color: #0f172a;
      padding: 20px 30px;
      text-align: center;
      font-size: 12px;
      color: #64748b;
      border-top: 1px solid #1f2937;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <div class="logo">StockHub</div>
        <h1>${title}</h1>
        <span class="badge">${badge}</span>
      </div>
      <div class="content">
        ${contentHtml}
      </div>
      <div class="footer">
        StockHub Warehouse Management System &bull; Automated notification &bull; Please do not reply directly to this email
      </div>
    </div>
  </div>
</body>
</html>
`;

/**
 * 1. Warehouse Notification: Deprecated and permanently disabled.
 * The system sends emails only to users (customers) and never to the warehouse team.
 */
export const sendOrderCreatedToWarehouse = async (
  order: IOrder,
  _itemsDetails?: Array<{ name?: string; SKU?: string; quantity: number; unitPrice: number }>
): Promise<{ success: boolean; skipped: boolean }> => {
  console.log(`[Email Service] Warehouse team email skipped for order ${order.orderNumber} (notifications sent exclusively to users).`);
  return { success: true, skipped: true };
};

export type CustomerOrderStatus = 'Created' | 'Processing' | 'Shipped' | 'Delayed' | 'Delivered' | 'Cancelled';

/**
 * 2. Notification to Customer on Order Lifecycle Updates:
 * Supported statuses: Created, Processing, Shipped, Delayed, Delivered, Cancelled
 */
export const sendOrderStatusUpdateToCustomer = async (
  order: IOrder,
  newStatus: CustomerOrderStatus,
  extraDetails?: {
    carrier?: string;
    trackingNumber?: string;
    dispatchDate?: Date;
    deliveredAt?: Date;
    itemsDetails?: Array<{ name?: string; SKU?: string; quantity: number; unitPrice: number }>;
  }
): Promise<{ success: boolean; messageId?: string; skipped?: boolean; error?: any }> => {
  if (!order.customerEmail || !order.customerEmail.includes('@')) {
    console.log(`[Email Service] Customer email missing or invalid for order ${order.orderNumber}. Skipping customer notification.`);
    return { success: true, skipped: true };
  }

  const recipient = order.customerEmail.trim();

  let subject = '';
  let badge = '';
  let badgeColor = '#2563eb';
  let headline = '';
  let messageBody = '';

  switch (newStatus) {
    case 'Created':
      subject = `[StockHub] Order Created & In Process: ${order.orderNumber}`;
      badge = 'Created & In Process';
      badgeColor = '#0284c7';
      headline = 'Your order is created and in process!';
      messageBody = `
        <p>Hi <strong>${order.customerName}</strong>,</p>
        <p>Thank you for choosing StockHub! Your order <strong>${order.orderNumber}</strong> has been successfully created and is now in process with our fulfillment team.</p>
        <div class="info-card">
          <div class="info-row"><span class="info-label">Order Number:</span><span class="info-value" style="font-family:monospace; color:#38bdf8;">${order.orderNumber}</span></div>
          <div class="info-row"><span class="info-label">Status:</span><span class="info-value" style="color:#38bdf8;">Created &amp; In Process</span></div>
          <div class="info-row"><span class="info-label">Order Date:</span><span class="info-value">${new Date(order.createdAt || Date.now()).toLocaleString()}</span></div>
          ${(order.phoneNumber || order.phone) ? `<div class="info-row"><span class="info-label">Contact Phone:</span><span class="info-value">${order.phoneNumber || order.phone}</span></div>` : ''}
          ${order.notes ? `<div class="info-row"><span class="info-label">Notes:</span><span class="info-value">${order.notes}</span></div>` : ''}
        </div>
        <p>Our warehouse team is picking, verifying, and preparing your items. You will receive further email notifications as your order ships and delivers.</p>
      `;
      break;

    case 'Processing':
      // Processing status update email is omitted; initial order email already states "Created and in process"
      console.log(`[Email Service] Status "Processing" notification skipped for order ${order.orderNumber} (initial email covers Created & In Process).`);
      return { success: true, skipped: true };

    case 'Shipped':
      subject = `[StockHub] Your Order Has Shipped: ${order.orderNumber}`;
      badge = 'Shipped & In Transit';
      badgeColor = '#6366f1';
      headline = 'Your items are on the way!';
      const carrier = extraDetails?.carrier || 'Standard Courier';
      const trackingNumber = extraDetails?.trackingNumber || 'Available shortly';
      const dispatchDate = extraDetails?.dispatchDate 
        ? new Date(extraDetails.dispatchDate).toLocaleDateString() 
        : new Date().toLocaleDateString();

      messageBody = `
        <p>Hi <strong>${order.customerName}</strong>,</p>
        <p>Great news! Your order <strong>${order.orderNumber}</strong> has been dispatched from our warehouse and is on its way to you.</p>
        
        <div class="info-card">
          <div class="info-row"><span class="info-label">Carrier:</span><span class="info-value" style="color:#38bdf8;">${carrier}</span></div>
          <div class="info-row"><span class="info-label">Tracking Number:</span><span class="info-value" style="font-family:monospace; color:#4ade80;">${trackingNumber}</span></div>
          <div class="info-row"><span class="info-label">Dispatch Date:</span><span class="info-value">${dispatchDate}</span></div>
        </div>
        <p>You can track the delivery progress using the tracking number above through ${carrier}.</p>
      `;
      break;

    case 'Delayed':
      subject = `[StockHub] Delivery Update - Order Delayed: ${order.orderNumber}`;
      badge = 'Delayed';
      badgeColor = '#f59e0b';
      headline = 'Delivery update for your order';
      messageBody = `
        <p>Hi <strong>${order.customerName}</strong>,</p>
        <p>We are writing to inform you that your order <strong>${order.orderNumber}</strong> is currently experiencing an unexpected delay.</p>
        
        <div class="info-card">
          <div class="info-row"><span class="info-label">Status:</span><span class="info-value" style="color:#f59e0b;">Delayed</span></div>
          ${extraDetails?.carrier ? `<div class="info-row"><span class="info-label">Carrier:</span><span class="info-value" style="color:#38bdf8;">${extraDetails.carrier}</span></div>` : ''}
          ${extraDetails?.trackingNumber ? `<div class="info-row"><span class="info-label">Tracking Number:</span><span class="info-value" style="font-family:monospace; color:#4ade80;">${extraDetails.trackingNumber}</span></div>` : ''}
          <div class="info-row"><span class="info-label">Order Total:</span><span class="info-value">$${Number(order.totalAmount || 0).toFixed(2)}</span></div>
        </div>
        <p>Our warehouse and logistics teams are coordinating with the carrier to resolve this delay as quickly as possible. We apologize for the inconvenience and will provide further updates as they become available.</p>
      `;
      break;

    case 'Delivered':
      subject = `[StockHub] Order Delivered: ${order.orderNumber}`;
      badge = 'Delivered';
      badgeColor = '#10b981';
      headline = 'Your order has arrived!';
      const deliveryTime = extraDetails?.deliveredAt 
        ? new Date(extraDetails.deliveredAt).toLocaleString() 
        : new Date().toLocaleString();

      messageBody = `
        <p>Hi <strong>${order.customerName}</strong>,</p>
        <p>We are delighted to let you know that your order <strong>${order.orderNumber}</strong> has been successfully delivered!</p>
        <div class="info-card">
          <div class="info-row"><span class="info-label">Status:</span><span class="info-value" style="color:#4ade80;">Delivered</span></div>
          <div class="info-row"><span class="info-label">Delivered At:</span><span class="info-value">${deliveryTime}</span></div>
          <div class="info-row"><span class="info-label">Order Total:</span><span class="info-value">$${Number(order.totalAmount || 0).toFixed(2)}</span></div>
        </div>
        <p>Thank you for choosing StockHub! If you have any questions or need support regarding your delivery, please reach out to our team.</p>
      `;
      break;

    case 'Cancelled':
      subject = `[StockHub] Order Cancellation: ${order.orderNumber}`;
      badge = 'Cancelled';
      badgeColor = '#ef4444';
      headline = 'Your order has been cancelled';
      messageBody = `
        <p>Hi <strong>${order.customerName}</strong>,</p>
        <p>We are writing to confirm that your order <strong>${order.orderNumber}</strong> has been cancelled.</p>
        <div class="info-card">
          <div class="info-row"><span class="info-label">Order Number:</span><span class="info-value" style="font-family:monospace; color:#f87171;">${order.orderNumber}</span></div>
          <div class="info-row"><span class="info-label">Status:</span><span class="info-value" style="color:#ef4444;">Cancelled</span></div>
          <div class="info-row"><span class="info-label">Total Amount:</span><span class="info-value">$${Number(order.totalAmount || 0).toFixed(2)}</span></div>
        </div>
        <p>All items from this order have been released back into warehouse inventory. If you did not request this cancellation or have any questions, please contact our support team immediately.</p>
      `;
      break;
  }

  // Resolve items details reliably (Name, SKU, Qty, Unit Price)
  let resolvedItems: Array<{ name: string; SKU?: string; quantity: number; unitPrice: number }> = [];

  const rawItems = (extraDetails?.itemsDetails && extraDetails.itemsDetails.length > 0)
    ? extraDetails.itemsDetails
    : (order.items || []);

  const needsLookup = rawItems.some((i: any) => !i.name || i.name === 'Item' || !i.SKU);

  let dbItemMap = new Map<string, { name: string; SKU?: string }>();
  if (needsLookup) {
    const rawIds = (order.items || []).map((i: any) => {
      const id = i.inventoryItemId?._id || i.inventoryItemId || i._id;
      return id ? String(id) : null;
    }).filter(Boolean) as string[];

    if (rawIds.length > 0) {
      try {
        const found = await InventoryItem.find({ _id: { $in: rawIds } }).select('name SKU');
        found.forEach((item) => {
          dbItemMap.set(String(item._id), { name: item.name, SKU: item.SKU });
        });
      } catch (e) {
        console.error('[Email Service] Error fetching inventory items for email summary:', e);
      }
    }
  }

  resolvedItems = rawItems.map((i: any, idx: number) => {
    const orderItem = order.items && order.items[idx] ? (order.items[idx] as any) : null;
    const lookupId = String(
      i.inventoryItemId?._id ||
      i.inventoryItemId ||
      orderItem?.inventoryItemId?._id ||
      orderItem?.inventoryItemId ||
      ''
    );
    const dbItem = dbItemMap.get(lookupId);

    const name = (i.name && i.name !== 'Item')
      ? i.name
      : (i.inventoryItemId?.name || dbItem?.name || 'Item');

    const SKU = i.SKU || i.inventoryItemId?.SKU || dbItem?.SKU || '';

    return {
      name,
      SKU,
      quantity: i.quantity || 1,
      unitPrice: Number(i.unitPrice || 0),
    };
  });

  const itemsHtml = resolvedItems.length > 0 ? `
    <h3 style="color:#ffffff; margin-top:24px; margin-bottom:12px;">Order Summary</h3>
    <table class="items-table">
      <thead>
        <tr>
          <th style="text-align:left;">Item</th>
          <th style="text-align:center; width:60px;">Qty</th>
          <th style="text-align:right; width:90px;">Price</th>
        </tr>
      </thead>
      <tbody>
        ${resolvedItems.map((i: any) => `
          <tr>
            <td style="text-align:left;">
              <div style="font-weight:600; color:#f8fafc; font-size:14px;">${i.name}</div>
              ${i.SKU ? `<div style="font-size:12px; color:#94a3b8; font-family:monospace; margin-top:3px;">SKU: ${i.SKU}</div>` : ''}
            </td>
            <td style="text-align:center; color:#e2e8f0; font-weight:500;">${i.quantity}</td>
            <td style="text-align:right; color:#e2e8f0; font-weight:600;">$${Number(i.unitPrice || 0).toFixed(2)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <div class="total-section">
      Total: $${Number(order.totalAmount || 0).toFixed(2)}
    </div>
  ` : '';

  const contentHtml = `
    <h2 style="color:#ffffff; margin-top:0;">${headline}</h2>
    ${messageBody}
    ${itemsHtml}
  `;

  const itemsText = resolvedItems.length > 0
    ? `\nItems:\n` + resolvedItems.map(i => ` - ${i.name}${i.SKU ? ` (${i.SKU})` : ''} x ${i.quantity} @ $${Number(i.unitPrice || 0).toFixed(2)}`).join('\n') + '\n'
    : '';

  const text = `
StockHub Order Update: ${newStatus}
Order Number: ${order.orderNumber}
Customer: ${order.customerName}
Status: ${newStatus}
Total Amount: $${Number(order.totalAmount || 0).toFixed(2)}

${extraDetails?.carrier ? `Carrier: ${extraDetails.carrier}\n` : ''}${extraDetails?.trackingNumber ? `Tracking Number: ${extraDetails.trackingNumber}\n` : ''}${itemsText}
Thank you for your business!
StockHub Warehouse Team
`;

  return sendEmail({
    to: recipient,
    subject,
    html: renderEmailLayout(`Order Update: ${order.orderNumber}`, badge, contentHtml, badgeColor),
    text,
  });
};
