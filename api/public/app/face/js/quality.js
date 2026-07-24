/** 与 makeup-match-prototype/src/domain/quality.ts 对齐 */

export function assessPhotoQuality(input) {
  if (input.faceCount === 0) {
    return [{ code: "no-face", message: "没有检测到清晰人脸，请换一张正面照片。" }];
  }

  if (input.faceCount > 1) {
    return [
      {
        code: "multiple-faces",
        message: "照片中有多张人脸，请只保留本人正面照。",
      },
    ];
  }

  const issues = [];
  const pose = input.pose;

  if (input.averageLuminance < 55) {
    issues.push({ code: "too-dark", message: "照片偏暗，请在光线均匀的位置重拍。" });
  }
  if (pose && pose.faceWidthInImage < 0.25) {
    issues.push({ code: "too-small", message: "人脸在画面中太小，请靠近一些。" });
  }
  if (pose && Math.abs(pose.rollDegrees) > 10) {
    issues.push({ code: "tilted", message: "头部倾斜较明显，请尽量摆正。" });
  }
  if (pose && pose.yawAsymmetry > 0.18) {
    issues.push({ code: "side-facing", message: "侧脸角度较大，请正对镜头。" });
  }
  if (pose && pose.mouthOpenRatio > 0.04) {
    issues.push({
      code: "expressive-mouth",
      message: "嘴部张开较明显，请自然闭合嘴唇。",
    });
  }

  return issues;
}
