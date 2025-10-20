'use strict';

export default {
  async find(ctx) {
    try {
      const entities = await strapi.entityService.findMany('api::support-ticket.support-ticket', {
        populate: {
          assignedUser: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          claimedBy: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          lockedBy: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          assignedBy: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          attachments: true
        },
        sort: { createdAt: 'desc' }
      });

      ctx.body = { data: entities };
    } catch (err) {
      console.error('❌ Error finding tickets:', err);
      ctx.body = { error: err.message };
    }
  },

  async findOne(ctx) {
    try {
      const { id } = ctx.params;
      const entity = await strapi.entityService.findOne('api::support-ticket.support-ticket', id, {
        populate: {
          assignedUser: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          claimedBy: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          lockedBy: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          assignedBy: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          attachments: true
        }
      });

      ctx.body = { data: entity };
    } catch (err) {
      console.error('❌ Error finding ticket:', err);
      ctx.body = { error: err.message };
    }
  },

  async create(ctx) {
    try {
      const { data } = ctx.request.body;
      const ticketCount = await strapi.entityService.count('api::support-ticket.support-ticket');
      const ticketNumber = `TICKET-${String(ticketCount + 1).padStart(6, '0')}`;

      const entity = await strapi.entityService.create('api::support-ticket.support-ticket', {
        data: {
          ...data,
          ticketNumber: data.ticketNumber || ticketNumber,
          publishedAt: new Date(),
        },
        populate: '*',
      });

      console.log('✅ Ticket created:', entity.id);
      ctx.body = { data: entity };
    } catch (err) {
      console.error('❌ Error creating ticket:', err);
      ctx.throw(500, 'Failed to create ticket');
    }
  },

  async update(ctx) {
    try {
      const { id } = ctx.params;
      const { data } = ctx.request.body;

      const entity = await strapi.entityService.update('api::support-ticket.support-ticket', id, {
        data: { ...data, updatedAt: new Date() },
        populate: {
          assignedUser: { fields: ['id', 'username', 'email'] },
          claimedBy: { fields: ['id', 'username', 'email'] },
          lockedBy: { fields: ['id', 'username', 'email'] },
          attachments: true
        }
      });

      console.log('✅ Ticket updated:', id);
      ctx.body = { data: entity };
    } catch (err) {
      console.error('❌ Error updating ticket:', err);
      ctx.throw(500, 'Failed to update ticket');
    }
  },

  // ✅ ÜZERINE ALMA
  async claim(ctx) {
    try {
      const { id } = ctx.params;
      const { userId } = ctx.request.body;

      if (!userId) {
        return ctx.badRequest('Kullanıcı ID gerekli');
      }

      console.log('🔵 Claim request - Ticket:', id, 'User:', userId);

      // Ticket'ı kontrol et
      const ticket: any = await strapi.entityService.findOne('api::support-ticket.support-ticket', id, {
        populate: ['claimedBy', 'lockedBy', 'assignedUser']
      });

      if (!ticket) {
        return ctx.notFound('Ticket bulunamadı');
      }

      // Eğer başkası üzerine almışsa
      if (ticket.claimedBy && ticket.claimedBy.id !== userId) {
        return ctx.badRequest('Bu ticket zaten başkası tarafından üzerine alınmış');
      }

      // Ticket'ı güncelle
      const updatedTicket = await strapi.entityService.update('api::support-ticket.support-ticket', id, {
        data: {
          claimedBy: userId,
          claimedAt: new Date(),
          assignedUser: userId,
          statusticket: ticket.statusticket === 'open' ? 'in_progress' : ticket.statusticket,
          isLocked: true,
          lockedBy: userId,
          lockedAt: new Date()
        },
        populate: {
          claimedBy: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          assignedUser: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          lockedBy: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          attachments: true
        }
      });

      console.log('✅ Ticket claimed by user:', userId);
      ctx.body = { 
        data: updatedTicket, 
        message: 'Ticket başarıyla üzerinize alındı' 
      };
    } catch (err) {
      console.error('❌ Error claiming ticket:', err);
      ctx.throw(500, 'Ticket üzerine alınamadı');
    }
  },

  // ✅ ATAMA (Admin/Manager)
  async assign(ctx) {
    try {
      const { id } = ctx.params;
      const { userId, assignerId } = ctx.request.body;

      if (!userId || !assignerId) {
        return ctx.badRequest('Kullanıcı ID ve atayan ID gerekli');
      }

      console.log('🔵 Assign - Ticket:', id, 'To:', userId, 'By:', assignerId);

      // Atayan kişinin yetkisini kontrol et
      const assigner: any = await strapi.entityService.findOne('plugin::users-permissions.user', assignerId, {
        populate: ['role']
      });

      const allowedRoles = ['Admin', 'Manager', 'Team Leader'];
      if (assigner && assigner.role && !allowedRoles.includes(assigner.role.name)) {
        return ctx.forbidden('Bu işlem için yetkiniz yok');
      }

      const updatedTicket = await strapi.entityService.update('api::support-ticket.support-ticket', id, {
        data: {
          assignedUser: userId,
          assignedBy: assignerId,
          claimedBy: userId,
          claimedAt: new Date(),
          isLocked: true,
          lockedBy: userId,
          lockedAt: new Date(),
          statusticket: 'in_progress',
        },
        populate: {
          assignedUser: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          assignedBy: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          claimedBy: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          lockedBy: { fields: ['id', 'username', 'email', 'firstName', 'lastName'] },
          attachments: true
        },
      });

      console.log('✅ Ticket assigned to:', userId, 'by:', assignerId);
      ctx.body = {
        data: updatedTicket,
        message: 'Ticket başarıyla atandı'
      };
    } catch (err) {
      console.error('❌ Error assigning ticket:', err);
      ctx.throw(500, 'Ticket atanamadı');
    }
  },

  // ✅ KİLİT AÇMA
  async unlock(ctx) {
    try {
      const { id } = ctx.params;
      const { userId } = ctx.request.body;

      if (!userId) {
        return ctx.badRequest('Kullanıcı ID gerekli');
      }

      const ticket: any = await strapi.entityService.findOne('api::support-ticket.support-ticket', id, {
        populate: ['lockedBy']
      });

      if (!ticket) {
        return ctx.notFound('Ticket bulunamadı');
      }

      // Kullanıcının rolünü kontrol et
      const user: any = await strapi.entityService.findOne('plugin::users-permissions.user', userId, {
        populate: ['role']
      });

      const allowedRoles = ['Admin', 'Manager'];
      const isOwner = ticket.lockedBy?.id === userId;

      if (!isOwner && user?.role && !allowedRoles.includes(user.role.name)) {
        return ctx.forbidden('Bu ticket\'ı kilidini açma yetkiniz yok');
      }

      const updatedTicket = await strapi.entityService.update('api::support-ticket.support-ticket', id, {
        data: {
          isLocked: false,
          lockedBy: null,
          lockedAt: null,
        },
        populate: '*',
      });

      console.log('✅ Ticket unlocked by:', userId);
      ctx.body = {
        data: updatedTicket,
        message: 'Ticket kilidi kaldırıldı'
      };
    } catch (err) {
      console.error('❌ Error unlocking ticket:', err);
      ctx.throw(500, 'Ticket kilidi kaldırılamadı');
    }
  },

  // ✅ ÇÖZÜLDÜ YAPMA
  async resolve(ctx) {
    try {
      const { id } = ctx.params;

      const updatedTicket = await strapi.entityService.update('api::support-ticket.support-ticket', id, {
        data: { 
          statusticket: 'resolved', 
          resolvedAt: new Date(), 
          isLocked: false, 
          lockedBy: null, 
          lockedAt: null 
        },
        populate: '*'
      });

      console.log('✅ Ticket resolved:', id);
      ctx.body = { 
        data: updatedTicket, 
        message: 'Ticket başarıyla çözüldü' 
      };
    } catch (err) {
      console.error('❌ Error resolving ticket:', err);
      ctx.throw(500, 'Ticket çözülemedi');
    }
  }
};