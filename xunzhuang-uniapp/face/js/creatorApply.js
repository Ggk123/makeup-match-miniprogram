/**
 * LOOK · 博主入驻申请
 */
import {
  FaceLandmarker,
  FilesetResolver,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/+esm";
import { extractFaceAnalysis, FEATURE_KEYS } from "./faceFeatures.js";
import { assessPhotoQuality } from "./quality.js";
import { FEATURE_LABELS } from "./featureLabels.js";
import { prepareImageFromFile, getImageSize } from "./imageLoad.js";

const WASM_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm";
const MODEL_URL = new URL("../mediapipe/face_landmarker.task", import.meta.url).href;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const CONSENT_VERSION = "v1";

const params = new URLSearchParams(location.search);
const API_BASE = (params.get("api") || "https://lumii.dhfg.uno/").replace(/\/?$/, "/");

const els = {
  form: document.getElementById("applyForm"),
  preview: document.getElementById("preview"),
  previewWrap: document.getElementById("previewWrap"),
  uploadHint: document.getElementById("uploadHint"),
  uploadHit: document.getElementById("uploadHit"),
  hintCameraBtn: document.getElementById("hintCameraBtn"),
  uploadActions: document.getElementById("uploadActions"),
  featurePanel: document.getElementById("featurePanel"),
  pickBtn: document.getElementById("pickBtn"),
  cameraBtn: document.getElementById("cameraBtn"),
  fileInput: document.getElementById("fileInput"),
  cameraInput: document.getElementById("cameraInput"),
  nameInput: document.getElementById("nameInput"),
  emailInput: document.getElementById("emailInput"),
  douyinInput: document.getElementById("douyinInput"),
  tutorialInput: document.getElementById("tutorialInput"),
  styleInput: document.getElementById("styleInput"),
  tipInput: document.getElementById("tipInput"),
  consentInput: document.getElementById("consentInput"),
  formError: document.getElementById("formError"),
  submitBtn: document.getElementById("submitBtn"),
  cancelBtn: document.getElementById("cancelBtn"),
  successView: document.getElementById("successView"),
  successHomeBtn: document.getElementById("successHomeBtn"),
};

let landmarkerPromise;
let currentImage;
let currentLandmarks;
let analyzedPhoto;
let analyzing = false;
let submitting = false;

function isDouyinUrl(value) {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      (url.hostname === "douyin.com" || url.hostname.endsWith(".douyin.com"))
    );
  } catch {
    return false;
  }
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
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

function setPhotoState(hasPhoto) {
  els.pickBtn.textContent = hasPhoto ? "更换" : "相册选取";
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
  setPhotoState(!!hasPhoto);
}

function setFormError(message) {
  if (!message) {
    els.formError.hidden = true;
    els.formError.textContent = "";
    return;
  }
  els.formError.hidden = false;
  els.formError.textContent = message;
}

function updateSubmitState() {
  const ready =
    analyzedPhoto &&
    els.consentInput.checked &&
    !analyzing &&
    !submitting;
  els.submitBtn.disabled = !ready;
}

function drawPreview(image, landmarks) {
  const canvas = els.preview;
  const wrap = canvas?.parentElement;
  if (!canvas || !wrap) return;
  const bounds = wrap.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(bounds.width * dpr);
  canvas.height = Math.round(bounds.height * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, bounds.width, bounds.height);
  if (!image) return;

  const { width: iw, height: ih } = getImageSize(image);
  if (!iw || !ih) return;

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
}

function loadImageFromFile(file) {
  return prepareImageFromFile(file);
}

function renderFeaturePanel(analysis) {
  if (!analysis) {
    els.featurePanel.hidden = true;
    els.featurePanel.innerHTML = "";
    return;
  }

  const rows = FEATURE_KEYS.map(
    (key) => `
      <div class="feature-row">
        <dt>${FEATURE_LABELS[key]}</dt>
        <dd>${analysis.features[key].toFixed(3)}</dd>
      </div>`,
  ).join("");

  els.featurePanel.innerHTML = `<dl class="feature-list">${rows}</dl>`;
  els.featurePanel.hidden = false;
}

function showSuccessView() {
  els.form.hidden = true;
  if (els.successView) els.successView.hidden = false;
}

function onSubmitSuccess() {
  submitting = false;
  els.submitBtn.textContent = "提交审核";
  updateSubmitState();
  showSuccessView();
}

function goHome() {
  const mp = window.wx && window.wx.miniProgram;
  if (mp && mp.switchTab) {
    mp.switchTab({ url: "/pages/index/index" });
    return;
  }
  goBack();
}

