import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Unauthorized' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // ผู้เรียกต้องเป็น admin เท่านั้น
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await callerClient.auth.getUser();
    if (userError || !user) return json({ error: 'Unauthorized' }, 401);

    const { data: roleRow } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (!roleRow) return json({ error: 'Forbidden: ต้องเป็น admin เท่านั้น' }, 403);

    const { administratorId, email, password } = await req.json();
    if (!administratorId || !email || !password) {
      return json({ error: 'administratorId, email และ password จำเป็นต้องกรอก' }, 400);
    }

    // ตรวจว่า administrator นี้มี account แล้วหรือยัง
    const { data: existing } = await adminClient
      .from('user_roles')
      .select('id')
      .eq('administrator_id', administratorId)
      .eq('role', 'admin')
      .maybeSingle();

    if (existing) return json({ error: 'ผู้บริหารคนนี้มี account อยู่แล้ว' }, 400);

    // สร้าง Supabase auth user
    const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (createError) {
      const msg = createError.message.toLowerCase().includes('already')
        ? 'อีเมลนี้ถูกใช้งานแล้วในระบบ'
        : createError.message;
      return json({ error: msg }, 400);
    }

    // สร้าง user_roles row (role=admin + administrator_id link)
    const { error: roleError } = await adminClient
      .from('user_roles')
      .insert({ user_id: newUser.user.id, role: 'admin', administrator_id: administratorId });

    if (roleError) {
      await adminClient.auth.admin.deleteUser(newUser.user.id);
      console.error('create-admin-account role insert failed:', roleError.message);
      return json({ error: 'สร้าง role ไม่สำเร็จ' }, 500);
    }

    // อัปเดต administrators.email
    const { error: updateErr } = await adminClient.from('administrators').update({ email }).eq('id', administratorId);
    if (updateErr) {
      console.error('create-admin-account email sync failed:', updateErr.message);
    }

    return json({ success: true, userId: newUser.user.id });
  } catch (err: unknown) {
    console.error('create-admin-account error:', err);
    return json({ error: 'internal_error' }, 500);
  }
});
