// src/api/gmail/routes/gmail.ts
import { factories } from '@strapi/strapi';

export default [
  {
    method: 'POST',
    path: '/check-now',
    handler: 'api::gmail.gmail.checkEmailsNow', // controller path
    config: {
      auth: false,
    },
  },
];
