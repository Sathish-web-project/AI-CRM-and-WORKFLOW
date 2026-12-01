import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';

const LOCAL_DB_DIR = path.join(process.cwd(), '.local-db');

function readJsonFile<T>(fileName: string, fallback: T): T {
  try {
    const filePath = path.join(LOCAL_DB_DIR, fileName);
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
}

export interface MeetingEmailResult {
  sent: boolean;
  reason?: 'NO_RECIPIENTS' | 'SMTP_NOT_CONFIGURED' | 'SMTP_SEND_FAILED';
  error?: string;
  recipients: string[];
  from?: string;
  messageId?: string;
  subject: string;
  textBody: string;
  gmailComposeUrl: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function extractValidEmails(participants: unknown): string[] {
  const rawList: string[] = [];
  if (Array.isArray(participants)) {
    for (const item of participants) {
      if (typeof item === 'string') {
        rawList.push(...item.split(/[,;\n]/));
      } else if (item && typeof item === 'object' && 'email' in item) {
        rawList.push(String((item as any).email || ''));
      }
    }
  } else if (typeof participants === 'string') {
    rawList.push(...participants.split(/[,;\n]/));
  }

  const seen = new Set<string>();
  const valid: string[] = [];
  for (const candidate of rawList) {
    const trimmed = candidate.trim();
    const match = trimmed.match(/<([^>]+)>/);
    const email = (match ? match[1] : trimmed).trim().toLowerCase();
    if (EMAIL_REGEX.test(email) && !seen.has(email)) {
      seen.add(email);
      valid.push(email);
    }
  }
  return valid;
}

function formatReadableTime(t?: string): string {
  if (!t) return '';
  const [hStr, mStr] = String(t).split(':');
  const h = Number(hStr);
  if (Number.isNaN(h)) return String(t);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${(mStr || '00').slice(0, 2)} ${suffix}`;
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function resolveSmtpConfig(organizationId?: string): SmtpConfig | null {
  const companyStore = readJsonFile<Record<string, any>>('company_settings.json', {});
  const companyInfo =
    (organizationId && companyStore[organizationId]) ||
    Object.values(companyStore)[0] ||
    {};
  const fromName = String(companyInfo?.companyName || 'NEXORA CRM').trim() || 'NEXORA CRM';

  const integrationsStore = readJsonFile<Record<string, any>>('integrations_settings.json', {});
  const orgInt =
    (organizationId && integrationsStore[organizationId]) ||
    integrationsStore['default_org'] ||
    Object.values(integrationsStore).find((o: any) => o?.['smtp-email']?.config?.senderEmail) ||
    {};

  const smtpEntry = orgInt?.['smtp-email'];
  const cfg = smtpEntry?.config || {};

  if (cfg.senderEmail && cfg.appPassword) {
    const host = String(cfg.smtpHost || 'smtp.gmail.com').trim();
    const port = Number(cfg.smtpPort || 587) || 587;
    return {
      host,
      port,
      secure: port === 465,
      user: String(cfg.senderEmail).trim(),
      pass: String(cfg.appPassword).replace(/\s+/g, ''),
      fromName,
    };
  }

  const envUser = process.env.SMTP_USER || process.env.GMAIL_USER || '';
  const envPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '';
  if (envUser && envPass) {
    const host = String(process.env.SMTP_HOST || 'smtp.gmail.com').trim();
    const port = Number(process.env.SMTP_PORT || 587) || 587;
    return {
      host,
      port,
      secure: port === 465,
      user: envUser.trim(),
      pass: envPass.replace(/\s+/g, ''),
      fromName,
    };
  }

  return null;
}

export async function verifySmtpConnection(cfg: {
  smtpHost?: string;
  smtpPort?: string | number;
  senderEmail?: string;
  appPassword?: string;
}): Promise<{ ok: boolean; message: string }> {
  const host = String(cfg.smtpHost || 'smtp.gmail.com').trim();
  const port = Number(cfg.smtpPort || 587) || 587;
  const user = String(cfg.senderEmail || '').trim();
  const pass = String(cfg.appPassword || '').replace(/\s+/g, '');

  if (!user || !pass) {
    return { ok: false, message: 'Sender Email and App Password are required.' };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    await transporter.verify();
    return { ok: true, message: `SMTP connection verified for ${user} (${host}:${port}).` };
  } catch (err: any) {
    return {
      ok: false,
      message: `SMTP verification failed: ${err?.message || 'Unable to authenticate with mail server'}`,
    };
  }
}

export function buildMeetingEmailContent(meeting: Record<string, any>, recipients: string[], companyName = 'NEXORA CRM') {
  const title = String(meeting.title || 'Scheduled Meeting').trim();
  const meetingType = String(meeting.meetingType || meeting.type || 'Client Meeting');
  const meetingDate = String(meeting.meetingDate || meeting.date || '-');
  const startTime = formatReadableTime(meeting.startTime || meeting.time);
  const endTime = formatReadableTime(meeting.endTime);
  const timeRange = startTime ? (endTime ? `${startTime} – ${endTime}` : startTime) : 'TBD';
  const mode = String(meeting.meetingMode || 'Online');
  const meetingLink = String(meeting.meetingLink || '').trim();
  const relatedClient = String(meeting.relatedClient || meeting.company || '').trim();
  const relatedLead = String(meeting.relatedLead || '').trim();
  const assignedEmployee = String(meeting.assignedEmployee || 'Team Member').trim();
  const reminder = String(meeting.reminder || '30 min');
  const status = String(meeting.status || 'Scheduled');
  const agenda = String(meeting.agenda || '').trim();
  const participantsList = Array.isArray(meeting.participants)
    ? meeting.participants.join(', ')
    : String(meeting.participants || '');

  const subject = `Meeting Invitation: ${title} (${meetingDate}${startTime ? ` at ${startTime}` : ''})`;

  const lines = [
    `Hello,`,
    ``,
    `You have been invited to a meeting scheduled via ${companyName}. Here are the complete meeting details:`,
    ``,
    `Meeting Title: ${title}`,
    `Meeting Type: ${meetingType}`,
    `Status: ${status}`,
    `Date: ${meetingDate}`,
    `Time: ${timeRange}`,
    `Mode: ${mode}`,
    ...(meetingLink ? [`Meeting Link: ${meetingLink}`] : []),
    ...(relatedClient ? [`Client: ${relatedClient}`] : []),
    ...(relatedLead ? [`Lead: ${relatedLead}`] : []),
    `Assigned Host / Employee: ${assignedEmployee}`,
    `Reminder: ${reminder} before start`,
    ...(participantsList ? [`Participants: ${participantsList}`] : []),
    ``,
    ...(agenda ? [`Agenda / Description:\n${agenda}`, ``] : []),
    `Best regards,`,
    `${assignedEmployee}`,
    `${companyName}`,
  ];
  const textBody = lines.join('\n');

  const htmlBody = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #f8fafc; padding: 28px 16px; color: #0f172a;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.06);">
      <div style="background: linear-gradient(135deg, #4f46e5, #7c3aed); padding: 22px 26px; color: #ffffff;">
        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.9; font-weight: 700;">${escapeHtml(companyName)} · Meeting Scheduled</div>
        <h1 style="margin: 6px 0 0; font-size: 20px; font-weight: 700;">${escapeHtml(title)}</h1>
      </div>
      <div style="padding: 24px 26px;">
        <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #334155;">
          Hello,<br/>
          You have a meeting scheduled with <strong>${escapeHtml(assignedEmployee)}</strong>. Complete details are below:
        </p>

        <table style="width: 100%; border-collapse: collapse; font-size: 13.5px; background: #f8fafc; border-radius: 10px; overflow: hidden;">
          <tr><td style="padding: 10px 14px; color: #64748b; width: 38%; border-bottom: 1px solid #e2e8f0;">Meeting Type</td><td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e2e8f0;">${escapeHtml(meetingType)}</td></tr>
          <tr><td style="padding: 10px 14px; color: #64748b; border-bottom: 1px solid #e2e8f0;">Date</td><td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e2e8f0;">${escapeHtml(meetingDate)}</td></tr>
          <tr><td style="padding: 10px 14px; color: #64748b; border-bottom: 1px solid #e2e8f0;">Time</td><td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e2e8f0;">${escapeHtml(timeRange)}</td></tr>
          <tr><td style="padding: 10px 14px; color: #64748b; border-bottom: 1px solid #e2e8f0;">Mode</td><td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e2e8f0;">${escapeHtml(mode)}</td></tr>
          ${meetingLink ? `<tr><td style="padding: 10px 14px; color: #64748b; border-bottom: 1px solid #e2e8f0;">Meeting Link</td><td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e2e8f0;"><a href="${escapeHtml(meetingLink)}" style="color: #4f46e5; text-decoration: none;">${escapeHtml(meetingLink)}</a></td></tr>` : ''}
          ${relatedClient ? `<tr><td style="padding: 10px 14px; color: #64748b; border-bottom: 1px solid #e2e8f0;">Client</td><td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e2e8f0;">${escapeHtml(relatedClient)}</td></tr>` : ''}
          ${relatedLead ? `<tr><td style="padding: 10px 14px; color: #64748b; border-bottom: 1px solid #e2e8f0;">Lead</td><td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e2e8f0;">${escapeHtml(relatedLead)}</td></tr>` : ''}
          <tr><td style="padding: 10px 14px; color: #64748b; border-bottom: 1px solid #e2e8f0;">Assigned To</td><td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e2e8f0;">${escapeHtml(assignedEmployee)}</td></tr>
          <tr><td style="padding: 10px 14px; color: #64748b; border-bottom: 1px solid #e2e8f0;">Status</td><td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e2e8f0;">${escapeHtml(status)}</td></tr>
          <tr><td style="padding: 10px 14px; color: #64748b;">Reminder</td><td style="padding: 10px 14px; font-weight: 600;">${escapeHtml(reminder)} before start</td></tr>
        </table>

        ${agenda ? `
          <div style="margin-top: 18px; padding: 14px; background: #f8fafc; border-left: 3px solid #6366f1; border-radius: 6px;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; margin-bottom: 6px;">Agenda</div>
            <div style="font-size: 13.5px; color: #1e293b; white-space: pre-wrap; line-height: 1.5;">${escapeHtml(agenda)}</div>
          </div>
        ` : ''}

        ${meetingLink ? `
          <div style="margin-top: 22px; text-align: center;">
            <a href="${escapeHtml(meetingLink)}" style="display: inline-block; padding: 12px 24px; background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; border-radius: 10px;">
              Join Meeting
            </a>
          </div>
        ` : ''}
      </div>
      <div style="padding: 14px 26px; background: #f1f5f9; font-size: 12px; color: #64748b; text-align: center;">
        Sent by ${escapeHtml(assignedEmployee)} via ${escapeHtml(companyName)}
      </div>
    </div>
  </div>`;

  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    recipients.join(',')
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(textBody)}`;

  return { subject, textBody, htmlBody, gmailComposeUrl };
}

export async function sendMeetingEmail(
  meeting: Record<string, any>,
  organizationId?: string
): Promise<MeetingEmailResult> {
  const recipients = extractValidEmails(meeting.participants);
  const smtp = resolveSmtpConfig(organizationId);
  const content = buildMeetingEmailContent(meeting, recipients, smtp?.fromName || 'NEXORA CRM');

  if (recipients.length === 0) {
    return {
      sent: false,
      reason: 'NO_RECIPIENTS',
      recipients: [],
      ...content,
    };
  }

  if (!smtp) {
    return {
      sent: false,
      reason: 'SMTP_NOT_CONFIGURED',
      recipients,
      ...content,
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    });

    const info = await transporter.sendMail({
      from: `"${smtp.fromName}" <${smtp.user}>`,
      to: recipients.join(', '),
      subject: content.subject,
      text: content.textBody,
      html: content.htmlBody,
    });

    return {
      sent: true,
      recipients,
      from: smtp.user,
      messageId: info.messageId,
      ...content,
    };
  } catch (err: any) {
    return {
      sent: false,
      reason: 'SMTP_SEND_FAILED',
      error: err?.message || 'Failed to send email via SMTP',
      recipients,
      from: smtp.user,
      ...content,
    };
  }
}
