// Firebase AI Logic + App Check. google-services.json으로 빌드했을 때만 recognize.ts가 불러온다.
import {
  AIError,
  AIErrorCode,
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  Schema,
  type GenerationConfig,
} from "@react-native-firebase/ai";
import { getApp } from "@react-native-firebase/app";
import {
  initializeAppCheck,
  ReactNativeFirebaseAppCheckProvider,
  type AppCheck,
} from "@react-native-firebase/app-check";

const responseSchema = Schema.object({
  properties: {
    expiry_date: Schema.string({ nullable: true, description: "소비기한 또는 유통기한, YYYY-MM-DD" }),
    expiry_type: Schema.enumString({ enum: ["use_by", "best_before"], nullable: true }),
    manufactured_date: Schema.string({ nullable: true, description: "제조일자, YYYY-MM-DD" }),
    date_source: Schema.enumString({ enum: ["printed_label", "date_only"] }),
    name: Schema.string({ nullable: true }),
    brand: Schema.string({ nullable: true }),
    confidence: Schema.number(),
  },
});

let appCheck: AppCheck | null = null;

/** App Check: 개발 빌드는 디버그 프로바이더, 릴리스는 Play Integrity. */
export function setupFirebase() {
  const app = getApp();
  if (!appCheck) {
    const provider = new ReactNativeFirebaseAppCheckProvider();
    provider.configure({
      android: { provider: __DEV__ ? "debug" : "playIntegrity" },
      apple: { provider: __DEV__ ? "debug" : "appAttestWithDeviceCheckFallback" },
    });
    appCheck = initializeAppCheck(app, { provider, isTokenAutoRefreshEnabled: true });
  }
  return { app, appCheck };
}

/** 프롬프트와 JPEG(base64)를 보내 JSON 문자열을 받는다. */
export async function generate(model: string, prompt: string, base64Jpeg: string): Promise<string> {
  const fb = setupFirebase();
  const ai = getAI(fb.app, { backend: new GoogleAIBackend(), appCheck: fb.appCheck });
  const generationConfig: GenerationConfig = {
    temperature: 0,
    responseMimeType: "application/json",
    responseSchema,
    ...(model.startsWith("gemini-2.5") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
  };
  const result = await getGenerativeModel(ai, { model, generationConfig }).generateContent([
    prompt,
    { type: "inlineData", inlineData: { mimeType: "image/jpeg", data: base64Jpeg } },
  ]);
  return result.response.text();
}

export function classifyError(e: unknown): "offline" | "busy" | null {
  if (!(e instanceof AIError)) return null;
  if (e.code === AIErrorCode.FETCH_ERROR) return "offline";
  if (e.customErrorData?.status === 429) return "busy";
  return null;
}
