import { NextResponse } from "next/server";
import { getServerAiConfig } from "@/lib/ai/providers";
import type { ClientConfig } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * GET /api/config
 * 클라이언트가 "데모 모드" 안내 배너와 CTA 문구를 고르는 데 쓰는 공개 설정.
 * (키 값 자체는 절대 내려보내지 않고, 어떤 공급자가 켜져 있는지만 알려줍니다.)
 */
export async function GET() {
  const config = getServerAiConfig();
  const body: ClientConfig = {
    analysis: config.analysis,
    image: config.image,
    demo: config.analysis === null,
  };
  return NextResponse.json(body, {
    headers: { "cache-control": "no-store" },
  });
}
