// B급 반말 문구 모음. 재촉하되 죄책감은 주지 않는다.

function hasBatchim(word: string): boolean {
  const last = word.trim().slice(-1);
  const code = last.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

/** 두부야 / 계란아 */
export function vocative(name: string): string {
  return `${name}${hasBatchim(name) ? "아" : "야"}`;
}

export const copy = {
  appName: "얼른먹어",
  welcomeTitle: "찍으면 기한 등록,\n늦기 전에 ",
  welcomeHighlight: "얼른먹어!",
  welcomePoints: [
    "포장지 날짜를 찍으면 AI가 읽어줘",
    "챙길 게 있는 날만, 하루 한 번 알려줘",
    "기한 안에 챙기면 칭찬해줄게",
  ],
  welcomeFoot: "로그인 없이 바로 써요. 데이터는 이 폰에만 저장돼요",
  homeEmpty: "냉장고가 텅 비었네?\n첫 식품을 찍어봐 📸",
  homeFirstTip: "냉장고가 텅 비었네? 첫 식품을 찍어봐 📸",
  homeSwipeHint: "식품을 왼쪽으로 밀면 처리돼요",
  recognizing: ["글씨 읽는 중… 눈 비비는 중 👀", "날짜 찾는 중… 잠깐만 🔍", "포장지랑 눈싸움 중 👁️"],
  aiFailed: "글씨가 너무 흐려서 못 읽겠어 😵 직접 입력해줘!",
  aiOffline: "인터넷이 안 돼서 못 읽었어 📡 직접 입력해줘!",
  aiLimit: "오늘은 여기까지! 직접 입력해줘 🙏",
  aiBusy: "AI가 지금 너무 바빠 😮‍💨 직접 입력해줘!",
  aiUnavailable: "AI 인식을 아직 준비 중이야. 직접 입력해줘!",
  confirmAiHint: "연두 테두리 칸은 AI가 읽은 거야. 한 번만 확인해줘",
  needName: "이름을 적어줘",
  needDate: "표시 기한이나 제조일자 중 하나는 적어줘",
  needMyDeadline: "제조일자만 있으면 언제까지 먹을지 정해줘",
  saved: "냉장고에 넣었어! 🧊",
  disposed: "치웠어! 🎉",
  disclaimer: "표시 기한은 포장 기준이에요. 보관 상태에 따라 달라질 수 있어요.",
  noJudge: "앱은 기한을 대신 판단하지 않아요. 포장지 보관 안내를 보고 정해줘.",
  deleteConfirmTitle: "잘못 등록한 거 맞아?",
  deleteConfirmBody: "지우면 기록에도 남지 않아요.",
  dataNotice: "앱을 삭제하면 데이터도 사라져요",
  pickOneOffset: "하나는 골라줘",
  permissionOff: "알림이 꺼져 있어요 · 켜러 가기",
  cameraDenied: "카메라를 쓸 수 없어. 날짜를 직접 입력해줘!",
};
