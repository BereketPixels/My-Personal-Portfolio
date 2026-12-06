async function sendPasswordResetEmail(toEmail, rawToken) {
  const origin = process.env.FRONTEND_ORIGIN || "http://127.0.0.1:5500";
  const resetUrl = `${origin}/reset-password.html?token=${encodeURIComponent(rawToken)}`;

  const transporter = createTransporter();
  if (!transporter) {
    console.log(`[DEV EMAIL] Password Reset for ${toEmail}`);
    console.log(`[DEV EMAIL] Reset Token: ${rawToken}`);
    console.log(`[DEV EMAIL] Reset Link:  ${resetUrl}`);
    return;
  }

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: toEmail,
    subject: "Reset your password",
    text: `Reset your password using this link (expires in 15 minutes): ${resetUrl}\nOr token: ${rawToken}`,
    html: `<p>Click <a href="${resetUrl}">here</a> to reset your password (expires in 15 minutes).</p><p>Token: <code>${rawToken}</code></p>`
  });
}