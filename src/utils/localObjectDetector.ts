/**
 * 100% Local In-Browser AI Object Detection (TensorFlow.js + COCO-SSD)
 * Detects mobile phones, tablets, secondary laptops, books, remotes, and multiple people
 * directly on the live webcam HTMLVideoElement without needing paid cloud APIs.
 */

export interface LocalVisionResult {
  ready: boolean;
  phoneDetected: boolean;
  unwantedDeviceLabel: string | null;
  phoneConfidence: number;
  personCount: number;
  multiplePeopleDetected: boolean;
  labels: string[];
  error?: string;
}

let modelPromise: Promise<any> | null = null;
let detectCanvas: HTMLCanvasElement | null = null;

async function getCocoSsdModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      const tf = await import("@tensorflow/tfjs");
      await tf.ready();
      const cocoSsd = await import("@tensorflow-models/coco-ssd");
      return cocoSsd.load({ base: "lite_mobilenet_v2" });
    })();
  }
  return modelPromise;
}

export function preloadObjectDetector(): void {
  void getCocoSsdModel().catch(() => {});
}

const PROHIBITED_DEVICES: Record<string, number> = {
  "cell phone": 0.15,
  "remote": 0.20,
  "laptop": 0.22,
  "book": 0.25,
  "tv": 0.30,
  "keyboard": 0.30,
};

export async function detectObjectsInVideo(video: HTMLVideoElement | null): Promise<LocalVisionResult> {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return {
      ready: false,
      phoneDetected: false,
      unwantedDeviceLabel: null,
      phoneConfidence: 0,
      personCount: 1,
      multiplePeopleDetected: false,
      labels: [],
    };
  }

  try {
    if (!detectCanvas) {
      detectCanvas = document.createElement("canvas");
    }
    detectCanvas.width = 640;
    detectCanvas.height = 360;
    const ctx = detectCanvas.getContext("2d");
    if (!ctx) {
      throw new Error("2D canvas context unavailable");
    }
    ctx.drawImage(video, 0, 0, detectCanvas.width, detectCanvas.height);

    const model = await getCocoSsdModel();
    const predictions: Array<{ class: string; score: number }> = await model.detect(detectCanvas, 25, 0.15);

    let phoneDetected = false;
    let unwantedDeviceLabel: string | null = null;
    let phoneConfidence = 0;
    let personCount = 0;
    const labels: string[] = [];

    for (const pred of predictions) {
      const minThreshold = PROHIBITED_DEVICES[pred.class];
      if (minThreshold !== undefined && pred.score >= minThreshold) {
        phoneDetected = true;
        if (pred.score > phoneConfidence) {
          phoneConfidence = pred.score;
          unwantedDeviceLabel = pred.class;
        }
        labels.push(`${pred.class} (${Math.round(pred.score * 100)}%)`);
      } else if (pred.score >= 0.40 && pred.class === "person") {
        personCount += 1;
        labels.push(`${pred.class} (${Math.round(pred.score * 100)}%)`);
      }
    }

    return {
      ready: true,
      phoneDetected,
      unwantedDeviceLabel,
      phoneConfidence,
      personCount,
      multiplePeopleDetected: personCount > 1,
      labels,
    };
  } catch (err: any) {
    modelPromise = null;
    return {
      ready: false,
      phoneDetected: false,
      unwantedDeviceLabel: null,
      phoneConfidence: 0,
      personCount: 1,
      multiplePeopleDetected: false,
      labels: [],
      error: err?.message || "Local AI vision failed to load",
    };
  }
}
