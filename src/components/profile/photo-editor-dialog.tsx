"use client";

import { Loader2, ZoomIn, ZoomOut } from "lucide-react";
import * as React from "react";

import { Button } from "@ksm/shared/components/ui/button";
import { Dialog } from "@ksm/shared/components/ui/dialog";
import { cn } from "@ksm/shared/lib/utils";

const VIEWPORT = 288; // px — the circular crop window
const OUTPUT = 512; // px — the square we export (resized + compressed)
const MAX_ZOOM = 4; // multiples of the "cover" scale

type Props = {
  /** The raw image the user picked; the dialog is open whenever this is set. */
  file: File | null;
  /** True while the parent uploads the exported blob — buttons show a spinner. */
  saving?: boolean;
  onCancel: () => void;
  /** Receives the framed image as a compressed JPEG blob (OUTPUT×OUTPUT). */
  onConfirm: (blob: Blob) => void;
};

/**
 * Facebook-style avatar editor: drag to reposition, zoom with the slider or wheel,
 * inside a circular mask. On save the visible region is rendered to an off-screen
 * canvas at OUTPUT×OUTPUT and exported as a compressed JPEG — so we never store a
 * multi-megabyte original for an 80px avatar.
 */
export function PhotoEditorDialog({ file, saving = false, onCancel, onConfirm }: Props) {
  const imgRef = React.useRef<HTMLImageElement | null>(null);
  const [nat, setNat] = React.useState<{ w: number; h: number } | null>(null);
  const [failed, setFailed] = React.useState(false);

  // Transform state: scale = displayed px per natural px; pos = image top-left vs viewport top-left.
  const [scale, setScale] = React.useState(1);
  const [pos, setPos] = React.useState({ x: 0, y: 0 });
  const [minScale, setMinScale] = React.useState(1);
  const drag = React.useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);

  // Object URL for the picked file. The dialog is remounted per file (keyed by the parent),
  // so this runs once per image; we only revoke it on unmount — no state set in an effect.
  const url = React.useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  React.useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  const clamp = React.useCallback(
    (x: number, y: number, s: number, w: number, h: number) => {
      const dw = w * s;
      const dh = h * s;
      return {
        x: Math.min(0, Math.max(VIEWPORT - dw, x)),
        y: Math.min(0, Math.max(VIEWPORT - dh, y)),
      };
    },
    [],
  );

  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const el = e.currentTarget;
    const w = el.naturalWidth;
    const h = el.naturalHeight;
    if (!w || !h) {
      setFailed(true);
      return;
    }
    const min = VIEWPORT / Math.min(w, h); // "cover": the smaller side fills the circle
    setMinScale(min);
    setNat({ w, h });
    setScale(min);
    // Center the image in the viewport.
    setPos({ x: (VIEWPORT - w * min) / 2, y: (VIEWPORT - h * min) / 2 });
  }

  // Zoom while keeping the viewport centre pinned to the same image point.
  const applyScale = React.useCallback(
    (next: number) => {
      if (!nat) return;
      const s = Math.min(minScale * MAX_ZOOM, Math.max(minScale, next));
      setScale((prev) => {
        const cx = (VIEWPORT / 2 - pos.x) / prev; // image-space point under the centre
        const cy = (VIEWPORT / 2 - pos.y) / prev;
        const nx = VIEWPORT / 2 - cx * s;
        const ny = VIEWPORT / 2 - cy * s;
        setPos(clamp(nx, ny, s, nat.w, nat.h));
        return s;
      });
    },
    [nat, pos.x, pos.y, clamp, minScale],
  );

  function onPointerDown(e: React.PointerEvent) {
    if (!nat) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, ox: pos.x, oy: pos.y };
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current || !nat) return;
    const nx = drag.current.ox + (e.clientX - drag.current.px);
    const ny = drag.current.oy + (e.clientY - drag.current.py);
    setPos(clamp(nx, ny, scale, nat.w, nat.h));
  }
  function onPointerUp(e: React.PointerEvent) {
    drag.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* capture may already be gone */
    }
  }

  // Non-passive wheel listener so we can preventDefault the page scroll while zooming.
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    const node = stageRef.current;
    if (!node || !nat) return;
    function onWheel(ev: WheelEvent) {
      ev.preventDefault();
      applyScale(scale * (ev.deltaY < 0 ? 1.08 : 0.92));
    }
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [nat, scale, applyScale]);

  function handleConfirm() {
    const img = imgRef.current;
    if (!img || !nat) return;
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT;
    canvas.height = OUTPUT;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // The viewport currently shows this natural-space rectangle:
    const sx = -pos.x / scale;
    const sy = -pos.y / scale;
    const sSize = VIEWPORT / scale;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sSize, sSize, 0, 0, OUTPUT, OUTPUT);
    canvas.toBlob(
      (blob) => {
        if (blob) onConfirm(blob);
      },
      "image/jpeg",
      0.9,
    );
  }

  const zoomPct = minScale ? scale / minScale : 1;

  return (
    <Dialog
      open={!!file}
      onClose={saving ? () => {} : onCancel}
      dismissible={!saving}
      size="sm"
      title="Photo de profil"
      subtitle="Déplacez et zoomez pour cadrer le visage."
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            Annuler
          </Button>
          <Button onClick={handleConfirm} disabled={saving || !nat || failed}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Enregistrement…
              </>
            ) : (
              "Enregistrer"
            )}
          </Button>
        </>
      }
    >
      {failed ? (
        <p className="py-8 text-center text-[13px] text-ink-3">
          Ce format d’image n’est pas pris en charge par le navigateur.
          <br />
          Choisissez un fichier JPG ou PNG.
        </p>
      ) : (
        <div className="flex flex-col items-center gap-5">
          <div
            ref={stageRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{ width: VIEWPORT, height: VIEWPORT }}
            className={cn(
              "relative overflow-hidden rounded-full bg-bg-soft ring-1 ring-line select-none touch-none",
              nat ? "cursor-grab active:cursor-grabbing" : "cursor-default",
            )}
          >
            {url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                ref={imgRef}
                src={url}
                alt=""
                draggable={false}
                onLoad={onImageLoad}
                onError={() => setFailed(true)}
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`,
                  transformOrigin: "0 0",
                }}
                className="pointer-events-none max-w-none origin-top-left"
              />
            ) : null}
            {!nat && (
              <span className="absolute inset-0 grid place-items-center">
                <Loader2 className="h-5 w-5 animate-spin text-ink-3" />
              </span>
            )}
            {/* Subtle guide ring so the crop boundary is obvious */}
            <span className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/70" />
          </div>

          <div className="flex w-full items-center gap-3">
            <button
              type="button"
              aria-label="Dézoomer"
              onClick={() => applyScale(scale * 0.9)}
              disabled={!nat}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-bg-soft hover:text-ink disabled:opacity-40"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <input
              type="range"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={zoomPct}
              disabled={!nat}
              onChange={(e) => applyScale(minScale * Number(e.target.value))}
              aria-label="Zoom"
              className="h-1.5 w-full cursor-pointer accent-orange-600"
            />
            <button
              type="button"
              aria-label="Zoomer"
              onClick={() => applyScale(scale * 1.1)}
              disabled={!nat}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-bg-soft hover:text-ink disabled:opacity-40"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
