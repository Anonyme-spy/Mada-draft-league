"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import {
  createAnnouncementAction,
  deleteAnnouncementAction,
} from "@/app/admin/actions";
import type { AnnouncementCategory } from "@/lib/league/announcements";
import { fr } from "@/lib/i18n/fr";

const CATEGORIES: AnnouncementCategory[] = ["info", "urgent", "draft", "match"];

export function AnnouncementForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<AnnouncementCategory>("info");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const result = await createAnnouncementAction({
        title,
        body,
        category,
      });
      if (!result.ok) {
        setMessage({ kind: "error", text: result.error });
        return;
      }
      setTitle("");
      setBody("");
      setCategory("info");
      setMessage({ kind: "ok", text: fr.admin.announcementCreated });
      router.refresh();
    });
  }

  const inputClass =
    "w-full rounded-xl border border-outline-subtle bg-surface-elevated px-3.5 py-2 text-sm text-on-background placeholder:text-on-surface-muted/60 transition-colors focus:border-on-primary-container/70 focus:outline-none focus:ring-2 focus:ring-on-primary-container/20";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-on-surface-muted";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-outline-subtle bg-surface-card p-4 sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="space-y-1.5">
          <label htmlFor="announcement-title" className={labelClass}>
            {fr.admin.announcementTitleLabel}
          </label>
          <input
            id="announcement-title"
            type="text"
            maxLength={120}
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={fr.admin.announcementTitlePlaceholder}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="announcement-category" className={labelClass}>
            {fr.admin.announcementCategoryLabel}
          </label>
          <select
            id="announcement-category"
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as AnnouncementCategory)
            }
            className={inputClass}
          >
            {CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {fr.admin.announcementCategories[value]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="announcement-body" className={labelClass}>
          {fr.admin.announcementBodyLabel}
        </label>
        <textarea
          id="announcement-body"
          rows={3}
          maxLength={1000}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={fr.admin.announcementBodyPlaceholder}
          className={`${inputClass} resize-y`}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {message && (
            <p
              role={message.kind === "error" ? "alert" : "status"}
              className={`text-xs ${
                message.kind === "error"
                  ? "text-on-error-container"
                  : "text-on-success-container"
              }`}
            >
              {message.text}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-on-primary transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {fr.admin.publishAnnouncement}
        </button>
      </div>
    </form>
  );
}

export function DeleteAnnouncementButton({
  announcementId,
}: {
  announcementId: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      const result = await deleteAnnouncementAction(announcementId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="shrink-0 space-y-1 sm:text-right">
      <button
        type="button"
        onClick={handleDelete}
        disabled={isPending}
        aria-busy={isPending}
        aria-label={fr.admin.deleteAnnouncement}
        className="inline-flex items-center gap-1.5 rounded-lg border border-outline-subtle bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-on-surface-card transition-colors hover:border-error/50 hover:text-on-error-container disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{fr.admin.deleteAnnouncement}</span>
      </button>
      {error && (
        <p role="alert" className="text-xs text-on-error-container">
          {error}
        </p>
      )}
    </div>
  );
}
