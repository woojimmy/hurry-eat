// E2E 모드: 개발 빌드나 EXPO_PUBLIC_E2E=1로 만든 테스트 빌드에서만 켜진다.
export const E2E_ENABLED = __DEV__ || process.env.EXPO_PUBLIC_E2E === "1";

let aiFixture: string | null = null;

export function setAiFixture(name: string | null): void {
  aiFixture = E2E_ENABLED ? name : null;
}

export function getAiFixture(): string | null {
  return aiFixture;
}

/** E2E 모드에서는 날짜를 텍스트로 입력할 수 있게 한다 (Maestro inputText용). */
let textDateInput = false;

export function setTextDateInput(on: boolean): void {
  textDateInput = E2E_ENABLED && on;
}

export function isTextDateInput(): boolean {
  return textDateInput;
}
