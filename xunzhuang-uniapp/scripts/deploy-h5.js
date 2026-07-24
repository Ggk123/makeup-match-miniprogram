/**

 * 将 uni-app H5 构建产物 + face 分析页部署到 api/public/app/

 * 完整 H5 程序：https://lumii.dhfg.uno/app/

 * 分析页：     https://lumii.dhfg.uno/app/face/

 */

const fs = require("fs");

const path = require("path");



const root = path.join(__dirname, "..");

const srcCandidates = [

  path.join(root, "dist", "build", "h5"),

  path.join(root, "unpackage", "dist", "build", "h5"),

];

const faceSrc = path.join(root, "face");

const dst = path.resolve(root, "..", "api", "public", "app");



function copyDir(from, to) {

  fs.mkdirSync(to, { recursive: true });

  for (const name of fs.readdirSync(from)) {

    if (name === "face.zip") continue;

    const s = path.join(from, name);

    const d = path.join(to, name);

    const st = fs.statSync(s);

    if (st.isDirectory()) copyDir(s, d);

    else fs.copyFileSync(s, d);

  }

}



const src = srcCandidates.find((p) => fs.existsSync(path.join(p, "index.html")));

if (!src) {

  console.error("未找到 H5 构建产物。请先执行: npm run build:h5");

  console.error("或在 HBuilderX：发行 → 网站-H5，产物一般在 unpackage/dist/build/h5");

  process.exit(1);

}



if (!fs.existsSync(path.join(faceSrc, "index.html"))) {

  console.error("未找到分析页源码: xunzhuang-uniapp/face/");

  process.exit(1);

}



fs.rmSync(dst, { recursive: true, force: true });

copyDir(src, dst);

copyDir(faceSrc, path.join(dst, "face"));

console.log("[寻妆] H5 已部署到:", dst);

console.log("[寻妆] 站点: https://lumii.dhfg.uno/app/");

console.log("[寻妆] 分析: https://lumii.dhfg.uno/app/face/");


