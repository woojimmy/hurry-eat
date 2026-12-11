// google-services.json이 없으면 Firebase 네이티브 모듈을 autolinking에서 뺀다.
// (App Check 모듈은 앱 시작 시 바로 초기화되어, Firebase 앱이 없으면 앱이 죽는다.)
const fs = require("node:fs");
const path = require("node:path");

const hasFirebase = fs.existsSync(path.join(__dirname, "google-services.json"));
const off = { platforms: { android: null, ios: null } };

module.exports = {
  dependencies: hasFirebase
    ? {}
    : {
        "@react-native-firebase/app": off,
        "@react-native-firebase/ai": off,
        "@react-native-firebase/app-check": off,
      },
};
