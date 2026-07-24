/**
 * LOOK Soft Beauty · 本机面部结构分析
 * 流程对齐原型：本机算 features → 请求后台博主特征库 → 本机匹配
 */
import {
  FaceLandmarker,
  FilesetResolver,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/+esm";
import { extractFaceAnalysis, FEATURE_KEYS } from "./faceFeatures.js";
import { assessPhotoQuality } from "./quality.js";
import { FEATURE_LABELS } from "./featureLabels.js";
import { rankCreators } from "./matching.js";
import { CREATORS } from "./creators.js";
import { prepareImageFromFile, getImageSize } from "./imageLoad.js";

const WASM_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm";
const MODEL_URL = new URL("../mediapipe/face_landmarker.task", import.meta.url).href;

const params = new URLSearchParams(location.search);
const fromMiniProgram = params.get("from") === "mp";
const fromH5Shell = params.get("from") === "h5";
const API_BASE = (params.get("api") || "https://lumii.dhfg.uno/").replace(/\/?$/, "/");
const MP_PREVIEW_MAX_BYTES = 1800 * 1024;
const MP_PREVIEW_MAX_EDGE = 720;

if (fromMiniProgram) {
  document.body.classList.add("mode-mp");
}
if (fromH5Shell) {
  document.body.classList.add("mode-h5");
}

function goBackToApp() {
  const appRoot = API_BASE.replace(/\/?$/, "/") + "app/";
  window.location.href = appRoot;
}

if (fromH5Shell) {
  const backBtn = document.createElement("button");
  backBtn.type = "button";
  backBtn.className = "h5-back-btn";
  backBtn.textContent = "← 返回";
  backBtn.addEventListener("click", goBackToApp);
  document.querySelector(".shell")?.prepend(backBtn);
}

const els = {
  preview: document.getElementById("preview"),
  previewWrap: document.getElementById("previewWrap"),
  uploadHint: document.getElementById("uploadHint"),
  uploadHit: document.getElementById("uploadHit"),
  hintCameraBtn: document.getElementById("hintCameraBtn"),
  pickBtn: document.getElementById("pickBtn"),
  cameraBtn: document.getElementById("cameraBtn"),
  runBtn: document.getElementById("runBtn"),
  fileInput: document.getElementById("fileInput"),
  cameraInput: document.getElementById("cameraInput"),
  fileMeta: document.getElementById("fileMeta"),
  panelBody: document.getElementById("panelBody"),
  statusBadge: document.getElementById("statusBadge"),
  sideTitle: document.querySelector(".side h2"),
};

let landmarkerPromise;
let currentImage;
let currentLandmarks;
let lastPayload;
let analyzing = false;
let creatorBank = [];
let creatorSource = "pending";

async function loadCreators() {
  // 优先直接打 FastAdmin（与 GitHub 原型一致：拉特征库，不是人脸原图）
  const urls = [
    API_BASE + "api/creator/index",
    "/api/creators",
  ];

  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) continue;
      const json = await res.json();
      const list = Array.isArray(json.list)
        ? json.list
        : (json.data && (json.data.list || json.data)) || [];
      const normalized = (Array.isArray(list) ? list : [])
        .map((row) => ({
          id: String(row.id),
          name: row.name || "",
          style: row.style || "",
          tip: row.tip || "",
          photo: row.photo || row.photo_url || "",
          homeUrl: row.douyin_url || row.tutorial_url || row.homeUrl || "",
          featureVector: row.featureVector || row.feature_vector || null,
        }))
        .filter((row) => row.featureVector && typeof row.featureVector === "object");

      if (normalized.length) {
        creatorBank = normalized;
        creatorSource = url.startsWith("http") ? API_BASE : "local-proxy";
        return creatorBank;
      }
    } catch (e) {
      console.warn("creators load failed", url, e);
    }
  }

  creatorBank = CREATORS.slice();
  creatorSource = "local-fallback";
  return creatorBank;
}

function loadLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_CDN);
      return FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_URL },
        runningMode: "IMAGE",
        numFaces: 2,
        minFaceDetectionConfidence: 0.6,
        minFacePresenceConfidence: 0.6,
        minTrackingConfidence: 0.6,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
    })().catch((err) => {
      landmarkerPromise = undefined;
      throw err;
    });
  }
  return landmarkerPromise;
}

