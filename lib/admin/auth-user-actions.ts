"use server";

import { revalidatePath } from "next/cache";
import {
  getAuthUserManagementData,
  getAuthenticatedAuthAdmin,
} from "@/lib/admin/auth-user-service";

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Aksi akun belum berhasil diproses.";
}

export async function listAuthUsersAction() {
  return getAuthUserManagementData();
}

export async function createAuthUserAction(formData: FormData) {
  try {
    const { admin } = await getAuthenticatedAuthAdmin();
    const email = formValue(formData, "email").toLowerCase();
    const password = String(formData.get("password") ?? "");
    if (!validEmail(email)) return { error: "Alamat email tidak valid." };
    if (password.length < 8) return { error: "Kata sandi minimal 8 karakter." };
    if (password.length > 72) return { error: "Kata sandi maksimal 72 karakter." };

    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) return { error: error.message };

    revalidatePath("/admin/settings");
    return { success: true };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function updateAuthUserAction(id: string, formData: FormData) {
  try {
    const { admin } = await getAuthenticatedAuthAdmin();
    const email = formValue(formData, "email").toLowerCase();
    const password = String(formData.get("password") ?? "");
    if (!id) return { error: "Akun yang dipilih tidak valid." };
    if (!validEmail(email)) return { error: "Alamat email tidak valid." };
    if (password && password.length < 8) return { error: "Kata sandi minimal 8 karakter." };
    if (password.length > 72) return { error: "Kata sandi maksimal 72 karakter." };

    const { data: userData, error: userError } = await admin.auth.admin.getUserById(id);
    if (userError) return { error: userError.message };
    const currentEmail = userData.user.email?.trim().toLowerCase() ?? "";

    const attributes: { email?: string; email_confirm?: boolean; password?: string } = {};
    if (email !== currentEmail) {
      attributes.email = email;
      attributes.email_confirm = true;
    }
    if (password) attributes.password = password;
    if (!Object.keys(attributes).length) return { error: "Tidak ada perubahan akun untuk disimpan." };

    const { error } = await admin.auth.admin.updateUserById(id, attributes);
    if (error) return { error: error.message };

    revalidatePath("/admin/settings");
    return { success: true };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function deleteAuthUserAction(id: string) {
  try {
    const { admin, currentUserId } = await getAuthenticatedAuthAdmin();
    if (!id) return { error: "Akun yang dipilih tidak valid." };
    if (id === currentUserId) return { error: "Akun yang sedang digunakan tidak dapat dihapus." };

    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) return { error: error.message };

    revalidatePath("/admin/settings");
    return { success: true };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}
