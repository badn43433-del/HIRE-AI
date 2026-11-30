/**
 * Analyzes a live HTMLVideoElement frame via an offscreen canvas to detect
 * whether a physical camera shutter is closed, the lens is covered, or the
 * driver is outputting a solid black frame.
 */
export interface FrameCheckResult {
  ready: boolean;
  isBlackFrame: boolean;
  avgLuma: number;
  maxLuma: number;
}

let sharedCanvas: HTMLCanvasElement | null = null;

export function analyzeVideoFrameLuma(video: HTMLVideoElement | null): FrameCheckResult {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return { ready: false, isBlackFrame: false, avgLuma: 0, maxLuma: 0 };
  }

  try {
    if (!sharedCanvas) {
      sharedCanvas = document.createElement("canvas");
      sharedCanvas.width = 64;
      sharedCanvas.height = 36;
    }
    const ctx = sharedCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      return { ready: false, isBlackFrame: false, avgLuma: 0, maxLuma: 0 };
    }

    ctx.drawImage(video, 0, 0, sharedCanvas.width, sharedCanvas.height);
    const { data } = ctx.getImageData(0, 0, sharedCanvas.width, sharedCanvas.height);

    let totalLuma = 0;
    let maxLuma = 0;
    const pixelCount = data.length / 4;

    for (let i = 0; i < data.length; i += 4) {
      const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      totalLuma += luma;
      if (luma > maxLuma) maxLuma = luma;
    }

    const avgLuma = pixelCount > 0 ? totalLuma / pixelCount : 0;
    // Closed physical shutter / covered lens produces near-zero luma across the entire frame
    const isBlackFrame = avgLuma < 8 && maxLuma < 24;

    return { ready: true, isBlackFrame, avgLuma, maxLuma };
  } catch {
    return { ready: false, isBlackFrame: false, avgLuma: 0, maxLuma: 0 };
  }
}

let captureCanvas: HTMLCanvasElement | null = null;

export function captureVideoFrameBase64(video: HTMLVideoElement | null, width = 480, height = 270): string | null {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  try {
    if (!captureCanvas) {
      captureCanvas = document.createElement("canvas");
    }
    captureCanvas.width = width;
    captureCanvas.height = height;
    const ctx = captureCanvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, width, height);
    return captureCanvas.toDataURL("image/jpeg", 0.72);
  } catch {
    return null;
  }
}
