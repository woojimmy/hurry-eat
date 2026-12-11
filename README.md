# 얼른먹어

포장지 날짜를 찍으면 기한을 기억하고, 챙길 게 있는 날만 하루 한 번 알려주는 냉장고 앱. 로그인 없이, 데이터는 폰에만.

기획서·기능 명세·E2E 시나리오는 Notion의 "얼른먹어" 페이지에 있다.

## 시작하기

```bash
npm install
npx expo run:android      # 개발 빌드 설치 (Expo Go 불가)
npx expo start --dev-client
```

## 명령어

```bash
npm test                  # 도메인 단위 테스트 (Jest)
npm run typecheck
npm run lint
npm run test:e2e          # Maestro E2E (.maestro/, 개발 빌드 필요)
node scripts/gen-licenses.mjs   # 의존성을 바꾼 뒤 라이선스 화면 데이터 다시 생성
```

## 설정이 필요한 것

| 항목 | 방법 |
| --- | --- |
| AI 인식 (Firebase AI Logic + Gemini) | 프로젝트 루트에 `google-services.json`을 두고 `npx expo prebuild --clean` 후 다시 빌드한다. `app.config.ts`(플러그인)와 `react-native.config.js`(네이티브 링크)가 파일 유무로 Firebase를 켜고 끈다. 없으면 AI 인식만 꺼지고 나머지는 동작한다. |
| App Check | 개발 빌드는 디버그 프로바이더, 릴리스는 Play Integrity. 디버그 토큰은 Firebase 콘솔 App Check에 등록한다. |
| Gemini 모델 | 기본 `gemini-2.5-flash-lite`. `EXPO_PUBLIC_GEMINI_MODEL`로 바꿀 수 있다. |
| 개인정보처리방침 | `EXPO_PUBLIC_PRIVACY_URL`에 공개 페이지 주소를 넣는다. |
| E2E 테스트 빌드 | 개발 빌드는 기본으로 켜짐. 릴리스형 테스트 빌드는 `EXPO_PUBLIC_E2E=1`. |

## 폴더 구조

```txt
src/app/            Expo Router 화면
  index.tsx           홈 (섹션 탭 + 기한 지남/얼른먹어/여유 있음)
  register/           카메라, 확인 폼(등록·수정 공용)
  item/[id].tsx       상세
  onboarding/         환영, 가이드 3장, 알림 설정, 보관 장소
  settings/           설정, 알림 시점, 오픈소스 라이선스
  e2e.tsx, debug.tsx  E2E 딥링크와 디버그 메뉴 (개발·테스트 빌드 전용)
src/db/             SQLite (PRAGMA user_version 마이그레이션)
src/domain/         실제 기한, 날짜 판별 (순수 함수, 테스트 대상)
src/ai/             Gemini 인식, 하루 20회 제한, E2E fixture
src/notifications/  plan.ts (14일치 계산, 순수) / schedule.ts (예약)
src/ui/             셀러리 테마와 공용 컴포넌트
src/copy/           B급 문구, 라이선스 데이터
src/e2e/            고정 시계, 시드
```

## E2E 딥링크

```
hurryeat://e2e?today=2026-11-05T08:00   앱이 보는 "지금" 고정
hurryeat://e2e?ai=use_by_future          Gemini 대신 fixture (use_by_future, date_only_past, mfg_printed, mfg_and_use_by, date_only_today, error)
hurryeat://e2e?reset=1&seed=basic        데이터 초기화 후 시드
```
