"use client";

import { upload } from "@vercel/blob/client";
import { useRef, useState } from "react";
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { updateMyAvatar } from "@/app/actions/profile";
import { compressAvatar } from "@/lib/compress";
import { can, ROLE_LABELS } from "@/lib/roles";
import { Avatar, Icon } from "../ui";
import type { ViewerInfo } from "./CaseApp";

/* 目前登入的帳號（工具箱下方），登出按鈕接在卡片下面 */
export function AccountCard({ viewer }: { viewer: ViewerInfo }) {
  const canEditPhoto = can.editOwnAvatar(viewer.role);

  return (
    <section className="space-y-2">
      <div className="flex items-center gap-3 rounded-3xl bg-surface p-3 shadow-sm">
        <Avatar name={viewer.name} role={viewer.role} url={viewer.avatarUrl} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{viewer.name}</p>
          <p className="truncate text-sm text-muted">{ROLE_LABELS[viewer.role]}・目前登入</p>
          {canEditPhoto && <PhotoControls hasPhoto={!!viewer.avatarUrl} userId={viewer.id} />}
        </div>
        {viewer.role === "admin" && (
          <Link href="/admin" className="shrink-0 rounded-full bg-canvas px-3 py-1 text-xs text-brand">
            管理後台 ›
          </Link>
        )}
      </div>
      <form action={logout}>
        <button className="w-full rounded-2xl bg-surface py-3 text-sm font-medium text-alert shadow-sm hover:bg-alert-soft">
          登出
        </button>
      </form>
    </section>
  );
}

/* 更換／移除自己的大頭照；姓名由管理員在後台修改 */
function PhotoControls({ hasPhoto, userId }: { hasPhoto: boolean; userId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const onPick = async (picked: File | undefined) => {
    if (!picked) return;
    if (!picked.type.startsWith("image/")) return alert("請選擇圖片檔");
    setBusy(true);
    try {
      const file = await compressAvatar(picked); // 大頭照縮到 512px
      const safeName = file.name.replace(/[^\w.-]+/g, "_").slice(-60) || "avatar";
      const blob = await upload(`users/${userId}/avatar/${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/upload",
        clientPayload: JSON.stringify({ purpose: "user-avatar" }),
      });
      const result = await updateMyAvatar({ url: blob.url, pathname: blob.pathname });
      if (!result.ok) alert(result.error);
    } catch (err) {
      console.error(err);
      alert("上傳失敗，請稍後再試");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const remove = async () => {
    if (!confirm("確定要移除大頭照嗎？")) return;
    setBusy(true);
    const result = await updateMyAvatar(null);
    if (!result.ok) alert(result.error);
    setBusy(false);
  };

  return (
    <div className="mt-1 flex items-center gap-3 text-xs">
      <button onClick={() => input.current?.click()} disabled={busy} className="flex items-center gap-1 text-brand">
        <Icon name="photo" className="size-3.5" />
        {busy ? "處理中…" : hasPhoto ? "更換照片" : "上傳大頭照"}
      </button>
      {hasPhoto && !busy && (
        <button onClick={remove} className="text-muted">
          移除
        </button>
      )}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => onPick(e.target.files?.[0])} />
    </div>
  );
}
