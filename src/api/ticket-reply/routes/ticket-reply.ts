export default {
  routes: [
    {
      method: 'POST',
      path: '/ticket-replies',
      handler: 'ticket-reply.create',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'GET',
      path: '/ticket-replies',
      handler: 'ticket-reply.find',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'GET',
      path: '/ticket-replies/:id',
      handler: 'ticket-reply.findOne',
      config: {
        policies: [],
        middlewares: [],
      },
    },
  ],
};