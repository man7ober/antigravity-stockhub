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

export const getRandomSenderEmail = (domain = 'stockhub.com'): string => {
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `"StockHub Notifications" <notifications-${randomSuffix}@${domain}>`;
};

// Determine default sender configuration
export const getEmailConfig = () => {
  const rawFrom = process.env.EMAIL_FROM;
  const isRandomSender = process.env.RANDOM_SENDER_EMAIL === 'true' || rawFrom === 'random';
  const defaultFrom = isRandomSender
    ? getRandomSenderEmail()
    : (rawFrom || '"StockHub Notifications" <notifications@stockhub.com>');

  return {
    from: defaultFrom,
    isRandomSender,
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
    smtpSecure: process.env.SMTP_SECURE === 'true',
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
  };
};

let transporter: Transporter | null = null;

export const getTransporter = (): Transporter => {
  if (transporter) return transporter;

  const config = getEmailConfig();
  const isTestMode = !config.smtpHost || config.smtpHost === 'test' || config.smtpHost === 'simulated' || process.env.NODE_ENV === 'test';

  if (!isTestMode) {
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

    // Use random sender if enabled, otherwise sanitized sender
    const sender = config.isRandomSender ? getRandomSenderEmail() : config.from;

    const info = await mailTransporter.sendMail({
      from: sender,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    const record: SentEmailRecord = {
      to: options.to,
      from: sender,
      subject: options.subject,
      text: options.text,
      html: options.html,
      date: new Date(),
      messageId: info.messageId,
    };

    sentEmailsLog.push(record);

    const isTestMode = !config.smtpHost || config.smtpHost === 'test' || config.smtpHost === 'simulated' || process.env.NODE_ENV === 'test';
    if (isTestMode) {
      console.log(`[Email Service - Test Mode] 📧 Simulated customer email dispatch:`);
      console.log(`  To:      ${options.to}`);
      console.log(`  From:    ${sender}`);
      console.log(`  Subject: ${options.subject}`);
    } else {
      console.log(`[Email Service] Sent "${options.subject}" to ${options.to} from ${sender}`);
    }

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

export type CustomerOrderStatus = 'Created' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';

/**
 * Notification to Customer on Order Lifecycle Updates:
 * Exclusively sent to customers (customerEmail). No emails are sent to warehouse staff.
 * 5 Lifecycle Email Steps:
 * 1. When the order is created
 * 2. When order is processed
 * 3. When order is shipped
 * 4. When order is delivered
 * 5. When order is cancelled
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

  // Only the 5 specified steps send emails to customers
  if (!['Created', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].includes(newStatus)) {
    console.log(`[Email Service] Status "${newStatus}" does not trigger customer email. Skipping.`);
    return { success: true, skipped: true };
  }

  const recipient = order.customerEmail.trim();

  let subject = '';
  let badge = '';
  let badgeColor = '#2563eb';
  let headline = '';
  let messageBody = '';

  const carrier = extraDetails?.carrier || 'Standard Carrier';
  const trackingNumber = extraDetails?.trackingNumber || 'Available shortly';
  const dispatchDate = extraDetails?.dispatchDate 
    ? new Date(extraDetails.dispatchDate).toLocaleDateString() 
    : new Date().toLocaleDateString();

  const customerAddress = (order as any).customerAddress || (order as any).address || '';
  const state = (order as any).state || '';
  const city = (order as any).city || '';
  const pincode = (order as any).pincode || (order as any).pinCode || '';

  const addressRowsHtml = `
    ${customerAddress ? `<div class="info-row"><span class="info-label">Customer Address:</span><span class="info-value">${customerAddress}</span></div>` : ''}
    ${state ? `<div class="info-row"><span class="info-label">State:</span><span class="info-value">${state}</span></div>` : ''}
    ${city ? `<div class="info-row"><span class="info-label">City:</span><span class="info-value">${city}</span></div>` : ''}
    ${pincode ? `<div class="info-row"><span class="info-label">Pin Code:</span><span class="info-value">${pincode}</span></div>` : ''}
  `;

  switch (newStatus) {
    case 'Created':
      // Step 1: When the order is created
      subject = `[StockHub] Order Confirmation: ${order.orderNumber}`;
      badge = 'Order Created';
      badgeColor = '#0284c7';
      headline = 'Your order has been received!';
      messageBody = `
        <p>Hi <strong>${order.customerName}</strong>,</p>
        <p>Thank you for choosing StockHub! Your order <strong>${order.orderNumber}</strong> has been successfully placed and received by our fulfillment center.</p>
        <div class="info-card">
          <div class="info-row"><span class="info-label">Order Number:</span><span class="info-value" style="font-family:monospace; color:#38bdf8;">${order.orderNumber}</span></div>
          <div class="info-row"><span class="info-label">Status:</span><span class="info-value" style="color:#38bdf8;">Order Created</span></div>
          <div class="info-row"><span class="info-label">Order Date:</span><span class="info-value">${new Date(order.createdAt || Date.now()).toLocaleString()}</span></div>
          ${(order.phoneNumber || order.phone) ? `<div class="info-row"><span class="info-label">Contact Phone:</span><span class="info-value">${order.phoneNumber || order.phone}</span></div>` : ''}
          ${addressRowsHtml}
          ${order.notes ? `<div class="info-row"><span class="info-label">Notes:</span><span class="info-value">${order.notes}</span></div>` : ''}
        </div>
        <p>Our fulfillment team is queuing your items. You will receive an update once processing begins.</p>
      `;
      break;

    case 'Processing':
      // Step 2: When order is processed
      subject = `[StockHub] Order In Process: ${order.orderNumber}`;
      badge = 'Processing';
      badgeColor = '#3b82f6';
      headline = 'Your order is now being processed!';
      messageBody = `
        <p>Hi <strong>${order.customerName}</strong>,</p>
        <p>Great news! Your order <strong>${order.orderNumber}</strong> is now actively being processed by our warehouse fulfillment team.</p>
        <div class="info-card">
          <div class="info-row"><span class="info-label">Order Number:</span><span class="info-value" style="font-family:monospace; color:#38bdf8;">${order.orderNumber}</span></div>
          <div class="info-row"><span class="info-label">Status:</span><span class="info-value" style="color:#60a5fa;">Processing</span></div>
          <div class="info-row"><span class="info-label">Order Total:</span><span class="info-value">$${Number(order.totalAmount || 0).toFixed(2)}</span></div>
          ${addressRowsHtml}
        </div>
        <p>Your items have been allocated, inspected, and are currently being carefully packed for shipping.</p>
      `;
      break;

    case 'Shipped':
      // Step 3: When order is shipped
      subject = `[StockHub] Your Order Has Shipped: ${order.orderNumber}`;
      badge = 'Shipped';
      badgeColor = '#6366f1';
      headline = 'Your items have been shipped!';
      messageBody = `
        <p>Hi <strong>${order.customerName}</strong>,</p>
        <p>Exciting news! Your order <strong>${order.orderNumber}</strong> has been packaged, labeled, and dispatched from our warehouse.</p>
        
        <div class="info-card">
          <div class="info-row"><span class="info-label">Carrier:</span><span class="info-value" style="color:#38bdf8;">${carrier}</span></div>
          <div class="info-row"><span class="info-label">Tracking Number:</span><span class="info-value" style="font-family:monospace; color:#4ade80;">${trackingNumber}</span></div>
          <div class="info-row"><span class="info-label">Dispatch Date:</span><span class="info-value">${dispatchDate}</span></div>
          ${addressRowsHtml}
        </div>
        <p>Your package has departed the warehouse and is moving toward your destination.</p>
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
          ${addressRowsHtml}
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
          ${addressRowsHtml}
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

  const addressText = [
    customerAddress ? `Customer Address: ${customerAddress}` : '',
    state ? `State: ${state}` : '',
    city ? `City: ${city}` : '',
    pincode ? `Pin Code: ${pincode}` : '',
  ].filter(Boolean).join('\n');

  const text = `
StockHub Order Update: ${newStatus}
Order Number: ${order.orderNumber}
Customer: ${order.customerName}
Status: ${newStatus}
Total Amount: $${Number(order.totalAmount || 0).toFixed(2)}
${addressText ? addressText + '\n' : ''}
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
