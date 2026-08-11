require('dotenv').config();
const path = require('path');
const express = require('express');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Block sensitive files from being served publicly
const SENSITIVE = [
  '.env',
  '.git',
  'node_modules',
  'server.js',
  'package.json',
  'package-lock.json',
  '.gitignore',
  'README.md'
];
app.use((req, res, next) => {
  const p = (req.path || '').toLowerCase();
  if (SENSITIVE.some((s) => p.includes(s))) {
    return res.status(404).send('Not found');
  }
  next();
});

// Serve the static site
app.use(express.static(path.join(__dirname, '.')));

// Serve clean course URLs (without .html extension)
const coursePages = [
  'pre-school-education',
  'high-school',
  'junior-college-science',
  'junior-college-commerce',
  'junior-college-arts',
  'degree-college',
  'vocational-courses',
  'computer-courses'
];
coursePages.forEach((page) => {
  app.get(`/courses/${page}`, (req, res) => {
    res.sendFile(path.join(__dirname, 'courses', `${page}.html`));
  });
});

// Simple in-memory guard to prevent duplicate submissions
const lastSubmissions = new Map();
const COOLDOWN_MS = 30 * 1000;

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

function createTransporter() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD
    }
  });
}

app.post('/api/contact', async (req, res) => {
  const { name, email, phone, subject, message } = req.body || {};

  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Please enter your name.' });
  }
  if (!email || !email.trim()) {
    return res.status(400).json({ success: false, message: 'Please enter your email address.' });
  }
  if (!isValidEmail(email.trim())) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
  }
  if (!message || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Please write a message.' });
  }

  const key = email.trim().toLowerCase();
  const now = Date.now();
  const last = lastSubmissions.get(key);
  if (last && now - last < COOLDOWN_MS) {
    return res.status(429).json({
      success: false,
      message: 'You have already submitted a message. Please try again shortly.'
    });
  }
  lastSubmissions.set(key, now);

  const transporter = createTransporter();
  if (!transporter) {
    return res.status(500).json({
      success: false,
      message: 'Mail server is not configured. Please contact the administrator.'
    });
  }

  const subjectLine = subject || 'General Query';

  const mailOptions = {
    from: process.env.SMTP_FROM || `"${name.trim()}" <${email.trim()}>`,
    to: process.env.CONTACT_EMAIL || process.env.SMTP_USER,
    replyTo: email.trim(),
    subject: `[Website Contact] ${subjectLine}`,
    text: [
      `New message received from the St Peter website contact form.`,
      ``,
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      `Phone: ${phone && phone.trim() ? phone.trim() : 'Not provided'}`,
      `Subject: ${subjectLine}`,
      ``,
      `Message:`,
      `${message.trim()}`
    ].join('\n'),
    html: `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e8ecf1; border-radius: 10px; overflow: hidden;">
        <div style="background: #0a1f3d; padding: 20px 24px;">
          <h2 style="color: #ffffff; margin: 0; font-size: 20px;">St Peter Educational Institutions</h2>
          <p style="color: #7bb3e8; margin: 4px 0 0; font-size: 13px;">New Contact Form Submission</p>
        </div>
        <div style="padding: 24px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #1a1a2e;">
            <tr><td style="padding: 8px 0; font-weight: bold; width: 120px; color: #4a90d9;">Name</td><td style="padding: 8px 0;">${escapeHtml(name.trim())}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; color: #4a90d9;">Email</td><td style="padding: 8px 0;">${escapeHtml(email.trim())}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; color: #4a90d9;">Phone</td><td style="padding: 8px 0;">${escapeHtml(phone && phone.trim() ? phone.trim() : 'Not provided')}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; color: #4a90d9;">Subject</td><td style="padding: 8px 0;">${escapeHtml(subjectLine)}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; color: #4a90d9; vertical-align: top;">Message</td><td style="padding: 8px 0;">${escapeHtml(message.trim())}</td></tr>
          </table>
        </div>
        <div style="background: #f4f7fc; padding: 14px 24px; font-size: 12px; color: #6c7a8d;">
          This message was sent from the contact form on the St Peter Educational Institutions website.
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    return res.json({ success: true, message: 'Your message has been sent successfully. We will get back to you shortly.' });
  } catch (err) {
    console.error('SMTP error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Sorry, we could not send your message. Please try again later.'
    });
  }
});

app.post('/api/feedback', async (req, res) => {
  const { rating, message } = req.body || {};

  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return res.status(400).json({ success: false, message: 'Please select a rating.' });
  }
  if (!message || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Please write your feedback.' });
  }

  const key = `feedback:${message.trim().toLowerCase()}`;
  const now = Date.now();
  const last = lastSubmissions.get(key);
  if (last && now - last < COOLDOWN_MS) {
    return res.status(429).json({
      success: false,
      message: 'You have already submitted feedback. Please try again shortly.'
    });
  }
  lastSubmissions.set(key, now);

  const transporter = createTransporter();
  if (!transporter) {
    return res.status(500).json({
      success: false,
      message: 'Mail server is not configured. Please contact the administrator.'
    });
  }

  const starsDisplay = '★'.repeat(stars) + '☆'.repeat(5 - stars);
  const subjectLine = `[Website Feedback] ${stars} Star${stars > 1 ? 's' : ''}`;

  const mailOptions = {
    from: process.env.SMTP_FROM || `"St Peter Website" <${process.env.SMTP_USER}>`,
    to: process.env.CONTACT_EMAIL || process.env.SMTP_USER,
    subject: subjectLine,
    text: [
      `New feedback received from the St Peter website.`,
      ``,
      `Rating: ${stars}/5 ${starsDisplay}`,
      ``,
      `Feedback:`,
      `${message.trim()}`
    ].join('\n'),
    html: `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e8ecf1; border-radius: 10px; overflow: hidden;">
        <div style="background: #0a1f3d; padding: 20px 24px;">
          <h2 style="color: #ffffff; margin: 0; font-size: 20px;">St Peter Educational Institutions</h2>
          <p style="color: #7bb3e8; margin: 4px 0 0; font-size: 13px;">New Website Feedback</p>
        </div>
        <div style="padding: 24px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #1a1a2e;">
            <tr><td style="padding: 8px 0; font-weight: bold; width: 120px; color: #4a90d9;">Rating</td><td style="padding: 8px 0;">${escapeHtml(stars + '/5')} ${starsDisplay}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; color: #4a90d9; vertical-align: top;">Feedback</td><td style="padding: 8px 0;">${escapeHtml(message.trim())}</td></tr>
          </table>
        </div>
        <div style="background: #f4f7fc; padding: 14px 24px; font-size: 12px; color: #6c7a8d;">
          This feedback was sent from the quick feedback form on the St Peter Educational Institutions website.
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    return res.json({ success: true, message: 'Thank you! Your feedback has been sent.' });
  } catch (err) {
    console.error('SMTP error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Sorry, we could not send your feedback. Please try again later.'
    });
  }
});

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

app.listen(PORT, () => {
  console.log(`St Peter website running at http://localhost:${PORT}`);
});