function measureAverageLuminance(image, landmarks) {
  const canvas = document.createElement("canvas");
  const size = 64;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("当前环境无法读取照片像素");

  const xs = landmarks?.map((point) => point.x) ?? [];
  const ys = landmarks?.map((point) => point.y) ?? [];
  const minX = xs.length ? Math.max(0, Math.min(...xs) - 0.03) : 0;
  const maxX = xs.length ? Math.min(1, Math.max(...xs) + 0.03) : 1;
  const minY = ys.length ? Math.max(0, Math.min(...ys) - 0.03) : 0;
  const maxY = ys.length ? Math.min(1, Math.max(...ys) + 0.03) : 1;

  context.drawImage(
    image,
    minX * (image.naturalWidth || image.width),
    minY * (image.naturalHeight || image.height),
    (maxX - minX) * (image.naturalWidth || image.width),
    (maxY - minY) * (image.naturalHeight || image.height),
    0,
    0,
    size,
    size,
  );
  const pixels = context.getImageData(0, 0, size, size).data;
  let luminance = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    luminance += pixels[i] * 0.2126 + pixels[i + 1] * 0.7152 + pixels[i + 2] * 0.0722;
  }
  return luminance / (pixels.length / 4);
}

function setPreviewState(hasPhoto, analyzing) {
  if (els.previewWrap) {
    els.previewWrap.classList.toggle("has-photo", !!hasPhoto);
    els.previewWrap.classList.toggle("is-analyzing", !!analyzing);
  }
  if (els.uploadHint) {
    if (hasPhoto) {
      els.uploadHint.setAttribute("hidden", "");
      els.uploadHint.classList.add("is-gone");
    } else {
      els.uploadHint.removeAttribute("hidden");
      els.uploadHint.classList.remove("is-gone");
    }
  }
}

function drawPreview(image, landmarks) {
  const canvas = els.preview;
  const wrap = canvas?.parentElement;
  if (!canvas || !wrap) return false;

  let bounds = wrap.getBoundingClientRect();
  if (bounds.width < 2 || bounds.height < 2) {
    bounds = { width: 320, height: 400 };
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(bounds.width * dpr));
  canvas.height = Math.max(1, Math.round(bounds.height * dpr));
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, bounds.width, bounds.height);
  if (!image) return true;

  const { width: iw, height: ih } = getImageSize(image);
  if (!iw || !ih) return false;

  const scale = Math.min(bounds.width / iw, bounds.height / ih);
  const width = iw * scale;
  const height = ih * scale;
  const x = (bounds.width - width) / 2;
  const y = (bounds.height - height) / 2;
  ctx.drawImage(image, x, y, width, height);

  if (landmarks?.length) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.72)";
    ctx.lineWidth = 0.65;
    for (const point of landmarks) {
      ctx.beginPath();
      ctx.arc(x + point.x * width, y + point.y * height, 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  return true;
}

function schedulePreviewRedraw() {
  requestAnimationFrame(() => {
    drawPreview(currentImage, currentLandmarks);
    requestAnimationFrame(() => drawPreview(currentImage, currentLandmarks));
  });
}

function estimateDataUrlBytes(dataUrl) {
  const commaIndex = dataUrl.indexOf(",");
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function exportMiniProgramPreview() {
  const source = els.preview;
  if (!source || !source.width || !source.height) return "";

  const canvas = document.createElement("canvas");
  const scale = Math.min(1, MP_PREVIEW_MAX_EDGE / Math.max(source.width, source.height));
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));

  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

  const qualities = [0.82, 0.72, 0.62, 0.5, 0.4];
  let fallback = "";

  for (const quality of qualities) {
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    fallback = dataUrl;
    if (estimateDataUrlBytes(dataUrl) <= MP_PREVIEW_MAX_BYTES) {
      return dataUrl;
    }
  }

  return fallback;
}

function loadImageFromFile(file, fromCamera = false) {
  return prepareImageFromFile(file, { fromCamera });
}

function setStatus(kind, text, actionable) {
  els.statusBadge.hidden = !text;
  els.statusBadge.className = `status ${kind || ""}${actionable ? " is-action" : ""}`;
  els.statusBadge.textContent = text || "";
  els.statusBadge.onclick = actionable ? pickAnotherPhoto : null;
}

function pickAnotherPhoto() {
  els.fileInput.value = "";
  els.cameraInput.value = "";
  els.pickBtn.click();
}

