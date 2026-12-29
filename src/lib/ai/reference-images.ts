/**
 * 멀티 이미지 레퍼런스 로더
 *
 * 추천 아이템의 `imagePath`(예: "/products/kr-ikea-raskog.jpg")를 읽어
 * AI 이미지 편집 모델에 base64 inline 데이터로 넘길 수 있는 형태로 만듭니다.
 * - 로컬 `public/products/` 에 실제로 존재하는 파일만 사용 (없으면 조용히 건너뜀)
 * - 프롬프트의 "Reference Image 2..N" 번호와 1:1로 맞도록 순서를 유지
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { RecommendedItem } from "@/lib/types";
import type { ReferenceImage } from "./image-edit";

/** 한 번의 합성에 함께 보낼 최대 제품 레퍼런스 수 */
export const MAX_REFERENCE_IMAGES = 5;

/** 경로 조작을 막기 위해 public/products 아래의 단순 파일명만 허용 */
const SAFE_IMAGE_PATH = /^\/products\/[a-z0-9][a-z0-9-]*\.(?:jpe?g|png|webp)$/i;

function mimeFromPath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}

/**
 * 추천 아이템 목록에서 `imagePath`가 있고 실제 파일이 존재하는 것들을
 * 최대 `limit`장까지 읽어 ReferenceImage[] 로 반환합니다.
 */
export async function loadReferenceImages(
  items: RecommendedItem[],
  limit: number = MAX_REFERENCE_IMAGES,
): Promise<ReferenceImage[]> {
  const out: ReferenceImage[] = [];
  const publicDir = path.join(process.cwd(), "public");

  for (const item of items) {
    if (out.length >= limit) break;
    const imagePath = item.imagePath;
    if (!imagePath || !SAFE_IMAGE_PATH.test(imagePath)) continue;

    const filePath = path.join(publicDir, imagePath.replace(/^\//, ""));
    // 이중 방어: 정규화된 경로가 public 디렉터리 안인지 확인
    if (!filePath.startsWith(publicDir + path.sep)) continue;

    try {
      const buffer = await readFile(filePath);
      if (buffer.length === 0) continue;
      const mimeType = mimeFromPath(filePath);
      const base64 = buffer.toString("base64");
      out.push({
        id: item.id,
        name: item.name,
        mimeType,
        base64,
        dataUrl: `data:${mimeType};base64,${base64}`,
      });
    } catch {
      // 파일이 없거나 읽을 수 없으면 이 아이템만 레퍼런스에서 제외
      continue;
    }
  }

  return out;
}
