'use strict';

import { google } from 'googleapis';

/**
 * Gmail service - MAIL GÖNDERME İÇİN
 */

export default () => ({
  async getAuthClient() {
    try {
      console.log('🔑 Getting Gmail auth client...');
      
      const gmailSettings = await strapi.entityService.findMany('api::gmail-setting.gmail-setting');
      
      if (!gmailSettings || gmailSettings.length === 0) {
        throw new Error('Gmail settings not found');
      }

      const settings = gmailSettings[0];
      
      if (!settings.refreshToken) {
        throw new Error('Gmail refresh token not found - please reconnect Gmail');
      }

      console.log('✅ Gmail settings found, creating OAuth client...');

      const oauth2Client = new google.auth.OAuth2(
        process.env.GMAIL_CLIENT_ID,
        process.env.GMAIL_CLIENT_SECRET,
        process.env.GMAIL_REDIRECT_URI
      );

      oauth2Client.setCredentials({
        access_token: settings.accesToken,
        refresh_token: settings.refreshToken,
        expiry_date: settings.expiryDate ? new Date(settings.expiryDate).getTime() : null
      });

      console.log('✅ OAuth client created');

      return { oauth2Client, settings };
    } catch (error) {
      console.error('❌ getAuthClient error:', error);
      throw error;
    }
  },

  async refreshTokenIfNeeded(auth: any, settings: any) {
    const now = Date.now();
    const expiryTime = settings.expiryDate ? new Date(settings.expiryDate).getTime() : 0;

    if (now >= expiryTime) {
      try {
        console.log('🔄 Token expired, refreshing...');
        
        // refreshAccessToken() direkt credentials döndürür
        const response = await auth.refreshAccessToken();
        console.log('🔄 Refresh response:', response ? 'OK' : 'Empty');
        
        // Credentials'ı al
        const credentials = auth.credentials;
        console.log('🔄 New credentials:', {
          hasAccessToken: !!credentials.access_token,
          hasRefreshToken: !!credentials.refresh_token,
          expiryDate: credentials.expiry_date
        });
        
        if (!credentials.access_token) {
          throw new Error('Failed to get new access token');
        }
        
        // Database'i güncelle
        await strapi.entityService.update('api::gmail-setting.gmail-setting', settings.id, {
          data: {
            accesToken: credentials.access_token,
            refreshToken: credentials.refresh_token || settings.refreshToken,
            expiryDate: new Date(credentials.expiry_date || Date.now() + 3600 * 1000)
          }
        });

        console.log('✅ Token refreshed and saved successfully');
        return true;
      } catch (error) {
        console.error('❌ Error refreshing token:', error);
        console.error('❌ Current settings:', {
          hasAccessToken: !!settings.accesToken,
          hasRefreshToken: !!settings.refreshToken,
          expiryDate: settings.expiryDate
        });
        throw error;
      }
    } else {
      const timeLeft = Math.floor((expiryTime - now) / 1000 / 60);
      console.log(`✅ Token still valid (${timeLeft} minutes left)`);
    }
    return false;
  },

  async sendReply(to: string, subject: string, body: string, inReplyTo: string | null = null) {
    try {
      console.log('📧 ===================================');
      console.log('📧 GMAIL API: Starting email send');
      console.log('📧 To:', to);
      console.log('📧 Subject:', subject);
      console.log('📧 Body preview:', body.substring(0, 100) + '...');
      console.log('📧 ===================================');
      
      const { oauth2Client, settings } = await this.getAuthClient();
      await this.refreshTokenIfNeeded(oauth2Client, settings);
      
      console.log('📧 Creating Gmail API client...');
      const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
      
      console.log('📧 Creating email message...');
      const message = this.createEmailBody(to, subject, body, inReplyTo);
      
      console.log('📧 Encoded message length:', message.length);
      console.log('📧 Sending email via Gmail API...');
      
      const response = await gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: message
        }
      });

      console.log('✅ ===================================');
      console.log('✅ GMAIL API: Email sent successfully!');
      console.log('✅ Message ID:', response.data.id);
      console.log('✅ Thread ID:', response.data.threadId);
      console.log('✅ Label IDs:', response.data.labelIds);
      console.log('✅ ===================================');
      
      return response.data;
    } catch (error: any) {
      console.error('❌ ===================================');
      console.error('❌ GMAIL API: Error sending email');
      console.error('❌ Error message:', error.message);
      
      if (error.response) {
        console.error('❌ Response status:', error.response.status);
        console.error('❌ Response statusText:', error.response.statusText);
        console.error('❌ Response data:', JSON.stringify(error.response.data, null, 2));
      }
      
      if (error.code) {
        console.error('❌ Error code:', error.code);
      }
      
      console.error('❌ Full error:', error);
      console.error('❌ Stack:', error.stack);
      console.error('❌ ===================================');
      
      throw error;
    }
  },

  createEmailBody(to: string, subject: string, body: string, inReplyTo: string | null): string {
    console.log('📧 Creating email body...');
    
    const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
    const messageParts = [
      `To: ${to}`,
      'Content-Type: text/html; charset=utf-8',
      'MIME-Version: 1.0',
      `Subject: ${utf8Subject}`,
    ];

    if (inReplyTo) {
      messageParts.push(`In-Reply-To: ${inReplyTo}`);
      messageParts.push(`References: ${inReplyTo}`);
    }

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #2563eb; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0;">Destek Talebi Yanıtı</h1>
        </div>
        <div style="background: #f9fafb; padding: 20px; border-radius: 0 0 8px 8px;">
          <div style="background: white; padding: 15px; border-left: 4px solid #2563eb; margin: 15px 0;">
            ${body.replace(/\n/g, '<br>')}
          </div>
          <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280;">
            <p>Saygılarımızla,<br><strong>Destek Ekibi</strong></p>
          </div>
        </div>
      </div>
    `;

    messageParts.push('', htmlBody);

    const message = messageParts.join('\n');
    
    const encodedMessage = Buffer.from(message)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    
    console.log('✅ Email body created and encoded');
    
    return encodedMessage;
  }
});