
/**
 * محرك التنبيهات المحدث:
 * يقوم بفحص الجداول واحترام خيارات sendAdvanceReminder و sendSameDayReminder
 */

const cron = require('node-cron');
const nodemailer = require('nodemailer');
const twilio = require('twilio');

const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;
const TWILIO_SID = process.env.TWILIO_SID;
const TWILIO_TOKEN = process.env.TWILIO_TOKEN;
const TWILIO_WHATSAPP_NUMBER = 'whatsapp:+14155238886';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: EMAIL_USER, pass: EMAIL_PASS }
});

const client = twilio(TWILIO_SID, TWILIO_TOKEN);

async function triggerNotification(schedule, isAdvanceReminder = false) {
  const timeLabel = isAdvanceReminder ? "تذكير مبكر (غداً)" : "تذكير نهائي (اليوم - 12م)";
  const fullMessage = `${timeLabel}: ${schedule.message}`;

  if ((schedule.type === 'WhatsApp' || schedule.type === 'Both') && schedule.staffPhone) {
    try {
      await client.messages.create({
        from: TWILIO_WHATSAPP_NUMBER,
        to: `whatsapp:${schedule.staffPhone}`,
        body: fullMessage
      });
    } catch (err) { console.error('WhatsApp Error:', err); }
  }

  if ((schedule.type === 'Email' || schedule.type === 'Both') && schedule.staffEmail) {
    try {
      await transporter.sendMail({
        from: `"LabFreeze System" <${EMAIL_USER}>`,
        to: schedule.staffEmail,
        subject: `تنبيه جرد الثلاجة - ${schedule.date}`,
        text: fullMessage
      });
    } catch (err) { console.error('Email Error:', err); }
  }
}

async function checkAndSendSchedules() {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  // افترض جلب البيانات من السحابة هنا
  // const allSchedules = await db.schedules.find({ status: 'pending' });

  // 1. تنبيه 24 ساعة قبل الموعد (يتم الإرسال عادة الساعة 12 ظهراً قبل الموعد بيوم)
  if (now.getHours() === 12) {
    const advanceSchedules = allSchedules.filter(s => s.date === tomorrowStr && s.sendAdvanceReminder);
    for (const s of advanceSchedules) {
      await triggerNotification(s, true);
    }
  }

  // 2. تنبيه نفس اليوم الساعة 12:00 م
  if (now.getHours() === 12) {
    const sameDaySchedules = allSchedules.filter(s => s.date === todayStr && s.sendSameDayReminder);
    for (const s of sameDaySchedules) {
      await triggerNotification(s, false);
      // تحديث الحالة بعد الإرسال النهائي
      // await db.schedules.update(s.id, { status: 'sent' });
    }
  }
}

cron.schedule('0 * * * *', () => {
  console.log('Running timing-aware notification check...');
  checkAndSendSchedules();
});

module.exports = { triggerNotification };
