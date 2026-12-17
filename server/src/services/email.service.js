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

async function sendEmail({ to, subject, text }) {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      return;
    }

    const from = process.env.SMTP_FROM || 'MentorLoop <noreply@mentorloop.local>';
    await transporter.sendMail({ from, to, subject, text });
  } catch (err) {
    console.error('Failed to send email:', err.message);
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
