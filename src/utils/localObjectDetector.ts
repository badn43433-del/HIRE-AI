/**
 * 100% Local In-Browser AI Object Detection (TensorFlow.js + COCO-SSD)
 * Detects mobile phones ("cell phone") and multiple people ("person")
 * directly on the live webcam HTMLVideoElement without needing paid cloud APIs.
 */

export interface LocalVisionResult {
  ready: boolean;
  phoneDetected: boolean;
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
      return cocoSsd.load({ base: "lite_mobilenet_v2" });
    })();
  }
  return modelPromise;
}

export async function detectObjectsInVideo(video: HTMLVideoElement | null): Promise<LocalVisionResult> {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return {
      ready: false,
      phoneDetected: false,
      phoneConfidence: 0,
      personCount: 1,
      multiplePeopleDetected: false,
      labels: [],
    };
  }

  try {
    const model = await getCocoSsdModel();
    const predictions: Array<{ class: string; score: number }> = await model.detect(video);

    let phoneDetected = false;
    let phoneConfidence = 0;
    let personCount = 0;
    const labels: string[] = [];

    for (const pred of predictions) {
      if (pred.score >= 0.35 && pred.class === "cell phone") {
        phoneDetected = true;
        phoneConfidence = Math.max(phoneConfidence, pred.score);
        labels.push(`${pred.class} (${Math.round(pred.score * 100)}%)`);
      } else if (pred.score >= 0.45 && pred.class === "person") {
        personCount += 1;
        labels.push(`${pred.class} (${Math.round(pred.score * 100)}%)`);
      }
    }

    return {
      ready: true,
      phoneDetected,
      phoneConfidence,
      personCount,
      multiplePeopleDetected: personCount > 1,
      labels,
    };
  } catch {
    return {
      ready: false,
      phoneDetected: false,
      phoneConfidence: 0,
      personCount: 1,
      multiplePeopleDetected: false,
      labels: [],
    };
  }
}
