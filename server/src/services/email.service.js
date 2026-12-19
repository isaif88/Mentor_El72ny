import nodemailer from 'nodemailer';

let cachedTransporter = null;

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  return cachedTransporter;
}

function sanitizeHeader(value) {
  return String(value ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseFromAddress(fromHeader) {
  const clean = sanitizeHeader(fromHeader);
  const match = clean.match(/^(.*)<([^<>]+)>$/);
  if (match) {
    return {
      name: match[1].trim().replace(/^"|"$/g, '') || 'MentorLoop',
      email: match[2].trim(),
    };
  }
  return { name: 'MentorLoop', email: clean };
}

async function sendViaBrevo({ from, to, subject, text, html }) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return null;

  const sender = parseFromAddress(from);
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender,
      to: [{ email: sanitizeHeader(to) }],
      subject: sanitizeHeader(subject),
      textContent: text,
      ...(html ? { htmlContent: html } : {}),
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Brevo API error (${res.status}): ${errBody.slice(0, 200)}`);
  }
  return true;
}

async function sendViaResend({ from, to, subject, text, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: sanitizeHeader(from),
      to: [sanitizeHeader(to)],
      subject: sanitizeHeader(subject),
      text,
      ...(html ? { html } : {}),
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Resend API error (${res.status}): ${errBody.slice(0, 200)}`);
  }
  return true;
}

async function sendEmail({ to, subject, text, html }) {
  try {
    const from = process.env.SMTP_FROM || 'MentorLoop <noreply@mentorloop.local>';

    if (process.env.BREVO_API_KEY) {
      return await sendViaBrevo({ from, to, subject, text, html });
    }
    if (process.env.RESEND_API_KEY) {
      return await sendViaResend({ from, to, subject, text, html });
    }

    const transporter = getTransporter();
    if (!transporter) {
      return false;
    }

    await transporter.sendMail({
      from: sanitizeHeader(from),
      to: sanitizeHeader(to),
      subject: sanitizeHeader(subject),
      text,
      ...(html ? { html } : {}),
    });
    return true;
  } catch (err) {
    console.error('Failed to send email:', err.message);
    return false;
  }
}

export async function sendMentorApprovedEmail(email, name) {
  await sendEmail({
    to: email,
    subject: 'MentorLoop: Your mentor application is approved',
    text: `Hi ${name},\n\nYour MentorLoop mentor application has been approved. You can now claim help requests in your Mentor Workspace.\n`,
  });
}

export async function sendMentorRejectedEmail(email, name, reason) {
  await sendEmail({
    to: email,
    subject: 'MentorLoop: Update on your mentor application',
    text: `Hi ${name},\n\nYour MentorLoop mentor application was not approved at this time.\nReason: ${reason}\n`,
  });
}

export async function sendRequestClaimedEmail(learnerEmail, learnerName, mentorName, problemName) {
  await sendEmail({
    to: learnerEmail,
    subject: `MentorLoop: A mentor claimed your help request (${problemName})`,
    text: `Hi ${learnerName},\n\n${mentorName} has claimed your help request for ${problemName} and is reviewing your code.\n`,
  });
}

export async function sendHintSentEmail(learnerEmail, learnerName, problemName, level) {
  await sendEmail({
    to: learnerEmail,
    subject: `MentorLoop: New Level ${level} hint for ${problemName}`,
    text: `Hi ${learnerName},\n\nYour mentor has sent a Level ${level} hint for ${problemName}. Open MentorLoop to view it and share feedback.\n`,
  });
}

export async function sendPasswordResetEmail(email, name, resetToken) {
  await sendEmail({
    to: email,
    subject: 'MentorLoop: Password reset request',
    text: `Hi ${name},\n\nUse this password reset token within 1 hour: ${resetToken}\nIf you did not request this, you can ignore this email.\n`,
  });
}

export async function sendEmailVerificationCodeEmail(email, name, code, expiresMinutes = 10) {
  const safeName = escapeHtml(name || 'there');
  const safeCode = escapeHtml(code);

  const text = [
    `Hi ${name || 'there'},`,
    '',
    'Welcome to Mentor El72ny (MentorLoop)!',
    `Your email verification code is: ${code}`,
    '',
    `This code expires in ${expiresMinutes} minutes.`,
    'Enter this code on the verification screen to activate your account.',
    '',
    'If you did not create an account, you can safely ignore this email.',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your Mentor El72ny email</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f5f7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden;">
          <tr>
            <td style="background-color:#111111;padding:20px 28px;border-bottom:4px solid #FFE135;">
              <span style="font-size:18px;font-weight:700;color:#ffffff;letter-spacing:0.3px;">Mentor El72ny</span>
              <span style="font-size:12px;color:#FFE135;margin-left:8px;font-weight:600;">BATU ICPC</span>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#111827;">Verify your email address</h1>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#374151;">
                Hi <strong>${safeName}</strong>,
              </p>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#374151;">
                Thank you for signing up for Mentor El72ny. Please enter the 6-digit verification code below to activate your account:
              </p>
              <div style="margin:0 0 22px;padding:18px;background-color:#f9fafb;border:1px dashed #d1d5db;border-radius:10px;text-align:center;">
                <span style="display:inline-block;font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#111827;">${safeCode}</span>
              </div>
              <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#4b5563;">
                This code will expire in <strong>${expiresMinutes} minutes</strong>. For your security, never share this code with anyone.
              </p>
              <p style="margin:0;font-size:12px;line-height:1.5;color:#6b7280;">
                If you did not create an account on Mentor El72ny, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f9fafb;padding:16px 28px;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;text-align:center;">
              Mentor El72ny · Competitive Programming Mentorship Platform
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendEmail({
    to: email,
    subject: 'Mentor El72ny: Your email verification code',
    text,
    html,
  });
}