function renderPanel({ issues, analysis, luminance, matches, error, quiet }) {
  if (error) {
    setStatus("warn", "换一张", true);
    if (els.sideTitle) els.sideTitle.textContent = "分析未完成";
    els.panelBody.innerHTML = `<div class="notice notice-error">${error}</div>`;
    return;
  }

  if (quiet) {
    setStatus("", "", false);
    if (els.sideTitle) els.sideTitle.textContent = "正在分析";
    els.panelBody.innerHTML =
      '<p class="empty">正在完成本机分析，请稍候…</p>';
    return;
  }

  const hardBlock = issues?.some(
    (i) => i.code === "no-face" || i.code === "multiple-faces",
  );

  if (hardBlock) {
    setStatus("warn", "换一张", true);
    if (els.sideTitle) els.sideTitle.textContent = "需要更清晰的正脸照";
    els.panelBody.innerHTML = issues
      .map((issue) => `<div class="notice notice-warn">${issue.message}</div>`)
      .join("");
    return;
  }

  const pass = !issues?.length;
  setStatus(pass ? "pass" : "warn", pass ? "完成" : "可优化", false);
    if (els.sideTitle) els.sideTitle.textContent = "你的寻妆参考";

  const notice = pass
    ? `<div class="notice notice-pass">已根据面部结构，为你找到更适合自己的妆容参考。</div>`
    : issues
        .map((issue) => `<div class="notice notice-warn">${issue.message}</div>`)
        .join("");

  const rows = analysis
    ? FEATURE_KEYS.map(
        (key) => `
      <div class="feature-row">
        <dt>${FEATURE_LABELS[key]}</dt>
        <dd>${analysis.features[key].toFixed(3)}</dd>
      </div>`,
      ).join("")
    : "";

  const matchHtml = matches?.length
    ? `<div class="section-label">推荐妆容参考博主</div>
       <div class="matches">${matches
         .map(
           (m, idx) => {
             const home = m.creator.homeUrl || "";
             const clickable = home ? "is-link" : "";
             return `
        <div class="match ${clickable}" data-home="${home.replace(/"/g, "&quot;")}">
          <div class="match-rank">${idx + 1}</div>
          <img class="match-avatar" src="${m.creator.photo || ""}" alt="" />
          <div class="match-body">
            <div class="match-top">
              <span class="match-name">${m.creator.name}</span>
              <span class="match-style">${m.creator.style}</span>
            </div>
            <p class="match-tip">${m.creator.tip || ""}</p>
            ${home ? '<p class="match-link">查看主页</p>' : ""}
          </div>
        </div>`;
           },
         )
         .join("")}</div>`
    : `<div class="notice notice-warn">暂时没有合适的妆容参考，请换一张清晰正脸照再试。</div>`;

  els.panelBody.innerHTML = `
    ${notice}
    ${
      analysis
        ? `<div class="section-label">面部比例</div>
           <dl class="feature-list">${rows}</dl>
           <p class="note">光线参考 ${Math.round(luminance)} / 255</p>
           ${matchHtml}
           <div class="actions-row">
             <button class="btn btn-ghost" type="button" id="againBtn">换一张继续</button>
           </div>`
        : ""
    }
  `;

  document.getElementById("againBtn")?.addEventListener("click", pickAnotherPhoto);

  els.panelBody.querySelectorAll(".match.is-link").forEach((node) => {
    node.addEventListener("click", () => {
      const home = node.getAttribute("data-home");
      openCreatorHome(home);
    });
  });
}

