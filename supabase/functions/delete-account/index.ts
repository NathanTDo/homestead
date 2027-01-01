// Supabase Edge Function (Deno): permanently deletes the signed-in user's account and data.
//
// Request:  POST (no body) with the signed-in user's JWT.
// The user id comes only from the verified JWT, never from the request.
import { createClient } from 'npm:@supabase/supabase-js@2';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const authorization = req.headers.get('Authorization');
  if (!authorization) return json({ error: 'unauthenticated' }, 401);

  const url = Deno.env.get('SUPABASE_URL')!;
  const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user) return json({ error: 'unauthenticated' }, 401);

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  // Safe to retry: if the auth delete fails, the data step does nothing the second time.
  const { error: dataError } = await admin.rpc('delete_user_data', { p_user: data.user.id });
  if (dataError) return json({ error: 'server_error' }, 500);
  const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id);
  if (deleteError) return json({ error: 'server_error' }, 500);
  return json({ deleted: true });
});
