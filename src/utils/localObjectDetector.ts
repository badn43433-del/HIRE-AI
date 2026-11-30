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
}

let modelPromise: Promise<any> | null = null;

async function getCocoSsdModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      const tf = await import("@tensorflow/tfjs");
      await tf.ready();
      const cocoSsd = await import("@tensorflow-models/coco-ssd");
      // mobilenet_v2 is significantly more accurate than lite_mobilenet_v2 for angled/partial devices
      return cocoSsd.load({ base: "mobilenet_v2" });
    })();
  }
  return modelPromise;
}

const PROHIBITED_DEVICES: Record<string, number> = {
  "cell phone": 0.20,
  "remote": 0.25,
  "laptop": 0.28,
  "book": 0.30,
  "tv": 0.35,
  "keyboard": 0.35,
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
    const model = await getCocoSsdModel();
    // Request more candidate boxes and lower minScore so partial/angled devices are caught
    const predictions: Array<{ class: string; score: number }> = await model.detect(video, 20, 0.18);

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
      } else if (pred.score >= 0.45 && pred.class === "person") {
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
  } catch {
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
}
