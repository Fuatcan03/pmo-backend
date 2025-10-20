'use strict';

import { google } from 'googleapis';

export default {
  fetchEmails: async (ctx) => {
    try {
      console.log('🔍 Gmail mailleri çekiliyor...');
      
      // Direkt controller içinde yap, service kullanma
      const settings = await strapi.entityService.findMany('api::gmail-setting.gmail-setting', { 
        populate: '*' 
      });
      
      const setting = Array.isArray(settings) ? settings[0] : settings;

      if (!setting || !setting.refreshToken) {
        ctx.status = 400;
        ctx.body = { error: 'Gmail bağlantısı yapılmamış' };
        return;
      }

      const oAuth2Client = new google.auth.OAuth2(
        process.env.GMAIL_CLIENT_ID,
        process.env.GMAIL_CLIENT_SECRET,
        process.env.GMAIL_REDIRECT_URI
      );

      oAuth2Client.setCredentials({
        access_token: setting.accesToken || '',
        refresh_token: setting.refreshToken,
        expiry_date: setting.expiryDate ? new Date(setting.expiryDate).getTime() : null,
      });

      const gmail = google.gmail({ version: 'v1', auth: oAuth2Client });

      // OKUNMAMIŞ mailleri çek
      const res = await gmail.users.messages.list({ 
        userId: 'me', 
        q: 'is:unread',
        maxResults: 10
      });

      console.log('📊 Okunmamış mail sayısı:', res.data.messages?.length || 0);

      const messages = res.data.messages || [];
      const tickets = [];

      for (const msg of messages) {
        try {
          const messageDetail = await gmail.users.messages.get({ 
            userId: 'me', 
            id: msg.id 
          });

          const headers = messageDetail.data.payload?.headers || [];
          const subject = headers.find((h) => h.name === 'Subject')?.value || 'Konu Yok';
          const from = headers.find((h) => h.name === 'From')?.value || 'Bilinmeyen';
          const body = messageDetail.data.snippet || '';

          // Email çıkar
          const emailMatch = from.match(/<(.+?)>/) || from.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/);
          const customerEmail = emailMatch ? emailMatch[1] || emailMatch[0] : from;

          // Aynı mail var mı kontrol
          const existingTickets = await strapi.entityService.findMany('api::support-ticket.support-ticket', {
            filters: { 
              customerEmail: customerEmail,
              title: subject 
            }
          });

          if (!existingTickets || existingTickets.length === 0) {
            console.log('✅ Yeni ticket:', subject);

            // TYPE HATASINI ÖNLEMEK İÇİN: any kullan
            const ticketData: any = {
              title: subject.substring(0, 100),
              description: body.substring(0, 500),
              customerEmail: customerEmail,
              customerName: from.replace(/<[^>]*>/g, '').trim(),
              statusticket: 'open',
              priority: 'medium',
              ticketNumber: `T-${Date.now()}`,
              category: 'gmail'
            };

            const ticket = await strapi.entityService.create('api::support-ticket.support-ticket', { 
              data: ticketData 
            });
            
            tickets.push(ticket);
          }

          // Maili okundu yap
          await gmail.users.messages.modify({
            userId: 'me',
            id: msg.id,
            requestBody: { removeLabelIds: ['UNREAD'] }
          });

        } catch (error) {
          console.error('Mail hatası:', error);
        }
      }

      ctx.body = { 
        success: true, 
        message: `${tickets.length} yeni ticket oluşturuldu`, 
        totalMails: messages.length, 
        tickets: tickets 
      };

    } catch (error) {
      console.error('Gmail error:', error);
      ctx.status = 500;
      ctx.body = { 
        success: false, 
        error: error.message 
      };
    }
  }
};