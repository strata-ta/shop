const fs = require('fs');
const path = require('path');

// Where development drafts land when SES is not configured
const DRAFTS_DIR = path.join(__dirname, '..', '..', 'email-drafts');

const sesConfigured = () => {
  const key = process.env.AWS_ACCESS_KEY_ID || '';
  const secret = process.env.AWS_SECRET_ACCESS_KEY || '';
  const from = process.env.SES_FROM_EMAIL || '';
  // Placeholders from .env.example fail all of these, so dev never sends.
  return (
    key.length > 10 && key !== 'placeholder' &&
    secret.length > 10 && secret !== 'placeholder' &&
    from.includes('@')
  );
};

// Lazily create the SES client only when real credentials exist
let sesClient = null;
const getSes = () => {
  if (!sesClient) {
    const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');
    sesClient = { client: new SESClient({ region: process.env.AWS_REGION }), SendEmailCommand };
  }
  return sesClient;
};

const writeDraft = (to, subject, html) => {
  fs.mkdirSync(DRAFTS_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(DRAFTS_DIR, `${stamp}-${to.replace(/[^a-z0-9]/gi, '_')}.html`);
  const wrapper = `<!doctype html>
<html><head><meta charset="utf-8"><title>${subject}</title></head>
<body style="font-family: system-ui, sans-serif; padding: 24px;">
<p style="color:#888">Draft email — not sent. To: ${to} | Subject: ${subject}</p>
${html}
</body></html>`;
  fs.writeFileSync(file, wrapper);
  return file;
};

/**
 * Sends an email through SES when configured, otherwise writes a draft file.
 * Never throws — email problems must not break checkout or registration.
 */
exports.sendEmail = async ({ to, subject, html }) => {
  try {
    if (!sesConfigured()) {
      const file = writeDraft(to, subject, html);
      console.log(`[email] draft written: ${file}`);
      return { delivered: false, draft: file };
    }

    const { client, SendEmailCommand } = getSes();
    await client.send(
      new SendEmailCommand({
        Destination: { ToAddresses: [to] },
        Message: {
          Subject: { Data: subject, Charset: 'UTF-8' },
          Body: { Html: { Data: html, Charset: 'UTF-8' } },
        },
        Source: process.env.SES_FROM_EMAIL,
      })
    );

    console.log(`[email] sent via SES to ${to}`);
    return { delivered: true };
  } catch (err) {
    console.warn(`[email] failed for ${to}: ${err.message}`);
    return { delivered: false, error: err.message };
  }
};
