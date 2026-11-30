"use client";

import { Camera, CameraOff } from "lucide-react";
import jsQR from "jsqr";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export function brandInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "S"
  );
}

type CameraState = "off" | "starting" | "on" | "denied";

export function ScanScreen({
  state,
  restaurant,
}: {
  state: "nominal" | "not-found" | "loading";
  restaurant?: { name: string; logo_url: string | null };
}) {
  const router = useRouter();
  const [cam, setCam] = useState<CameraState>("off");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCam("off");
  }, []);

  useEffect(() => () => stop(), [stop]);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCam("denied");
      return;
    }
    setCam("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      streamRef.current = stream;
      setCam("on");
    } catch {
      setCam("denied");
    }
  }, []);

  useEffect(() => {
    if (state === "nominal" && restaurant) void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (cam !== "on") return;
    const video = videoRef.current;
    if (!video || !streamRef.current) return;
    video.srcObject = streamRef.current;
    video.play().catch(() => setCam("denied"));
  }, [cam]);

  const handleCanPlay = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    function tick() {
      if (!streamRef.current || !canvas || !video) return;
      const ctx = canvas.getContext("2d");
      if (!ctx || video.readyState < video.HAVE_ENOUGH_DATA) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth;
      if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(img.data, img.width, img.height);
      if (code?.data) {
        try {
          const url = new URL(code.data, window.location.origin);
          if (url.pathname.startsWith("/menu/")) {
            streamRef.current!.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
            router.push(url.pathname);
            return;
          }
        } catch {
          // Not a valid URL — keep scanning.
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
  }, [router]);

  if (state === "loading") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[oklch(0.14_0.02_260)] text-white" aria-busy="true">
        <span
          className="size-8 animate-spin rounded-full border-[3px] border-white/25 border-t-white"
          role="status"
          aria-label="Chargement"
        />
      </div>
    );
  }

  if (state === "not-found" || !restaurant) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[oklch(0.14_0.02_260)] px-7 text-center text-white">
        <h1 className="m-0 font-[family-name:var(--font-display)] text-[22px] font-bold">Restaurant introuvable</h1>
        <p className="m-0 max-w-[300px] text-sm text-white/70">
          Ce lien ne correspond à aucun restaurant ouvert. Scannez à nouveau le QR posé sur votre table.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-11 bg-primary px-7 py-12 text-center text-primary-foreground">
      <div className="flex flex-col items-center gap-3">
        {restaurant.logo_url ? (
          <img
            src={restaurant.logo_url}
            alt=""
            className="size-16 rounded-full bg-primary-foreground/10 object-cover"
          />
        ) : (
          <span className="grid size-16 place-items-center rounded-full border border-current/40 font-[family-name:var(--font-display)] text-[22px] font-bold">
            {brandInitials(restaurant.name)}
          </span>
        )}
        <strong className="font-[family-name:var(--font-display)] text-[22px] font-bold">{restaurant.name}</strong>
      </div>

      <div className="relative aspect-square w-[min(62vw,240px)] overflow-hidden rounded-[18px]" aria-hidden>
        <video
          ref={videoRef}
          className="absolute inset-0 size-full object-cover"
          muted
          playsInline
          onCanPlay={handleCanPlay}
          style={cam !== "on" ? { display: "none" } : undefined}
        />
        {(["tl", "tr", "bl", "br"] as const).map((corner) => (
          <span
            key={corner}
            className={cn(
              "absolute size-11 animate-[scan-pulse_2s_ease-in-out_infinite] border-0 border-solid border-current",
              corner === "tl" && "top-0 left-0 origin-top-left rounded-tl-[18px] border-t-4 border-l-4",
              corner === "tr" && "top-0 right-0 origin-top-right rounded-tr-[18px] border-t-4 border-r-4",
              corner === "bl" && "bottom-0 left-0 origin-bottom-left rounded-bl-[18px] border-b-4 border-l-4",
              corner === "br" && "bottom-0 right-0 origin-bottom-right rounded-br-[18px] border-b-4 border-r-4",
            )}
          />
        ))}
        {cam !== "on" ? (
          <span className="absolute top-0 right-[12%] left-[12%] h-0.5 animate-[scan-sweep_2.5s_ease-in-out_infinite] rounded-sm bg-current opacity-60 shadow-[0_0_14px_currentColor]" />
        ) : null}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <div>
        <h1 className="m-0 mb-2 font-[family-name:var(--font-display)] text-[22px] leading-snug font-bold">
          Scannez le QR de votre table
        </h1>
        {cam === "denied" ? (
          <p className="m-0 max-w-[300px] text-sm text-primary-foreground/70">
            Autorisez la caméra dans les paramètres de votre navigateur.
          </p>
        ) : (
          <p className="m-0 max-w-[300px] text-sm text-primary-foreground/70">Le code QR se trouve sur votre table.</p>
        )}

        {cam === "denied" ? (
          <div className="mt-3.5 flex items-center justify-center gap-2 text-[13px] text-primary-foreground/65">
            <CameraOff size={20} />
            <span>Caméra non disponible</span>
          </div>
        ) : cam === "off" ? (
          <button
            type="button"
            className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-primary-foreground/35 bg-primary-foreground/12 px-[22px] py-3 text-[13px] font-bold transition-colors active:bg-primary-foreground/22"
            onClick={() => void start()}
          >
            <Camera size={18} />
            Scanner avec l&apos;appli
          </button>
        ) : cam === "starting" ? (
          <button
            type="button"
            className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-primary-foreground/35 bg-primary-foreground/12 px-[22px] py-3 text-[13px] font-bold opacity-55"
            disabled
          >
            <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-current/25 border-t-current" />
            Ouverture de la caméra…
          </button>
        ) : null}
      </div>
    </div>
  );
}
