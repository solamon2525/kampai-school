/**
 * contact.service.ts
 * Supabase queries สำหรับ contact_messages table
 */
import { supabase } from '@/integrations/supabase/client';

export interface ContactMessageInput {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export const contactService = {
  async submit(payload: ContactMessageInput): Promise<void> {
    const { error } = await supabase.from('contact_messages').insert({
      ...payload,
      is_read: false,
    });
    if (error) throw error;
  },
};
