import type { Mood, Space } from "./types";

/**
 * public/samples/ 에 있는 샘플 이미지.
 * - before: 정리만 된 밋밋한 원본 방·책상
 * - after:  공간(room/desk) × 무드 6종별로 생성한 서로 다른 After 예시 12장
 */
export const SAMPLE_MOODS: Mood[] = [
  "warm",
  "minimal",
  "gaming",
  "midcentury",
  "planterior",
  "dark",
];

export const SAMPLES: Record<
  Space,
  { before: string; after: Record<Mood, string> }
> = {
  room: {
    before: "/samples/before_room.jpg",
    after: {
      warm: "/samples/room-after-warm.jpg",
      minimal: "/samples/room-after-minimal.jpg",
      gaming: "/samples/room-after-gaming.jpg",
      midcentury: "/samples/room-after-midcentury.jpg",
      planterior: "/samples/room-after-planterior.jpg",
      dark: "/samples/room-after-dark.jpg",
    },
  },
  desk: {
    before: "/samples/before_desk.jpg",
    after: {
      warm: "/samples/desk-after-warm.jpg",
      minimal: "/samples/desk-after-minimal.jpg",
      gaming: "/samples/desk-after-gaming.jpg",
      midcentury: "/samples/desk-after-midcentury.jpg",
      planterior: "/samples/desk-after-planterior.jpg",
      dark: "/samples/desk-after-dark.jpg",
    },
  },
};

export function sampleAfter(space: Space, mood: Mood): string {
  return SAMPLES[space].after[mood] ?? SAMPLES[space].after.minimal;
}
