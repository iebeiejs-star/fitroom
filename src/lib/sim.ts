import type { Mood } from "./types";

/**
 * 데모 모드에서 실제 After 이미지가 없을 때, 업로드한 Before 사진 위에
 * 무드별 필터·틴트를 입혀 "시뮬레이션 미리보기"를 만듭니다.
 * (화면에 "데모 시뮬레이션" 배지로 명확히 표시됨)
 */
export interface SimStyle {
  filter: string;
  gradient: string;
  blend: "soft-light" | "overlay" | "screen";
}

export function getSimStyle(mood: Mood): SimStyle {
  switch (mood) {
    case "warm":
      return {
        filter:
          "sepia(0.26) saturate(1.28) contrast(1.04) brightness(1.08) hue-rotate(-6deg)",
        gradient:
          "radial-gradient(120% 90% at 18% 12%, rgba(255, 170, 80, 0.55), transparent 58%), radial-gradient(90% 70% at 85% 90%, rgba(255, 205, 150, 0.25), transparent 60%), linear-gradient(180deg, rgba(255, 190, 110, 0.22), rgba(130, 80, 40, 0.12))",
        blend: "soft-light",
      };
    case "minimal":
      return {
        filter: "saturate(0.78) brightness(1.14) contrast(1.03)",
        gradient:
          "linear-gradient(180deg, rgba(255, 255, 255, 0.42), rgba(248, 243, 232, 0.22))",
        blend: "soft-light",
      };
    case "midcentury":
      return {
        filter:
          "sepia(0.18) saturate(1.22) contrast(1.05) brightness(1.01) hue-rotate(-10deg)",
        gradient:
          "radial-gradient(90% 70% at 80% 30%, rgba(255, 150, 70, 0.35), transparent 60%), linear-gradient(180deg, rgba(150, 84, 40, 0.2), rgba(220, 170, 70, 0.16))",
        blend: "soft-light",
      };
    case "planterior":
      return {
        filter: "saturate(1.08) brightness(1.08) contrast(1.02) hue-rotate(6deg)",
        gradient:
          "radial-gradient(90% 80% at 20% 20%, rgba(120, 180, 130, 0.32), transparent 60%), linear-gradient(180deg, rgba(190, 220, 190, 0.22), rgba(235, 225, 200, 0.18))",
        blend: "soft-light",
      };
    case "dark":
      return {
        filter: "saturate(0.72) brightness(0.72) contrast(1.16)",
        gradient:
          "radial-gradient(70% 60% at 75% 65%, rgba(255, 190, 110, 0.28), transparent 60%), linear-gradient(180deg, rgba(22, 24, 28, 0.55), rgba(10, 12, 16, 0.6))",
        blend: "overlay",
      };
    case "gaming":
    default:
      return {
        filter:
          "saturate(1.25) contrast(1.08) brightness(0.95) hue-rotate(-14deg)",
        gradient:
          "radial-gradient(85% 65% at 82% 18%, rgba(126, 94, 255, 0.6), transparent 62%), radial-gradient(75% 60% at 12% 82%, rgba(255, 86, 160, 0.42), transparent 65%)",
        blend: "screen",
      };
  }
}
