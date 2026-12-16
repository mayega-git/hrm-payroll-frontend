"use client";

import { useMutation } from "@tanstack/react-query";
import { Camera, ImageUp, Loader2, Trash2 } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { Avatar } from "@ksm/shared/components/ui/avatar";
import { apiFetch, BffApiError } from "@ksm/shared/lib/api-client";
import { cn, fileSrc } from "@ksm/shared/lib/utils";

import { PhotoEditorDialog } from "./photo-editor-dialog";

type Target = "me" | { employeeId: string };
type Size = "lg" | "xl" | "2xl";

type Props = {
  name: string;
  photoFileId?: string | null;
  /** "me" for self-service, or an employee id for the HR-admin path. */
  target: Target;
  size?: Size;
  /** Called once the photo is stored (fileId) or cleared (null). */
  onUpdated?: (fileId: string | null) => void;
  /** Read-only: show the avatar without any edit affordance (e.g. the occupational physician). */
  readOnly?: boolean;
};

const MAX_BYTES = 12 * 1024 * 1024; // originals are re-encoded client-side, so we can be generous
const RADIUS: Record<Size, string> = {
  lg: "rounded-full",
  xl: "rounded-[22px]",
  "2xl": "rounded-[26px]",
};

/**
 * Round/squircle avatar with a full photo-management surface: a camera menu to change
 * or remove the picture, an interactive crop-and-zoom editor before upload, and a
 * full-screen lightbox to view the current photo. Works both self-service (`/me`) and
 * for an HR admin editing a given employee.
 */
export function ProfilePhotoUploader({
  name,
  photoFileId,
  target,
  size = "xl",
  onUpdated,
  readOnly = false,
}: Props) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const endpoint =
    target === "me"
      ? "/api/hrm/employees/me/photo"
      : `/api/hrm/employees/${target.employeeId}/photo`;

  const [menuOpen, setMenuOpen] = React.useState(false);
  const [viewOpen, setViewOpen] = React.useState(false);
  const [editorFile, setEditorFile] = React.useState<File | null>(null);
  const hasPhoto = !!photoFileId;
  const radius = RADIUS[size];

  const upload = useMutation({
    mutationFn: async (blob: Blob) => {
      const file = new File([blob], "avatar.jpg", { type: "image/jpeg" });
      const fd = new FormData();
      fd.append("file", file);
      const stored = await apiFetch<{ id: string }>("/api/files/upload", {
        method: "POST",
        body: fd,
        json: false,
      });
      await apiFetch(endpoint, { method: "PUT", body: { fileId: stored.id } });
      return stored.id;
    },
    onSuccess: (fileId) => {
      setEditorFile(null);
      toast.success("Photo de profil mise à jour");
      onUpdated?.(fileId);
    },
    onError: (cause) =>
      toast.error(cause instanceof BffApiError ? cause.message : "Échec de la mise à jour de la photo"),
  });

  const remove = useMutation({
    mutationFn: async () => {
      await apiFetch(endpoint, { method: "PUT", body: { fileId: null } });
    },
    onSuccess: () => {
      toast.success("Photo de profil retirée");
      onUpdated?.(null);
    },
    onError: (cause) =>
      toast.error(cause instanceof BffApiError ? cause.message : "Échec du retrait de la photo"),
  });

  const busy = upload.isPending || remove.isPending;

  function onPick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choisissez un fichier image (JPG, PNG…)");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Image trop lourde (12 Mo maximum)");
      return;
    }
    setEditorFile(file);
  }

  function requestChange() {
    setMenuOpen(false);
    inputRef.current?.click();
  }
  function requestRemove() {
    setMenuOpen(false);
    remove.mutate();
  }

  // Clicking the avatar itself: view large if there's a photo, otherwise start an upload.
  function onAvatarClick() {
    if (hasPhoto) setViewOpen(true);
    else if (!readOnly) requestChange();
  }

  const editor = (
    <PhotoEditorDialog
      key={editorFile ? `${editorFile.name}-${editorFile.size}-${editorFile.lastModified}` : "none"}
      file={editorFile}
      saving={upload.isPending}
      onCancel={() => setEditorFile(null)}
      onConfirm={(blob) => upload.mutate(blob)}
    />
  );
  const lightbox =
    viewOpen && hasPhoto ? (
      <PhotoLightbox src={fileSrc(photoFileId) ?? ""} alt={name} onClose={() => setViewOpen(false)} />
    ) : null;

  if (readOnly) {
    return (
      <>
        <button
          type="button"
          onClick={onAvatarClick}
          disabled={!hasPhoto}
          aria-label={hasPhoto ? "Voir la photo en grand" : undefined}
          className={cn("block", hasPhoto ? "cursor-zoom-in" : "cursor-default")}
        >
          <Avatar name={name} src={fileSrc(photoFileId)} size={size} tone="orange" />
        </button>
        {lightbox}
      </>
    );
  }

  return (
    <>
      <div className="group relative inline-block">
        <button
          type="button"
          onClick={onAvatarClick}
          disabled={busy}
          aria-label={hasPhoto ? "Voir la photo en grand" : "Ajouter une photo de profil"}
          className={cn("block", hasPhoto && "cursor-zoom-in")}
        >
          <Avatar name={name} src={fileSrc(photoFileId)} size={size} tone="orange" />
          {busy && (
            <span
              className={cn(
                "pointer-events-none absolute inset-0 grid place-items-center bg-black/45",
                radius,
              )}
            >
              <Loader2 className="h-5 w-5 animate-spin text-white" />
            </span>
          )}
        </button>

        {/* Camera badge → menu: change or remove. */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          disabled={busy}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Modifier la photo de profil"
          className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full bg-white text-ink-2 shadow-sm-brand ring-1 ring-line transition-colors hover:text-orange-600 disabled:opacity-60"
        >
          <Camera className="h-4 w-4" />
        </button>

        {menuOpen && (
          <PhotoMenu
            hasPhoto={hasPhoto}
            onChange={requestChange}
            onRemove={requestRemove}
            onClose={() => setMenuOpen(false)}
          />
        )}

        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onPick} />
      </div>
      {editor}
      {lightbox}
    </>
  );
}

/** Small action menu anchored under the camera badge. Closes on outside click or Escape. */
function PhotoMenu({
  hasPhoto,
  onChange,
  onRemove,
  onClose,
}: {
  hasPhoto: boolean;
  onChange: () => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      role="menu"
      className="absolute left-1/2 top-[calc(100%+10px)] z-40 w-48 -translate-x-1/2 overflow-hidden rounded-[14px] border border-line bg-white py-1.5 shadow-xl-brand fade-up"
    >
      <button
        type="button"
        role="menuitem"
        onClick={onChange}
        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-bg-soft"
      >
        <ImageUp className="h-4 w-4 text-ink-3" />
        {hasPhoto ? "Changer la photo" : "Importer une photo"}
      </button>
      {hasPhoto && (
        <button
          type="button"
          role="menuitem"
          onClick={onRemove}
          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[13px] font-medium text-danger-600 hover:bg-danger-50"
        >
          <Trash2 className="h-4 w-4" />
          Retirer la photo
        </button>
      )}
    </div>
  );
}

/** Full-screen viewer for the profile photo. Closes on backdrop click, the ✕ button, or Escape. */
function PhotoLightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const closeRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={onClose}
      className="fixed inset-0 z-[100] grid place-items-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Fermer"
        className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <span aria-hidden="true" className="text-xl leading-none">×</span>
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] max-w-[92vw] rounded-[14px] object-contain shadow-2xl"
      />
    </div>
  );
}
