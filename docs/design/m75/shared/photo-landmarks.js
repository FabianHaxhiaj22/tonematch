/*
 * Optional: run the real MediaPipe Face Landmarker on the reviewer's own photo, so the analysis
 * prototype can be judged on a real face. The photo never leaves this tab: it's read from the
 * file input, drawn in the page and released with "Remove my photo".
 *
 * PROTOTYPE ONLY: the library, WASM and model are fetched from jsDelivr / Google Storage here
 * (same version and model URL as scripts/models.lock.json). The app self-hosts all of them
 * (SPEC §4) and runs detection in a Web Worker; this file runs it on the main thread for brevity.
 */
(function () {
const VER = "1.2.3";
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
// Region indices from src/lib/analysis/config.ts (D-024, D-023).
const RIGHT_CHEEK = [101, 100, 142, 203, 206, 205];
const LEFT_CHEEK = [330, 329, 371, 423, 426, 425];
const FOREHEAD_LOW = [69, 108, 151, 337, 299];
const FOREHEAD_RING_ABOVE = [67, 109, 10, 338, 297];
const FOREHEAD_HEIGHT_FRACTION = 0.5;

let landmarkerP = null, TESS = null, lastUrl = null;

function load(onStatus) {
  if (!landmarkerP) {
    landmarkerP = (async () => {
      onStatus && onStatus("Loading the analysis tool (prototype: from a CDN)");
      const vision = await import(`${CDN}/vision_bundle.mjs`);
      const fileset = await vision.FilesetResolver.forVisionTasks(`${CDN}/wasm`);
      const lm = await vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL, delegate: "CPU" },
        runningMode: "IMAGE", numFaces: 2,
      });
      TESS = vision.FaceLandmarker.FACE_LANDMARKS_TESSELATION;
      return lm;
    })();
    landmarkerP.catch(() => { landmarkerP = null; });
  }
  return landmarkerP;
}

async function analyse(file, onStatus) {
  if (lastUrl) URL.revokeObjectURL(lastUrl);
  lastUrl = URL.createObjectURL(file);
  const img = new Image();
  img.src = lastUrl; await img.decode();
  const landmarker = await load(onStatus);
  onStatus && onStatus("Finding your face");
  const res = landmarker.detect(img);
  const faces = res.faceLandmarks || [];
  if (faces.length !== 1) return { img, error: faces.length ? "MULTIPLE_FACES" : "NO_FACE" };
  const raw = faces[0];
  const points = raw.map((p) => ({ x: p.x, y: p.y, z: -p.z }));
  const seen = new Set(), edges = [];
  for (const c of TESS) { const a = Math.min(c.start, c.end), b = Math.max(c.start, c.end), k = a * 1000 + b; if (!seen.has(k)) { seen.add(k); edges.push([a, b]); } }
  const pick = (ids) => ids.map((i) => points[i]);
  const forehead = FOREHEAD_LOW.map((i, j) => points[i]).concat(
    FOREHEAD_LOW.map((i, j) => {
      const lo = points[i], hi = points[FOREHEAD_RING_ABOVE[j]];
      return { x: lo.x + (hi.x - lo.x) * FOREHEAD_HEIGHT_FRACTION, y: lo.y + (hi.y - lo.y) * FOREHEAD_HEIGHT_FRACTION };
    }).reverse());
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const lm = {
    kind: "photo", points, edges, cx, cy, centre: points[4] || { x: cx, y: cy },
    regions: { rightCheek: window.TM.convexHull(pick(RIGHT_CHEEK)), leftCheek: window.TM.convexHull(pick(LEFT_CHEEK)), forehead },
  };
  const samples = window.TM.sampleRegions(img, lm.regions);
  return { img, lm, samples };
}

function release() { if (lastUrl) URL.revokeObjectURL(lastUrl); lastUrl = null; }

window.TMPhoto = { analyse, release };
window.dispatchEvent(new CustomEvent("tm:photo-ready"));
})();
