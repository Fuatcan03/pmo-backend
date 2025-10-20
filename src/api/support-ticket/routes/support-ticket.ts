'use strict';

module.exports = {
  routes: [
    { 
      method: 'GET', 
      path: '/support-tickets', 
      handler: 'support-ticket.find', 
      config: { auth: false, policies: [], middlewares: [] } 
    },
    { 
      method: 'GET', 
      path: '/support-tickets/:id', 
      handler: 'support-ticket.findOne', 
      config: { auth: false, policies: [], middlewares: [] } 
    },
    { 
      method: 'PUT', 
      path: '/support-tickets/:id', 
      handler: 'support-ticket.update', 
      config: { auth: false, policies: [], middlewares: [] } 
    },
    { 
      method: 'POST', 
      path: '/support-tickets', 
      handler: 'support-ticket.create', 
      config: { auth: false, policies: [], middlewares: [] } 
    },
    { 
      method: 'POST', 
      path: '/support-tickets/:id/claim', 
      handler: 'support-ticket.claim', 
      config: { auth: false, policies: [], middlewares: [] } 
    },
    { 
      method: 'POST', 
      path: '/support-tickets/:id/assign', 
      handler: 'support-ticket.assign', 
      config: { auth: false, policies: [], middlewares: [] } 
    },
    { 
      method: 'POST', 
      path: '/support-tickets/:id/unlock', 
      handler: 'support-ticket.unlock', 
      config: { auth: false, policies: [], middlewares: [] } 
    },
    { 
      method: 'POST', 
      path: '/support-tickets/:id/resolve', 
      handler: 'support-ticket.resolve', 
      config: { auth: false, policies: [], middlewares: [] } 
    }
  ]
};