import type { Space } from "./types";

/**
 * public/samples/ 에 복사해 둔 샘플 방·책상 이미지 8장.
 * 배열 인덱스 0/1/2 = 예산 티어 10만/30만/50만 원 (EN $100/$250/$500).
 * 파일명의 _5/_15/_30 은 초기 샘플 인덱스 이름(레거시)이라 그대로 둔다.
 */
export const SAMPLES: Record<
  Space,
  { before: string; after: [string, string, string] }
> = {
  room: {
    before: "/samples/before_room.jpg",
    after: [
      "/samples/after_room_5.jpg",
      "/samples/after_room_15.jpg",
      "/samples/after_room_30.jpg",
    ],
  },
  desk: {
    before: "/samples/before_desk.jpg",
    after: [
      "/samples/after_desk_5.jpg",
      "/samples/after_desk_15.jpg",
      "/samples/after_desk_30.jpg",
    ],
  },
};
