/**
 * H5 手机拍照常为超大图；部分浏览器 decode / bitmap 会卡死。
 * 统一：移动端走 Image 缩小；桌面端可用 createImageBitmap。
 * 只产出 Canvas，不走 toDataURL。
 */
const MAX_ANALYZE_EDGE = 960;
const PREPARE_TIMEOUT_MS = 15000;

function isMobileBrowser() {
  return (
    ("ontouchstart" in window && navigator.maxTouchPoints > 0) ||
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent,
    )
  );
}

function withTimeout(promise, ms, message) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function yieldToUi() {
  return new Promise((resolve) => setTimeout(resolve, 16));
}

function scaledSize(width, height) {
  const scale = Math.min(1, MAX_ANALYZE_EDGE / Math.max(width, height, 1));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function drawToCanvas(source, width, height) {
  const size = scaledSize(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("当前环境无法处理照片");
  ctx.drawImage(source, 0, 0, size.width, size.height);
  return canvas;
}

function loadViaObjectUrl(file) {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      try {
        if (!image.naturalWidth || !image.naturalHeight) {
          reject(new Error("图片尺寸无效"));
          return;
        }
        resolve(
          drawToCanvas(image, image.naturalWidth, image.naturalHeight),
        );
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("无法读取图片，请改用相册选取"));
    };
    image.src = url;
  });
}

async function loadViaBitmap(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, {
      resizeWidth: MAX_ANALYZE_EDGE,
      resizeQuality: "medium",
    });
  } catch (_) {
    bitmap = await createImageBitmap(file);
  }
  try {
    await yieldToUi();
    return drawToCanvas(bitmap, bitmap.width, bitmap.height);
  } finally {
    if (typeof bitmap.close === "function") bitmap.close();
  }
}

/** 从相机返回时页面可能刚恢复可见，稍等再解码更稳 */
async function waitForPageVisible() {
  if (!document.hidden) return;
  await new Promise((resolve) => {
    const done = () => {
      if (!document.hidden) {
        document.removeEventListener("visibilitychange", done);
        resolve();
      }
    };
    document.addEventListener("visibilitychange", done);
    setTimeout(resolve, 800);
  });
  await yieldToUi();
}

/**
 * @param {File|Blob} file
 * @param {{ fromCamera?: boolean }} [options]
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function prepareImageFromFile(file, options = {}) {
  if (!file) throw new Error("未选择图片");
  if (!file.size) throw new Error("照片为空，请重新拍摄或改用相册");

  const task = (async () => {
    if (options.fromCamera) {
      await waitForPageVisible();
    }
    await yieldToUi();

    // H5 手机端统一走 Image，避免各浏览器 createImageBitmap 差异
    if (isMobileBrowser()) {
      return loadViaObjectUrl(file);
    }

    if (typeof createImageBitmap === "function") {
      try {
        return await loadViaBitmap(file);
      } catch (err) {
        console.warn("[寻妆] createImageBitmap 失败，回退 Image", err);
      }
    }

    return loadViaObjectUrl(file);
  })();

  return withTimeout(
    task,
    PREPARE_TIMEOUT_MS,
    "照片处理超时，请改用相册选取后再试",
  );
}

/** 统一取宽高（兼容 Image / Canvas） */
export function getImageSize(source) {
  if (!source) return { width: 0, height: 0 };
  return {
    width: source.naturalWidth || source.width || 0,
    height: source.naturalHeight || source.height || 0,
  };
}
