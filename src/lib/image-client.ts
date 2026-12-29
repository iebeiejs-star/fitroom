/**
 * 브라우저 쪽 사진 업로드 처리 — 파일 검증 + 캔버스 리사이즈(최대 1280px, JPEG 0.86)
 */
import type { Space } from "./types";

export type UploadErrorCode = "type" | "size" | "read";

export class UploadError extends Error {
  code: UploadErrorCode;
  constructor(code: UploadErrorCode) {
    super(`Upload error: ${code}`);
    this.name = "UploadError";
    this.code = code;
  }
}

export interface UploadedPhoto {
  dataUrl: string;
  width: number;
  height: number;
  sizeKB: number;
  name: string;
}

const MAX_SIDE = 1280;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const JPEG_QUALITY = 0.86;

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image decode failed"));
    img.src = src;
  });
}

export async function prepareUploadImage(file: File): Promise<UploadedPhoto> {
  if (!file.type.startsWith("image/")) throw new UploadError("type");
  if (file.size > MAX_FILE_BYTES) throw new UploadError("size");

  let dataUrl: string;
  try {
    dataUrl = await readFileAsDataUrl(file);
  } catch {
    throw new UploadError("read");
  }

  let img: HTMLImageElement;
  try {
    img = await loadImage(dataUrl);
  } catch {
    throw new UploadError("read");
  }

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) throw new UploadError("read");

  const scale = Math.min(1, MAX_SIDE / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new UploadError("read");

  // 투명 PNG 가 검게 나오지 않도록 흰 배경
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);

  let out: string;
  try {
    out = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  } catch {
    out = dataUrl;
  }

  return {
    dataUrl: out,
    width: w,
    height: h,
    sizeKB: Math.round(((out.length * 3) / 4 / 1024) * 10) / 10,
    name: file.name,
  };
}

/** 샘플 이미지(public 경로)를 API 로 보낼 data URL 로 변환 */
export async function urlToDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("fetch failed");
  const blob = await res.blob();
  return readFileAsDataUrl(blob);
}

export function sampleImagePath(space: Space, kind: "before" | number): string {
  const base = space === "room" ? "room" : "desk";
  if (kind === "before") return `/samples/before_${base}.jpg`;
  // 파일명은 초기 샘플 인덱스 이름(_5/_15/_30)을 유지 (티어 값은 10만/30만/50만 원)
  const budget = [5, 15, 30][kind] ?? 15;
  return `/samples/after_${base}_${budget}.jpg`;
}
