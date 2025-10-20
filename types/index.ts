export interface GmailMessage {
  id: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
  body: string;
  attachments?: any[];
}

export interface EmailResponse {
  success: boolean;
  message: string;
  data?: any;
}

export interface TicketReplyData {
  content: string;
  isInternal: boolean;
  responseType: 'email' | 'internal';
  attachments?: number[];
}

export interface GmailSettings {
  id: number;
  accesToken: string;
  refreshToken: string;
  expiryDate: Date;
}