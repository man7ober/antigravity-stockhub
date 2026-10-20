import dotenv from 'dotenv';
import path from 'path';
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

import { getEmailConfig, getTransporter, sendEmail } from '../modules/email/email.service';

const run = async () => {
  const config = getEmailConfig();
  console.log('=== StockHub Email Configuration Diagnostics ===');
  console.log('EMAIL_FROM:     ', config.from);
  console.log('WAREHOUSE_EMAIL:', config.warehouseEmail);
  console.log('SMTP_HOST:      ', config.smtpHost || '(NOT SET - currently running in mock/stream mode)');
  console.log('SMTP_PORT:      ', config.smtpPort);
  console.log('SMTP_SECURE:    ', config.smtpSecure);
  console.log('SMTP_USER:      ', config.smtpUser ? config.smtpUser : '(NOT SET)');
  console.log('SMTP_PASS:      ', config.smtpPass ? '******' : '(NOT SET)');
  console.log('================================================');

  if (!config.smtpHost) {
    console.log('\n⚠️  No SMTP_HOST specified.');
    console.log('Emails are operating in MOCK/STREAM MODE (logged to console, but not delivered to real inboxes).');
    console.log('To send real emails to your inbox, configure SMTP_HOST, SMTP_USER, and SMTP_PASS in .env.');
    return;
  }

  const transporter = getTransporter();
  console.log('\nVerifying SMTP connection with mail server...');
  try {
    await transporter.verify();
    console.log('✅ SMTP connection and credentials verified successfully!');
  } catch (verifyErr: any) {
    console.error('❌ SMTP verification failed:', verifyErr.message || verifyErr);
    return;
  }

  const targetEmail = process.argv[2] || config.smtpUser || config.warehouseEmail;
  console.log(`\nSending test verification email to: ${targetEmail}...`);
  const result = await sendEmail({
    to: targetEmail,
    subject: '[StockHub] SMTP Test Email',
    text: 'This is a test email sent from StockHub Warehouse Management System to verify your SMTP configuration.',
    html: '<div style="font-family:sans-serif;padding:20px;background:#0f172a;color:#f8fafc;border-radius:8px;">' +
      '<h2 style="color:#38bdf8;">StockHub SMTP Verification</h2>' +
      '<p>Your SMTP configuration is working properly and ready to deliver real emails!</p>' +
      '</div>'
  });

  if (result.success) {
    console.log(`✅ Test email successfully dispatched! Message ID: ${result.messageId}`);
  } else {
    console.error(`❌ Failed to send test email:`, result.error);
  }
};

run().catch((err) => {
  console.error('Diagnostic error:', err);
});
