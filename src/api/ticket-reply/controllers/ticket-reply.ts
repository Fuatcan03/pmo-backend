/**
 * ticket-reply controller
 */

import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::ticket-reply.ticket-reply', ({ strapi }) => ({
  async create(ctx) {
    try {
      console.log('🔵 Creating ticket reply with data:', ctx.request.body);
      
      const { data } = ctx.request.body;
      
      // Validate required fields
      if (!data || !data.ticket || !data.content) {
        return ctx.badRequest('Ticket ID and content are required');
      }

      // Ticket'ı bul
      const ticket = await strapi.entityService.findOne('api::support-ticket.support-ticket', data.ticket, {
        populate: '*'
      });
      
      if (!ticket) {
        return ctx.notFound('Ticket not found');
      }

      console.log('🎫 Found ticket:', ticket.id, ticket.title, 'Email:', ticket.customerEmail);

      // Create the reply
      const reply = await strapi.entityService.create('api::ticket-reply.ticket-reply', {
        data: {
          ...data,
          publishedAt: new Date(),
        },
        populate: ['ticket', 'attachments'],
      });

      console.log('✅ Reply created successfully:', reply.id);

      // 🔴 GMAIL İLE EMAIL GÖNDERME - responseType 'resolution' için de çalışacak
      const shouldSendEmail = !data.isInternal && (data.responseType === 'comment' || data.responseType === 'resolution');
      
      console.log('📧 Email check - shouldSendEmail:', shouldSendEmail, 'responseType:', data.responseType, 'isInternal:', data.isInternal);

      if (shouldSendEmail) {
        try {
          console.log('🚀 Attempting to send email...');
          
          // Gmail servisini al - gmail klasöründen (mail gönderme için)
          const gmailService = strapi.service('api::gmail.gmail');
          
          if (!gmailService) {
            console.error('❌ CRITICAL: Gmail service not found!');
            console.log('Available services:', Object.keys(strapi.services || {}));
          } else {
            console.log('✅ Gmail service found, preparing email...');
            
            // Email içeriği
            const emailSubject = `Yanıt: ${ticket.title} (#${ticket.ticketNumber})`;
            const emailBody = `Merhaba ${ticket.customerName || 'Değerli Müşterimiz'},

Destek talebinize yanıt verildi:

${data.content}

Ticket: ${ticket.title}
Ticket No: ${ticket.ticketNumber}
Durum: ${data.responseType === 'resolution' ? 'Çözüldü' : 'Devam Ediyor'}

Saygılarımızla,
Destek Ekibi`;
            
            console.log('📧 Sending to:', ticket.customerEmail);
            console.log('📧 Subject:', emailSubject);
            
            // Email gönder
            const emailResult = await gmailService.sendReply(
              ticket.customerEmail,
              emailSubject,
              emailBody,
              null
            );
            
            console.log('✅ Email sent! Result:', emailResult ? 'Success' : 'Failed');
          }
          
        } catch (emailError) {
          console.error('❌ ERROR sending email:', emailError);
          console.error('Error stack:', emailError.stack);
        }
      } else {
        console.log('⏭️ Skipping email (internal note or not a reply)');
      }

      // Update ticket status
      let newStatus = ticket.statusticket;
      
      if (data.responseType === 'comment' && !data.isInternal) {
        newStatus = 'in_progress';
      } else if (data.responseType === 'resolution') {
        newStatus = 'resolved';
      }

      let updatedTicket = ticket;
      if (newStatus !== ticket.statusticket) {
        updatedTicket = await strapi.entityService.update('api::support-ticket.support-ticket', data.ticket, {
          data: { 
            statusticket: newStatus,
            updatedAt: new Date()
          }
        });
        console.log('🔄 Ticket status updated to:', newStatus);
      }

      return { 
        data: {
          ...reply,
          ticket: updatedTicket
        } 
      };
    } catch (error) {
      console.error('❌ FATAL Error creating ticket reply:', error);
      console.error('Error stack:', error.stack);
      return ctx.internalServerError('Failed to create ticket reply');
    }
  },

  async find(ctx) {
    try {
      const { query } = ctx;

      const replies = await strapi.entityService.findMany('api::ticket-reply.ticket-reply', {
        ...query,
        populate: ['ticket', 'attachments'],
        sort: { createdAt: 'desc' },
      });

      return { data: replies };
    } catch (error) {
      console.error('Error fetching ticket replies:', error);
      return ctx.internalServerError('Failed to fetch ticket replies');
    }
  },

  async findOne(ctx) {
    try {
      const { id } = ctx.params;
      const { query } = ctx;

      const reply = await strapi.entityService.findOne('api::ticket-reply.ticket-reply', id, {
        ...query,
        populate: ['ticket', 'attachments'],
      });

      if (!reply) {
        return ctx.notFound('Reply not found');
      }

      return { data: reply };
    } catch (error) {
      console.error('Error fetching ticket reply:', error);
      return ctx.internalServerError('Failed to fetch ticket reply');
    }
  },
}));