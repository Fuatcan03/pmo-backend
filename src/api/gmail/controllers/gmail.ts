import { google } from 'googleapis';
import { Context } from 'koa';

export const checkEmailsNow = async (ctx: Context, strapi: any) => {
  try {
    const settings = await strapi.db.query('api::gmail-setting.gmail-setting').findOne({});
    if (!settings) return ctx.throw(400, 'Gmail ayarları eksik');

    const oAuth2Client = new google.auth.OAuth2(
      process.env.NEXT_PUBLIC_GMAIL_CLIENT_ID,
      process.env.GMAIL_CLIENT_SECRET,
      process.env.NEXT_PUBLIC_GMAIL_REDIRECT_URI
    );

    oAuth2Client.setCredentials({
      access_token: settings.accesToken,
      refresh_token: settings.refreshToken,
      expiry_date: settings.expiryDate ? new Date(settings.expiryDate).getTime() : undefined,
    });

    const gmail = google.gmail({ version: 'v1', auth: oAuth2Client });

    const res = await gmail.users.messages.list({ userId: 'me', q: 'is:unread', maxResults: 10 });
    const messages = res.data.messages || [];

    let createdTickets = 0;

    for (const msg of messages) {
      const fullMsg = await gmail.users.messages.get({ userId: 'me', id: msg.id! });
      const headers = fullMsg.data.payload?.headers || [];

      const subject = headers.find(h => h.name === 'Subject')?.value || '(No Subject)';
      const from = headers.find(h => h.name === 'From')?.value || 'unknown';

      // Body decode
      let body = '';
      const parts = fullMsg.data.payload?.parts || [];
      if (parts.length) {
        const part = parts.find(p => p.mimeType === 'text/plain') || parts[0];
        const buff = Buffer.from(part.body?.data || '', 'base64');
        body = buff.toString('utf-8');
      } else {
        body = fullMsg.data.snippet || '';
      }

      await strapi.entityService.create('api::support-ticket.support-ticket', {
        data: {
          ticketNumber: `T-${Date.now()}`,
          title: subject,
          description: body,
          statusticket: 'open',
          priority: 'medium',
          customerEmail: from,
          category: 'other',
        },
      });

      createdTickets++;
    }

    ctx.body = { processed: createdTickets };
  } catch (err) {
    console.error(err);
    ctx.throw(500, 'Mail kontrolü sırasında hata oluştu');
  }
};

export default { checkEmailsNow };
