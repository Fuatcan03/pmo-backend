export default {
  routes: [
    {
      method: 'GET',
      path: '/gmail-setting/fetch-mails',
      handler: 'gmail-setting.fetchEmails',
      config: { auth: false },
    }
  ]
};