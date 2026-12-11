import fs from "node:fs";
import path from "node:path";
import type { ConfigContext, ExpoConfig } from "expo/config";

// Firebase 설정 파일이 있을 때만 Firebase 플러그인을 켠다.
// 파일이 없으면 AI 인식만 비활성화되고 나머지 기능은 그대로 빌드된다.
const GOOGLE_SERVICES_FILE = "./google-services.json";
const hasFirebase = fs.existsSync(path.join(__dirname, GOOGLE_SERVICES_FILE));

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "얼른먹어",
  slug: "hurry-eat",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "hurryeat",
  userInterfaceStyle: "light",
  ios: {
    icon: "./assets/expo.icon",
    bundleIdentifier: "com.woojimmy.hurryeat",
  },
  android: {
    package: "com.woojimmy.hurryeat",
    adaptiveIcon: {
      backgroundColor: "#E6F4FE",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
    ...(hasFirebase ? { googleServicesFile: GOOGLE_SERVICES_FILE } : {}),
  },
  web: {
    output: "server",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#FBFCF5",
        image: "./assets/images/splash-icon.png",
        imageWidth: 76,
      },
    ],
    "expo-sqlite",
    [
      "expo-camera",
      {
        cameraPermission: "포장지 날짜를 찍으려면 카메라가 필요해요.",
        recordAudioAndroid: false,
        barcodeScannerEnabled: false,
      },
    ],
    ["expo-notifications", { color: "#C2E15E", defaultChannel: "daily" }],
    "@react-native-community/datetimepicker",
    ...(hasFirebase
      ? ["@react-native-firebase/app", "@react-native-firebase/app-check"]
      : []),
  ],
  extra: {
    ...config.extra,
    hasFirebase,
  },
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
