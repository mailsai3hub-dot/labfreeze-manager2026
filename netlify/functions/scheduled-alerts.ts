import { schedule } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import twilio from 'twilio';

// Environment variables must be set in Netlify UI
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;
const TWILIO_SID = process.env.TWILIO_SID;
const TWILIO_TOKEN = process.env.TWILIO_TOKEN;
const TWILIO_WHATSAPP_NUMBER = 'whatsapp:+14155238886';

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing Supabase Credentials in Netlify Environment");
}

const supabase = createClient(SUPABASE_URL!, SUPABASE_KEY!);

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: EMAIL_USER, pass: EMAIL_PASS }
});

const twilioClient = TWILIO_SID && TWILIO_TOKEN ? twilio(TWILIO_SID, TWILIO_TOKEN) : null;

async function sendNotification(schedule: any, isAdvance: boolean) {
  const timeLabel = isAdvance ? "تذكير مبكر (غداً)" : "تذكير نهائي (اليوم - 12م)";
  const fullMessage = `${timeLabel}: ${schedule.message}`;

  console.log(`Sending ${isAdvance ? 'Advance' : 'Same-Day'} alert to ${schedule.staff_name}`);

  // WhatsApp
  if ((schedule.type === 'WhatsApp' || schedule.type === 'Both') && schedule.staff_phone && twilioClient) {
    try {
      await twilioClient.messages.create({
        from: TWILIO_WHATSAPP_NUMBER,
        to: `whatsapp:${schedule.staff_phone}`,
        body: fullMessage
      });
    } catch (err) { console.error('WhatsApp Error:', err); }
  }

  // Email
  if ((schedule.type === 'Email' || schedule.type === 'Both') && schedule.staff_email && EMAIL_USER) {
    try {
      await transporter.sendMail({
        from: `"LabFreeze System" <${EMAIL_USER}>`,
        to: schedule.staff_email,
        subject: `تنبيه جرد الثلاجة - ${schedule.date}`,
        text: fullMessage
      });
    } catch (err) { console.error('Email Error:', err); }
  }
}

// Runs every day at 12:00 PM UTC (Adjust cron as needed)
export const handler = schedule('0 12 * * *', async (event) => {
  console.log("Running Scheduled Inventory Check...");

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const { data: allSchedules, error } = await supabase
    .from('inventory_schedules')
    .select('*')
    .eq('status', 'pending');

  if (error || !allSchedules) {
    console.error("Failed to fetch schedules", error);
    return { statusCode: 500 };
  }

  for (const s of allSchedules) {
    // 1. Advance Reminder (Tomorrow)
    if (s.date === tomorrowStr && s.send_advance_reminder) {
      await sendNotification(s, true);
    }

    // 2. Same Day Reminder (Today)
    if (s.date === todayStr && s.send_same_day_reminder) {
      await sendNotification(s, false);
      // Optional: Mark as sent or create a log
      // await supabase.from('inventory_schedules').update({ status: 'sent' }).eq('id', s.id);
    }
  }

  return {
    statusCode: 200,
  };
});
