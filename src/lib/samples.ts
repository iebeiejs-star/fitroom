import type { Space } from "./types";

/** public/samples/ 에 복사해 둔 샘플 방·책상 이미지 8장 */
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
