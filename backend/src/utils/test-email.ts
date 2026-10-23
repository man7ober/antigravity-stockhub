import dotenv from 'dotenv';
import path from 'path';
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

import { getEmailConfig, getTransporter, sendEmail } from '../modules/email/email.service';

const run = async () => {
  const config = getEmailConfig();
  console.log('=== StockHub Email Configuration Diagnostics ===');
  console.log('EMAIL_FROM:     ', config.from);
  console.log('RANDOM_SENDER:  ', config.isRandomSender);
  console.log('SMTP_HOST:      ', config.smtpHost || '(NOT SET - running in test/stream mode)');
  console.log('SMTP_PORT:      ', config.smtpPort);
  console.log('SMTP_SECURE:    ', config.smtpSecure);
  console.log('SMTP_USER:      ', config.smtpUser ? config.smtpUser : '(NOT SET)');
  console.log('SMTP_PASS:      ', config.smtpPass ? '******' : '(NOT SET)');
  console.log('================================================');

  const isTestMode = !config.smtpHost || config.smtpHost === 'test' || config.smtpHost === 'simulated';
  if (isTestMode) {
    console.log('\nℹ️  Running in TEST EMAIL MODE (No external SMTP server or personal Gmail account).');
    console.log('Emails are simulated with a random/safe test sender address and logged safely.');
    const targetEmail = process.argv[2] || 'customer-test@example.com';
    console.log(`\nSimulating test verification lifecycle email to: ${targetEmail}...`);
    const result = await sendEmail({
      to: targetEmail,
      subject: '[StockHub] Lifecycle Test Email',
      text: 'This is a simulated test lifecycle email from StockHub Warehouse Management System.',
      html: '<div style="font-family:sans-serif;padding:20px;background:#0f172a;color:#f8fafc;border-radius:8px;">' +
        '<h2 style="color:#38bdf8;">StockHub Test Email Verification</h2>' +
        '<p>Test email mode is active and functioning properly without using personal email credentials.</p>' +
        '</div>'
    });
    if (result.success) {
      console.log(`\n✅ Test lifecycle email simulated successfully! Message ID: ${result.messageId}`);
    } else {
      console.error(`❌ Failed:`, result.error);
    }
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

  const targetEmail = process.argv[2] || config.smtpUser;
  if (!targetEmail) {
    console.log('❌ No recipient email specified. Provide one as an argument: npm run test:email <email>');
    return;
  }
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
