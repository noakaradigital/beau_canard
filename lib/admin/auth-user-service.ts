import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import type { AuthUserManagementData } from "@/lib/admin/auth-user-types";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Pengelolaan akun belum berhasil dimuat.";
}

export async function getAuthenticatedAuthAdmin() {
  const sessionClient = await createSessionClient();
  const { data, error } = await sessionClient.auth.getUser();
  if (error) throw new Error(error.message);
  if (!data.user?.email) throw new Error("Sesi admin tidak ditemukan. Silakan masuk kembali.");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl) throw new Error("NEXT_PUBLIC_SUPABASE_URL belum dikonfigurasi.");
  if (!serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi. Publishable key tidak dapat mengakses Supabase Auth Admin.");
  }

  return {
    admin: createSupabaseClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    }),
    currentUserId: data.user.id,
  };
}

export async function getAuthUserManagementData(): Promise<AuthUserManagementData> {
  let context: Awaited<ReturnType<typeof getAuthenticatedAuthAdmin>>;
  try {
    context = await getAuthenticatedAuthAdmin();
  } catch (error) {
    return {
      authorized: false,
      currentUserId: null,
      users: [],
      total: 0,
      error: errorMessage(error),
    };
  }

  const { data, error } = await context.admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) {
    return {
      authorized: true,
      currentUserId: context.currentUserId,
      users: [],
      total: 0,
      error: error.message,
    };
  }

  return {
    authorized: true,
    currentUserId: context.currentUserId,
    users: data.users.map((user) => ({
      id: user.id,
      email: user.email ?? null,
      created_at: user.created_at,
      last_sign_in_at: user.last_sign_in_at ?? null,
    })),
    total: data.total ?? data.users.length,
    error: null,
  };
}