function openCreatorHome(url) {
  if (!url) return;
  if (window.wx?.miniProgram?.navigateTo) {
    wx.miniProgram.navigateTo({
      url: "/pages/webview/webview?url=" + encodeURIComponent(url),
    });
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

function yieldToUi() {
  return new Promise((resolve) => setTimeout(resolve, 16));
}

async function runAnalysis() {
  if (!currentImage) return;
  if (analyzing) return;

  analyzing = true;
  els.runBtn.disabled = true;
  els.runBtn.hidden = true;
  setPreviewState(true, true);
  renderPanel({ quiet: true });

  const detectTimeout = new Promise((_, reject) => {
    setTimeout(
      () => reject(new Error("分析超时，请换一张较小的照片或改用相册")),
      45000,
    );
  });

  try {
    const detection = await Promise.race([
      (async () => {
        await loadCreators();
        const landmarker = await loadLandmarker();
        await yieldToUi();
        return landmarker.detect(currentImage);
      })(),
      detectTimeout,
    ]);

    const faceCount = detection.faceLandmarks.length;
    const landmarks = faceCount === 1 ? detection.faceLandmarks[0] : undefined;
    currentLandmarks = landmarks;

    const { width: imgW, height: imgH } = getImageSize(currentImage);
    const luminance = measureAverageLuminance(currentImage, landmarks);
    let analysis;
    if (landmarks) {
      analysis = extractFaceAnalysis(landmarks, {
        width: imgW,
        height: imgH,
      });
    }

    const issues = assessPhotoQuality({
      faceCount,
      averageLuminance: luminance,
      pose: analysis?.pose,
    });

    drawPreview(currentImage, analysis ? landmarks : undefined);

    const hardFail = issues.some(
      (i) => i.code === "no-face" || i.code === "multiple-faces",
    );
    const matches =
      analysis && !hardFail
        ? rankCreators(analysis.features, creatorBank, 3)
        : [];

    const previewDataUrl = exportMiniProgramPreview();

    lastPayload = {
      features: analysis?.features || null,
      pose: analysis?.pose || null,
      luminance,
      issues,
      creatorSource,
      creatorCount: creatorBank.length,
      landmarks: landmarks
        ? landmarks.map((p) => ({ x: p.x, y: p.y, z: p.z || 0 }))
        : [],
      matches: matches.map((m) => ({
        id: m.creator.id,
        name: m.creator.name,
        style: m.creator.style,
        tip: m.creator.tip || "",
        photo: m.creator.photo || "",
        homeUrl: m.creator.homeUrl || "",
        distance: m.distance,
        reasons: m.reasons.map((r) => ({
          feature: r.feature,
          text: r.text,
          label: FEATURE_LABELS[r.feature] || r.feature,
        })),
      })),
      previewDataUrl,
      imageWidth: imgW,
      imageHeight: imgH,
      analyzedAt: Date.now(),
      disclaimer:
        "不评价颜值，只推荐适合。分析结果仅用于寻找更适合自己的妆容参考，照片仅在本机处理。",
      insights: analysis
        ? [
            {
              title: "脸型比例",
              desc: `长宽比约 ${analysis.features.faceAspectRatio.toFixed(2)}`,
              tip: "用于寻找轮廓节奏接近的妆容示范",
              tone: "peach",
            },
            {
              title: "五官布局",
              desc: `眼间距占脸宽约 ${(analysis.features.eyeSpacingRatio * 100).toFixed(0)}%`,
              tip: "帮助对照眉眼横向分布",
              tone: "matcha",
            },
            {
              title: "眼眉比例",
              desc: `眼部长宽比约 ${analysis.features.eyeAspectRatio.toFixed(2)}`,
              tip: "关注眼妆面积与拉长方式",
              tone: "honey",
            },
            {
              title: "面部轮廓",
              desc: `下颌/颧骨约 ${analysis.features.jawToCheekRatio.toFixed(2)}`,
              tip: "适合参考修容与阴影走向",
              tone: "rose",
            },
          ]
        : [],
    };

    // 本页就是完整结果，不再卡在「正在跳转」
    setPreviewState(true, false);
    drawPreview(currentImage, analysis ? landmarks : undefined);
    renderPanel({ issues, analysis, luminance, matches });

    els.runBtn.hidden = false;
    els.runBtn.disabled = false;
    els.runBtn.textContent = "重新分析";
  } catch (error) {
    console.error(error);
    currentLandmarks = undefined;
    lastPayload = null;
    setPreviewState(!!currentImage, false);
    drawPreview(currentImage, currentLandmarks);
    renderPanel({
      error: "分析暂时失败，请换一张清晰正面照后重试。",
    });
    els.runBtn.hidden = false;
    els.runBtn.disabled = false;
    els.runBtn.textContent = "重新分析";
  } finally {
    analyzing = false;
  }
}

async function onFile(file, fromCamera = false) {
  if (!file) return;
  els.fileInput.value = "";
  els.cameraInput.value = "";
  analyzing = false;
  setPreviewState(true, true);
  renderPanel({ quiet: true });
  try {
    currentImage = await loadImageFromFile(file, fromCamera);
    currentLandmarks = undefined;
    lastPayload = null;
    const { width, height } = getImageSize(currentImage);
    setPreviewState(true, true);
    els.fileMeta.textContent = `${width}×${height}`;
    schedulePreviewRedraw();
    await yieldToUi();
    await runAnalysis();
  } catch (error) {
    console.error(error);
    analyzing = false;
    currentImage = undefined;
    currentLandmarks = undefined;
    lastPayload = null;
    setPreviewState(false, false);
    els.fileMeta.textContent = "";
    drawPreview(undefined, undefined);
    renderPanel({
      error:
        (error && error.message) ||
        "照片读取失败，请换一张或改用相册选取后再试。",
    });
  }
}

els.pickBtn.addEventListener("click", () => els.fileInput.click());
els.cameraBtn.addEventListener("click", () => els.cameraInput.click());
els.uploadHit?.addEventListener("click", () => els.fileInput.click());
els.hintCameraBtn?.addEventListener("click", (event) => {
  event.stopPropagation();
  els.cameraInput.click();
});
els.fileInput.addEventListener("change", (e) => onFile(e.target.files?.[0], false));
els.cameraInput.addEventListener("change", (e) => onFile(e.target.files?.[0], true));
els.runBtn.addEventListener("click", runAnalysis);
window.addEventListener("resize", () => drawPreview(currentImage, currentLandmarks));
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && currentImage) schedulePreviewRedraw();
});
window.addEventListener("pageshow", () => {
  if (currentImage) schedulePreviewRedraw();
});

loadCreators().catch(() => {});
loadLandmarker().catch(() => {});
