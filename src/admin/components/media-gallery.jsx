import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, ImageOff, Play } from "lucide-react";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";

// Complaint photos and videos are Cloudinary URLs (citizen upload form). Cloudinary can
// serve a small, cropped thumbnail of an image, and a still frame of a video as a JPG,
// by adding a transformation after "/upload/". Other URLs are shown as they are.
const CLOUDINARY = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/(?:image|video)\/upload\/)(.+)$/;

export function thumbnailUrl(url, type, size = 320) {
  const m = typeof url === "string" && url.match(CLOUDINARY);
  if (!m) return null;
  const [, prefix, rest] = m;
  if (type === "video") return `${prefix}so_0,c_fill,w_${size},h_${size},q_auto/${rest.replace(/\.[a-z0-9]+$/i, "")}.jpg`;
  return `${prefix}c_fill,w_${size},h_${size},q_auto,f_auto/${rest}`;
}

export function toMediaItems(images = [], videos = []) {
  return [
    ...(images || []).filter(Boolean).map((url) => ({ type: "image", url })),
    ...(videos || []).filter(Boolean).map((url) => ({ type: "video", url })),
  ];
}

function Thumb({ item, label, onOpen }) {
  const poster = thumbnailUrl(item.url, item.type);
  // Try the Cloudinary thumbnail first, then the original file, then give up.
  const [stage, setStage] = useState(poster ? "thumb" : "original");

  const broken = stage === "broken";
  const next = () => setStage((s) => (s === "thumb" ? "original" : "broken"));

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      className="group relative aspect-square overflow-hidden rounded-md border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {broken ? (
        <span className="flex size-full flex-col items-center justify-center gap-1 p-2 text-xs text-muted-foreground">
          <ImageOff className="size-5" />
          Can't load preview
        </span>
      ) : stage === "thumb" || item.type === "image" ? (
        <img
          src={stage === "thumb" ? poster : item.url}
          alt=""
          loading="lazy"
          onError={next}
          className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
      ) : (
        <video src={item.url} preload="metadata" muted playsInline onError={next} className="size-full object-cover" />
      )}
      {item.type === "video" && !broken && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/20">
          <span className="flex size-9 items-center justify-center rounded-full bg-black/60 text-white">
            <Play className="ml-0.5 size-4 fill-current" />
          </span>
        </span>
      )}
    </button>
  );
}

function Viewer({ items, index, onIndexChange }) {
  const open = index !== null;
  const item = open ? items[index] : null;
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [index]);

  const go = (step) => onIndexChange((index + step + items.length) % items.length);
  const kind = item?.type === "video" ? "Video" : "Photo";
  const position = items.filter((m) => m.type === item?.type).indexOf(item) + 1;
  const count = items.filter((m) => m.type === item?.type).length;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onIndexChange(null)}>
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[92vh] max-w-5xl flex-col gap-0 overflow-hidden p-0"
        onKeyDown={(e) => {
          if (items.length < 2) return;
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
      >
        {item && (
          <>
            <div className="flex items-center gap-3 border-b px-4 py-3 pr-12">
              <DialogTitle className="text-sm font-medium">
                {kind} {position} of {count}
              </DialogTitle>
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="ml-auto inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              >
                Open original <ExternalLink className="size-3.5" />
              </a>
            </div>
            <div className="relative flex min-h-[50vh] flex-1 items-center justify-center bg-black">
              {failed ? (
                <div className="flex flex-col items-center gap-2 p-10 text-sm text-white/70">
                  <ImageOff className="size-6" />
                  This file couldn't be loaded. Try "Open original".
                </div>
              ) : item.type === "video" ? (
                <video key={item.url} src={item.url} controls autoPlay playsInline onError={() => setFailed(true)} className="max-h-[78vh] w-auto max-w-full" />
              ) : (
                <img key={item.url} src={item.url} alt={`${kind} ${position}`} onError={() => setFailed(true)} className="max-h-[78vh] w-auto max-w-full object-contain" />
              )}
              {items.length > 1 && (
                <>
                  <Button variant="secondary" size="icon" onClick={() => go(-1)} aria-label="Previous" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full opacity-90">
                    <ChevronLeft />
                  </Button>
                  <Button variant="secondary" size="icon" onClick={() => go(1)} aria-label="Next" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full opacity-90">
                    <ChevronRight />
                  </Button>
                </>
              )}
            </div>
            {items.length > 1 && (
              <div className="flex gap-2 overflow-x-auto border-t p-3">
                {items.map((m, i) => (
                  <button
                    key={`${m.url}-${i}`}
                    type="button"
                    onClick={() => onIndexChange(i)}
                    aria-label={`${m.type === "video" ? "Video" : "Photo"} ${i + 1}`}
                    className={cn(
                      "relative size-14 shrink-0 overflow-hidden rounded-md border bg-muted opacity-60 transition-opacity hover:opacity-100",
                      i === index && "opacity-100 ring-2 ring-ring"
                    )}
                  >
                    {(thumbnailUrl(m.url, m.type, 112) || m.type === "image") && (
                      <img src={thumbnailUrl(m.url, m.type, 112) || m.url} alt="" className="size-full object-cover" />
                    )}
                    {m.type === "video" && (
                      <Play className="absolute inset-0 m-auto size-4 fill-white text-white drop-shadow" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Grid of a complaint's photos and videos; clicking one opens the full-size viewer. */
export function MediaGallery({ images, videos }) {
  const items = toMediaItems(images, videos);
  const [index, setIndex] = useState(null);

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No photos or videos were attached.</p>;
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {items.map((item, i) => (
          <Thumb
            key={`${item.url}-${i}`}
            item={item}
            label={`Open ${item.type === "video" ? "video" : "photo"} ${i + 1}`}
            onOpen={() => setIndex(i)}
          />
        ))}
      </div>
      <Viewer items={items} index={index} onIndexChange={setIndex} />
    </>
  );
}