async function analyzePhoto(file) {
  analyzing = true;
  analyzedPhoto = undefined;
  currentLandmarks = undefined;
  setPreviewState(true, true);
  setFormError("");
  renderFeaturePanel(null);
  updateSubmitState();

  if (file.size > MAX_PHOTO_BYTES) {
    setFormError("照片不能超过 5 MB");
    analyzing = false;
    updateSubmitState();
    return;
  }

  try {
    setPreviewState(true, true);
    currentImage = await loadImageFromFile(file);
    drawPreview(currentImage);

    const landmarker = await loadLandmarker();
    const detection = landmarker.detect(currentImage);
    const faceCount = detection.faceLandmarks.length;
    const landmarks = faceCount === 1 ? detection.faceLandmarks[0] : undefined;
    currentLandmarks = landmarks;

    const luminance = measureAverageLuminance(currentImage, landmarks);
    const analysis = landmarks
      ? extractFaceAnalysis(landmarks, {
          width: getImageSize(currentImage).width,
          height: getImageSize(currentImage).height,
        })
      : undefined;

    const issues = assessPhotoQuality({
      faceCount,
      averageLuminance: luminance,
      pose: analysis?.pose,
    });

    const hardBlock = issues.some(
      (issue) => issue.code === "no-face" || issue.code === "multiple-faces",
    );

    drawPreview(currentImage, analysis && !hardBlock ? landmarks : undefined);

    if (analysis && !hardBlock) {
      analyzedPhoto = { file, analysis, luminance };
      renderFeaturePanel(analysis);
    } else {
      analyzedPhoto = undefined;
      renderFeaturePanel(null);
      const firstIssue = issues[0];
      setFormError(firstIssue?.message || "请换一张清晰正脸照");
    }
  } catch (error) {
    console.error(error);
    analyzedPhoto = undefined;
    renderFeaturePanel(null);
    setFormError("照片分析失败，请换一张清晰正脸照");
  } finally {
    setPreviewState(!!currentImage, false);
    analyzing = false;
    updateSubmitState();
  }
}

async function onFileSelected(file) {
  if (!file) return;
  els.fileInput.value = "";
  els.cameraInput.value = "";
  await analyzePhoto(file);
}

async function submitApplication(event) {
  event.preventDefault();
  setFormError("");

  const name = els.nameInput.value.trim();
  const contactEmail = els.emailInput.value.trim();
  const douyinUrl = els.douyinInput.value.trim();
  const tutorialUrl = els.tutorialInput.value.trim();

  if (!name) return setFormError("请填写博主名称");
  if (!isEmail(contactEmail)) return setFormError("请填写有效的联系邮箱");
  if (!isDouyinUrl(douyinUrl)) return setFormError("请填写有效的抖音主页链接");
  if (tutorialUrl && !isDouyinUrl(tutorialUrl)) {
    return setFormError("代表教程需要填写抖音链接");
  }
  if (!analyzedPhoto) return setFormError("请先上传并通过参考照分析");
  if (!els.consentInput.checked) return setFormError("请确认授权声明");

  submitting = true;
  updateSubmitState();
  els.submitBtn.textContent = "提交中";

  try {
    const body = new FormData();
    body.set("name", name);
    body.set("contactEmail", contactEmail);
    body.set("douyinUrl", douyinUrl);
    body.set("tutorialUrl", tutorialUrl);
    body.set("style", els.styleInput.value.trim());
    body.set("tip", els.tipInput.value.trim());
    body.set("referencePhoto", analyzedPhoto.file);
    body.set("featureVector", JSON.stringify(analyzedPhoto.analysis.features));
    body.set(
      "qualityMetrics",
      JSON.stringify({
        averageLuminance: analyzedPhoto.luminance,
        pose: analyzedPhoto.analysis.pose,
      }),
    );
    body.set("consentVersion", CONSENT_VERSION);

    const res = await fetch(API_BASE + "api/creator/submit", {
      method: "POST",
      body,
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok || json.code !== 1) {
      throw new Error(json.msg || "提交失败，请稍后重试");
    }

    onSubmitSuccess();
  } catch (error) {
    console.error(error);
    setFormError(error instanceof Error ? error.message : "提交失败，请稍后重试");
    submitting = false;
    els.submitBtn.textContent = "提交审核";
    updateSubmitState();
  }
}

function pickPhoto() {
  els.fileInput.click();
}

function openCamera() {
  els.cameraInput.click();
}

els.pickBtn.addEventListener("click", pickPhoto);
els.cameraBtn.addEventListener("click", openCamera);
els.uploadHit?.addEventListener("click", pickPhoto);
els.hintCameraBtn?.addEventListener("click", (event) => {
  event.stopPropagation();
  openCamera();
});
els.fileInput.addEventListener("change", (e) => onFileSelected(e.target.files?.[0]));
els.cameraInput.addEventListener("change", (e) => onFileSelected(e.target.files?.[0]));
els.consentInput.addEventListener("change", updateSubmitState);
els.form.addEventListener("submit", submitApplication);
function goBack() {
  const mp = window.wx && window.wx.miniProgram;
  if (mp && mp.navigateBack) {
    mp.navigateBack({ delta: 1 });
    return;
  }
  history.back();
}

els.cancelBtn.addEventListener("click", goBack);
els.successHomeBtn?.addEventListener("click", goHome);
window.addEventListener("resize", () =>
  drawPreview(currentImage, currentLandmarks),
);

loadLandmarker().catch(() => {});
