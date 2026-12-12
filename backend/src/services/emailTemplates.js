const money = (amount) => `$${Number(amount).toFixed(2)}`;

const layout = (title, bodyHtml) => `
<div style="max-width:600px;margin:0 auto;font-family:system-ui,sans-serif;color:#1f2933">
  <h2 style="color:#2563eb">Shop</h2>
  ${bodyHtml}
  <hr style="border:none;border-top:1px solid #e4e7eb;margin:32px 0">
  <p style="color:#7b8794;font-size:13px">
    You received this email because an order was placed on Shop.
    If this wasn't you, please contact support.
  </p>
</div>`;

exports.orderConfirmation = ({ order, items }) => {
  const rows = items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 0">${item.productName} × ${item.quantity}</td>
        <td style="padding:8px 0;text-align:right">${money(Number(item.unitPrice) * item.quantity)}</td>
      </tr>`
    )
    .join('');

  const address = order.shippingAddress;
  const recipient = order.user && order.user.firstName ? order.user.firstName : 'there';

  return layout(
    'Order confirmation',
    `
    <h3>Hi ${recipient}, thanks for your order!</h3>
    <p>We've received your order <strong>${order.id.slice(0, 8)}</strong> and it's now
    <strong>${order.status}</strong>.</p>

    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      ${rows}
      <tr>
        <td style="padding-top:12px;border-top:1px solid #e4e7eb"><strong>Total</strong></td>
        <td style="padding-top:12px;border-top:1px solid #e4e7eb;text-align:right">
          <strong>${money(order.totalAmount)}</strong>
        </td>
      </tr>
    </table>

    <p style="margin-bottom:4px"><strong>Shipping to:</strong></p>
    <p style="margin-top:0">${address.street}<br>
    ${address.city}, ${address.postalCode}<br>${address.country}</p>

    <p>We'll email you again when your order ships.</p>
  `
  );
};

exports.welcome = ({ firstName }) =>
  layout(
    'Welcome',
    `
    <h3>Welcome, ${firstName}!</h3>
    <p>Your Shop account is ready. You can now check out faster and track your order history.</p>
    <p><a href="${process.env.FRONTEND_URL}" style="background:#2563eb;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Start shopping</a></p>
  `
  );

exports.passwordReset = ({ firstName, resetUrl }) =>
  layout(
    'Password reset',
    `
    <h3>Hi ${firstName},</h3>
    <p>Someone requested a password reset for your Shopaccount.</p>
    <p>This link is valid for one hour:</p>
    <p><a href="${resetUrl}">${resetUrl}</a></p>
    <p>If you didn't request this, you can safely ignore this email.</p>
  `
  );
