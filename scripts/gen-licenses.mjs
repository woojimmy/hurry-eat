// 오픈소스 라이선스 화면 데이터를 만든다. 의존성을 바꾼 뒤 `node scripts/gen-licenses.mjs`로 다시 생성한다.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

const fontLicense = fs.readFileSync(
  path.join(root, "node_modules/@expo-google-fonts/black-han-sans/LICENSE_FONT"),
  "utf8",
);
// 첫 줄(저작권 표시)을 빼면 OFL 1.1 전문이다.
const ofl = fontLicense.split("\n").slice(1).join("\n").trim();

const fonts = [
  { name: "Black Han Sans", copyright: "Copyright 2015 The Black Han Sans Project Authors (https://github.com/zesstype/Black-Han-Sans)" },
  { name: "Pretendard", copyright: "Copyright (c) 2021, Kil Hyung-jin (https://github.com/orioncactus/pretendard), with Reserved Font Name Pretendard." },
];

const libraries = Object.keys(pkg.dependencies)
  .sort()
  .map((name) => {
    const p = JSON.parse(fs.readFileSync(path.join(root, "node_modules", name, "package.json"), "utf8"));
    const license = typeof p.license === "string" ? p.license : (p.license?.type ?? "UNKNOWN");
    return { name, version: p.version, license };
  });

const out = `// 자동 생성 파일: node scripts/gen-licenses.mjs
export const FONTS = ${JSON.stringify(fonts, null, 2)};

export const OFL_TEXT = ${JSON.stringify(ofl)};

export const LIBRARIES = ${JSON.stringify(libraries, null, 2)};
`;
fs.writeFileSync(path.join(root, "src/copy/licenses.ts"), out);
console.log(`licenses: ${libraries.length} libraries`);
