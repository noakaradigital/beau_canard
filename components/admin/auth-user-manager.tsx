"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LoadingIndicator } from "@/components/ui/loading-indicator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAdminToast } from "@/components/admin/admin-toast-provider";
import {
  createAuthUserAction,
  deleteAuthUserAction,
  listAuthUsersAction,
  updateAuthUserAction,
} from "@/lib/admin/auth-user-actions";
import { compareAdminSortValues, type AdminSortDirection } from "@/lib/admin/table";
import { formatDateTime } from "@/lib/admin/date-time";
import type { AuthUserManagementData, ManagedAuthUser } from "@/lib/admin/auth-user-types";

type UserSortKey = "email" | "created_at" | "last_sign_in_at";

export function AuthUserManager({ timeZone }: { timeZone: string }) {
  const showToast = useAdminToast();
  const [userData, setUserData] = useState<AuthUserManagementData | null>(null);
  const [users, setUsers] = useState<ManagedAuthUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: UserSortKey; direction: AdminSortDirection }>({
    key: "created_at",
    direction: "desc",
  });
  const [createOpen, setCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedAuthUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [toastAfterClose, setToastAfterClose] = useState<string | null>(null);
  const modalOpen = createOpen || editingUser !== null;

  useEffect(() => {
    let active = true;
    setLoadingUsers(true);
    setLoadError("");
    void listAuthUsersAction()
      .then((result) => {
        if (!active) return;
        setUserData(result);
        setUsers(result.users);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : "Daftar akun belum berhasil dimuat.");
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });
    return () => {
      active = false;
    };
  }, [reloadToken]);

  useEffect(() => {
    if (modalOpen || !toastAfterClose) return;
    showToast("success", toastAfterClose);
    setToastAfterClose(null);
  }, [modalOpen, showToast, toastAfterClose]);

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return users
      .filter((user) => (user.email ?? "").toLocaleLowerCase().includes(query))
      .sort((first, second) => compareAdminSortValues(
        first[sort.key],
        second[sort.key],
        sort.direction,
      ));
  }, [search, sort, users]);

  function sortHeader(label: string, key: UserSortKey) {
    const active = sort.key === key;
    return (
      <TableHead
        key={key}
        aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
      >
        <button
          type="button"
          onClick={() => setSort((current) => current.key === key
            ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
            : { key, direction: key === "created_at" ? "desc" : "asc" })}
          className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-brand-navy hover:text-brand-slate"
        >
          {label}
          {!active
            ? <ArrowUpDown aria-hidden="true" className="size-3.5 opacity-50" />
            : sort.direction === "asc"
              ? <ArrowUp aria-hidden="true" className="size-3.5" />
              : <ArrowDown aria-hidden="true" className="size-3.5" />}
        </button>
      </TableHead>
    );
  }

  async function saveUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const result = editingUser
        ? await updateAuthUserAction(editingUser.id, formData)
        : await createAuthUserAction(formData);
      if (result.error) {
        showToast("error", result.error);
        return;
      }
      setToastAfterClose(editingUser ? "Akun berhasil diperbarui." : "Akun berhasil dibuat.");
      setCreateOpen(false);
      setEditingUser(null);
      setReloadToken((token) => token + 1);
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Akun belum berhasil disimpan.");
    } finally {
      setBusy(false);
    }
  }

  async function removeUser(user: ManagedAuthUser) {
    if (!window.confirm(`Hapus akun ${user.email ?? "tanpa email"}? Pengguna tersebut tidak dapat masuk lagi.`)) return;
    setDeletingUserId(user.id);
    try {
      const result = await deleteAuthUserAction(user.id);
      if (result.error) {
        showToast("error", result.error);
        return;
      }
      showToast("success", "Akun berhasil dihapus.");
      setReloadToken((token) => token + 1);
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Akun belum berhasil dihapus.");
    } finally {
      setDeletingUserId(null);
    }
  }

  return (
    <Card className="space-y-5 border-brand-soft-blue/70 p-5 shadow-sm sm:p-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-brand-navy">Pengguna / akun login</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Admin yang sudah login dapat mengelola akun email dan kata sandi Supabase Auth. Fitur ini tidak menggunakan kolom role.
          </p>
        </div>
        {userData?.authorized && (
          <Button type="button" onClick={() => {
            setEditingUser(null);
            setCreateOpen(true);
          }}>
            <Plus aria-hidden="true" /> Tambah akun
          </Button>
        )}
      </header>

      {loadingUsers ? (
        <p role="status" className="rounded-lg border border-brand-soft-blue/70 bg-brand-cream px-4 py-3 text-sm text-brand-navy">
          <LoadingIndicator label="Memuat akun..." />
        </p>
      ) : !userData?.authorized ? (
        <p role="status" className="rounded-lg border border-brand-gold/60 bg-brand-cream px-4 py-3 text-sm text-brand-navy">
          {loadError || userData?.error || "Sesi admin tidak ditemukan."}
        </p>
      ) : (
        <>
          {(loadError || userData.error) && (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {loadError || userData.error}
            </p>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari email akun..."
              aria-label="Cari akun berdasarkan email"
              className="sm:max-w-sm"
            />
            <p className="text-sm text-brand-slate">{userData.total} akun</p>
          </div>
          <Card className="overflow-hidden border-brand-soft-blue/70 shadow-none">
            <Table className="min-w-[700px]">
              <TableHeader>
                <TableRow className="bg-brand-cloud-blue/70 hover:bg-brand-cloud-blue/70">
                  {sortHeader("Email", "email")}
                  {sortHeader("Dibuat", "created_at")}
                  {sortHeader("Login terakhir", "last_sign_in_at")}
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleUsers.map((user) => {
                  const isCurrentUser = user.id === userData.currentUserId;
                  return (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium text-brand-navy">
                        {user.email ?? "—"}
                        {isCurrentUser && <span className="ml-2 text-xs font-normal text-brand-slate">(akun Anda)</span>}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{formatDateTime(user.created_at, timeZone)}</TableCell>
                      <TableCell className="whitespace-nowrap">{user.last_sign_in_at ? formatDateTime(user.last_sign_in_at, timeZone) : "Belum pernah"}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={deletingUserId !== null}
                            onClick={() => {
                              setCreateOpen(false);
                              setEditingUser(user);
                            }}
                          >
                            <Pencil aria-hidden="true" /> Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={deletingUserId !== null || isCurrentUser}
                            onClick={() => void removeUser(user)}
                          >
                            {deletingUserId === user.id
                              ? <LoadingIndicator label="Menghapus..." />
                              : <><Trash2 aria-hidden="true" /> Hapus</>}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!visibleUsers.length && (
                  <TableRow>
                    <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                      {users.length ? "Tidak ada akun yang cocok." : "Belum ada akun pengguna."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-brand-navy/70 p-4"
          role="presentation"
          onMouseDown={(event) => {
            event.stopPropagation();
            if (event.target === event.currentTarget && !busy) {
              setCreateOpen(false);
              setEditingUser(null);
            }
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-user-modal-title"
            className="my-auto w-full max-w-lg rounded-xl border border-brand-soft-blue/70 bg-background p-5 shadow-2xl sm:p-6"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-4">
              <div>
                <h3 id="auth-user-modal-title" className="text-xl font-semibold text-brand-navy">
                  {editingUser ? "Edit akun pengguna" : "Tambah akun pengguna"}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {editingUser ? "Kosongkan kata sandi jika tidak ingin mengubahnya." : "Akun akan langsung dapat digunakan untuk masuk."}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Tutup form akun"
                disabled={busy}
                onClick={() => {
                  setCreateOpen(false);
                  setEditingUser(null);
                }}
              >
                <X aria-hidden="true" />
              </Button>
            </header>
            <form key={editingUser?.id ?? "new"} className="mt-5 grid gap-4" onSubmit={saveUser}>
              <label className="grid gap-2 text-sm font-medium">
                Email
                <Input
                  type="email"
                  name="email"
                  required
                  maxLength={254}
                  defaultValue={editingUser?.email ?? ""}
                  autoComplete="email"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Kata sandi {editingUser ? "(opsional)" : ""}
                <Input
                  type="password"
                  name="password"
                  required={!editingUser}
                  minLength={8}
                  maxLength={72}
                  autoComplete={editingUser ? "new-password" : "new-password"}
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setCreateOpen(false);
                    setEditingUser(null);
                  }}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? <LoadingIndicator label="Menyimpan..." /> : editingUser ? "Simpan perubahan" : "Buat akun"}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </Card>
  );
}
