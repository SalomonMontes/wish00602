import * as THREE from "three";

import {
  BLOCKS,
  BlockDef,
  RenderGeometry,
  TEXTURE_LAYERS,
  TextureName,
} from "./blocks";

export const TEXTURE_SIZE = 16;

/** Vanilla animation speed: frametime 2 ticks */
const ANIM_FPS = 10;

/** Animated layer: frames live in consecutive layers starting at `first` */
export type LayerAnimation = {
  layer: number;
  first: number;
  frames: number;
  fps: number;
};

export type BlockTextures = {
  array: THREE.DataArrayTexture;
  animations: LayerAnimation[];
  /** 16x16 RGBA pixels of every base layer, for UI icons */
  icons: Map<TextureName, ImageData>;
};

function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function setPx(
  data: Uint8ClampedArray,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a = 255
) {
  if (x < 0 || y < 0 || x >= TEXTURE_SIZE || y >= TEXTURE_SIZE) return;
  const i = (y * TEXTURE_SIZE + x) * 4;
  data[i] = r;
  data[i + 1] = g;
  data[i + 2] = b;
  data[i + 3] = a;
}

function noiseFill(
  data: Uint8ClampedArray,
  base: [number, number, number],
  variance: number,
  seed: number,
  alpha = 255
) {
  for (let y = 0; y < TEXTURE_SIZE; y++) {
    for (let x = 0; x < TEXTURE_SIZE; x++) {
      const n = (rand(seed + x * 17 + y * 31) - 0.5) * variance;
      setPx(
        data,
        x,
        y,
        Math.max(0, Math.min(255, base[0] + n)),
        Math.max(0, Math.min(255, base[1] + n)),
        Math.max(0, Math.min(255, base[2] + n)),
        alpha
      );
    }
  }
}

function addSpeckles(
  data: Uint8ClampedArray,
  color: [number, number, number],
  count: number,
  seed: number,
  size = 1
) {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rand(seed + i * 3) * TEXTURE_SIZE);
    const y = Math.floor(rand(seed + i * 3 + 1) * TEXTURE_SIZE);
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        setPx(data, x + dx, y + dy, color[0], color[1], color[2]);
      }
    }
  }
}

function makeImageData(): ImageData {
  return new ImageData(TEXTURE_SIZE, TEXTURE_SIZE);
}

function genTexture(name: TextureName): ImageData[] {
  const frames: ImageData[] = [];
  const base = makeImageData();
  const d = base.data;

  switch (name) {
    case "grass":
      noiseFill(d, [70, 140, 40], 30, 1);
      addSpeckles(d, [50, 110, 30], 12, 2);
      frames.push(base);
      break;
    case "grass_side":
      noiseFill(d, [110, 80, 50], 20, 3); // dirt lower
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < TEXTURE_SIZE; x++) {
          const n = (rand(4 + x + y * 7) - 0.5) * 20;
          setPx(d, x, y, 70 + n, 140 + n, 40 + n);
        }
      }
      frames.push(base);
      break;
    case "snow_grass_side":
      noiseFill(d, [110, 80, 50], 20, 5);
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < TEXTURE_SIZE; x++) {
          const n = (rand(6 + x + y) - 0.5) * 15;
          setPx(d, x, y, 230 + n, 235 + n, 245 + n);
        }
      }
      frames.push(base);
      break;
    case "dirt":
      noiseFill(d, [110, 80, 50], 25, 7);
      addSpeckles(d, [90, 60, 35], 8, 8);
      frames.push(base);
      break;
    case "stone":
      noiseFill(d, [120, 120, 120], 25, 9);
      addSpeckles(d, [90, 90, 90], 10, 10);
      frames.push(base);
      break;
    case "bedrock":
      noiseFill(d, [40, 40, 40], 20, 11);
      addSpeckles(d, [20, 20, 20], 15, 12, 2);
      frames.push(base);
      break;
    case "coal_ore":
      noiseFill(d, [120, 120, 120], 20, 13);
      addSpeckles(d, [20, 20, 20], 18, 14, 2);
      frames.push(base);
      break;
    case "iron_ore":
      noiseFill(d, [120, 120, 120], 20, 15);
      addSpeckles(d, [180, 150, 120], 14, 16, 2);
      frames.push(base);
      break;
    case "gold_ore":
      noiseFill(d, [120, 120, 120], 20, 17);
      addSpeckles(d, [220, 190, 50], 14, 18, 2);
      frames.push(base);
      break;
    case "diamond_ore":
      noiseFill(d, [120, 120, 120], 20, 19);
      addSpeckles(d, [80, 200, 220], 12, 20, 2);
      frames.push(base);
      break;
    case "oak_log_side":
      noiseFill(d, [100, 70, 35], 15, 21);
      for (let x = 0; x < TEXTURE_SIZE; x += 4) {
        for (let y = 0; y < TEXTURE_SIZE; y++) {
          setPx(d, x, y, 70, 45, 20);
        }
      }
      frames.push(base);
      break;
    case "oak_log_top":
      noiseFill(d, [140, 110, 60], 20, 22);
      for (let r = 2; r < 7; r++) {
        for (let a = 0; a < 32; a++) {
          const ang = (a / 32) * Math.PI * 2;
          setPx(
            d,
            8 + Math.round(Math.cos(ang) * r),
            8 + Math.round(Math.sin(ang) * r),
            90,
            60,
            30
          );
        }
      }
      frames.push(base);
      break;
    case "spruce_log_side":
      noiseFill(d, [70, 50, 30], 12, 23);
      for (let x = 1; x < TEXTURE_SIZE; x += 5) {
        for (let y = 0; y < TEXTURE_SIZE; y++) {
          setPx(d, x, y, 50, 35, 20);
        }
      }
      frames.push(base);
      break;
    case "spruce_log_top":
      noiseFill(d, [100, 80, 50], 15, 24);
      for (let r = 2; r < 6; r++) {
        for (let a = 0; a < 24; a++) {
          const ang = (a / 24) * Math.PI * 2;
          setPx(
            d,
            8 + Math.round(Math.cos(ang) * r),
            8 + Math.round(Math.sin(ang) * r),
            60,
            45,
            25
          );
        }
      }
      frames.push(base);
      break;
    case "birch_log_side":
      noiseFill(d, [220, 215, 200], 12, 25);
      for (let i = 0; i < 8; i++) {
        const y = Math.floor(rand(26 + i) * TEXTURE_SIZE);
        const h = 1 + Math.floor(rand(27 + i) * 3);
        for (let dy = 0; dy < h; dy++) {
          for (let x = 2; x < 14; x++) {
            setPx(d, x, y + dy, 40, 40, 40);
          }
        }
      }
      frames.push(base);
      break;
    case "birch_log_top":
      noiseFill(d, [200, 190, 160], 15, 28);
      for (let r = 2; r < 6; r++) {
        for (let a = 0; a < 24; a++) {
          const ang = (a / 24) * Math.PI * 2;
          setPx(
            d,
            8 + Math.round(Math.cos(ang) * r),
            8 + Math.round(Math.sin(ang) * r),
            160,
            150,
            120
          );
        }
      }
      frames.push(base);
      break;
    case "leaves":
    case "spruce_leaves":
    case "birch_leaves": {
      const baseCol: [number, number, number] =
        name === "spruce_leaves"
          ? [40, 90, 40]
          : name === "birch_leaves"
          ? [90, 150, 50]
          : [50, 130, 40];
      for (let y = 0; y < TEXTURE_SIZE; y++) {
        for (let x = 0; x < TEXTURE_SIZE; x++) {
          const n = rand(30 + x * 13 + y * 7);
          if (n > 0.35) {
            const v = (n - 0.5) * 40;
            setPx(
              d,
              x,
              y,
              baseCol[0] + v,
              baseCol[1] + v,
              baseCol[2] + v,
              200
            );
          } else {
            setPx(d, x, y, 0, 0, 0, 0);
          }
        }
      }
      frames.push(base);
      break;
    }
    case "sand":
      noiseFill(d, [210, 190, 130], 20, 40);
      frames.push(base);
      break;
    case "gravel":
      noiseFill(d, [120, 115, 110], 30, 41);
      addSpeckles(d, [80, 80, 80], 20, 42);
      frames.push(base);
      break;
    case "sandstone_top":
      noiseFill(d, [200, 180, 120], 15, 43);
      frames.push(base);
      break;
    case "sandstone_side":
      noiseFill(d, [190, 170, 110], 12, 44);
      for (let y = 4; y < TEXTURE_SIZE; y += 5) {
        for (let x = 0; x < TEXTURE_SIZE; x++) {
          setPx(d, x, y, 160, 140, 90);
        }
      }
      frames.push(base);
      break;
    case "snow":
      noiseFill(d, [235, 240, 250], 12, 45);
      frames.push(base);
      break;
    case "stonebrick":
      noiseFill(d, [130, 130, 130], 15, 46);
      for (let y = 0; y < TEXTURE_SIZE; y++) {
        setPx(d, 7, y, 90, 90, 90);
        setPx(d, 8, y, 90, 90, 90);
      }
      for (let x = 0; x < TEXTURE_SIZE; x++) {
        setPx(d, x, 7, 90, 90, 90);
        setPx(d, x, 8, 90, 90, 90);
      }
      frames.push(base);
      break;
    case "redstone_lamp":
      noiseFill(d, [140, 100, 60], 15, 47);
      for (let y = 4; y < 12; y++) {
        for (let x = 4; x < 12; x++) {
          setPx(d, x, y, 220, 180, 80);
        }
      }
      frames.push(base);
      break;
    case "cactus_side":
      noiseFill(d, [40, 130, 40], 15, 48);
      for (let y = 0; y < TEXTURE_SIZE; y++) {
        setPx(d, 2, y, 30, 100, 30);
        setPx(d, 13, y, 30, 100, 30);
      }
      frames.push(base);
      break;
    case "cactus_top":
      noiseFill(d, [50, 140, 50], 12, 49);
      for (let i = 3; i < 13; i++) {
        setPx(d, i, 3, 30, 100, 30);
        setPx(d, i, 12, 30, 100, 30);
        setPx(d, 3, i, 30, 100, 30);
        setPx(d, 12, i, 30, 100, 30);
      }
      frames.push(base);
      break;
    case "tall_grass":
    case "dead_bush":
    case "flower_rose":
    case "flower_dandelion": {
      // Cross plant – mostly transparent
      for (let i = 0; i < d.length; i += 4) {
        d[i + 3] = 0;
      }
      if (name === "tall_grass") {
        for (let y = 2; y < 15; y++) {
          const sway = Math.floor(Math.sin(y * 0.5) * 1.5);
          setPx(d, 7 + sway, y, 50, 130, 40);
          setPx(d, 8 + sway, y, 60, 140, 45);
        }
      } else if (name === "dead_bush") {
        for (let y = 4; y < 14; y++) {
          setPx(d, 7, y, 100, 70, 30);
          setPx(d, 8, y, 90, 60, 25);
        }
        setPx(d, 5, 6, 100, 70, 30);
        setPx(d, 10, 7, 100, 70, 30);
        setPx(d, 4, 9, 90, 60, 25);
        setPx(d, 11, 10, 90, 60, 25);
      } else if (name === "flower_rose") {
        for (let y = 6; y < 15; y++) setPx(d, 7, y, 40, 120, 40);
        setPx(d, 6, 5, 200, 40, 50);
        setPx(d, 7, 4, 220, 50, 60);
        setPx(d, 8, 5, 200, 40, 50);
        setPx(d, 7, 6, 180, 30, 40);
      } else {
        for (let y = 6; y < 15; y++) setPx(d, 7, y, 40, 120, 40);
        setPx(d, 6, 5, 240, 220, 40);
        setPx(d, 7, 4, 250, 230, 50);
        setPx(d, 8, 5, 240, 220, 40);
        setPx(d, 7, 6, 230, 200, 30);
      }
      frames.push(base);
      break;
    }
    case "water": {
      // Animated water – 16 frames
      for (let f = 0; f < 16; f++) {
        const frame = makeImageData();
        const fd = frame.data;
        for (let y = 0; y < TEXTURE_SIZE; y++) {
          for (let x = 0; x < TEXTURE_SIZE; x++) {
            const wave =
              Math.sin((x + f * 0.7) * 0.5) * 8 +
              Math.sin((y + f * 0.4) * 0.6) * 6;
            setPx(
              fd,
              x,
              y,
              40 + wave,
              90 + wave,
              200 + wave * 0.5,
              160
            );
          }
        }
        frames.push(frame);
      }
      break;
    }
    case "lava": {
      for (let f = 0; f < 16; f++) {
        const frame = makeImageData();
        const fd = frame.data;
        for (let y = 0; y < TEXTURE_SIZE; y++) {
          for (let x = 0; x < TEXTURE_SIZE; x++) {
            const wave =
              Math.sin((x + f * 0.9) * 0.6) * 20 +
              Math.sin((y * 1.2 - f * 0.5) * 0.5) * 15;
            const r = 200 + wave;
            const g = 80 + wave * 0.6;
            setPx(fd, x, y, r, g, 20, 255);
          }
        }
        frames.push(frame);
      }
      break;
    }
    default:
      noiseFill(d, [180, 0, 180], 20, 99); // magenta missing
      frames.push(base);
  }

  return frames;
}

/**
 * Generates every block texture procedurally into a single 2D texture array
 * (one 16x16 layer per texture) so all chunk geometry can be drawn with one material.
 */
export async function loadBlockTextures(): Promise<BlockTextures> {
  const frameSets: ImageData[][] = TEXTURE_LAYERS.map((name) => genTexture(name));

  const animations: LayerAnimation[] = [];
  const layers: ImageData[] = frameSets.map((f) => f[0]);
  frameSets.forEach((frames, layer) => {
    if (frames.length < 2) return;
    animations.push({
      layer,
      first: layers.length,
      frames: frames.length,
      fps: ANIM_FPS,
    });
    layers.push(...frames);
  });

  const layerBytes = TEXTURE_SIZE * TEXTURE_SIZE * 4;
  const data = new Uint8Array(layerBytes * layers.length);
  const rowBytes = TEXTURE_SIZE * 4;
  layers.forEach((px, layer) => {
    // Flip vertically so t=1 is the top of the image, matching regular textures
    for (let row = 0; row < TEXTURE_SIZE; row++) {
      const src = row * rowBytes;
      const dst = layer * layerBytes + (TEXTURE_SIZE - 1 - row) * rowBytes;
      data.set(px.data.subarray(src, src + rowBytes), dst);
    }
  });

  const array = new THREE.DataArrayTexture(
    data,
    TEXTURE_SIZE,
    TEXTURE_SIZE,
    layers.length
  );
  array.format = THREE.RGBAFormat;
  array.type = THREE.UnsignedByteType;
  array.colorSpace = THREE.SRGBColorSpace;
  array.wrapS = THREE.RepeatWrapping;
  array.wrapT = THREE.RepeatWrapping;
  array.magFilter = THREE.NearestFilter;
  array.minFilter = THREE.NearestMipmapLinearFilter;
  array.generateMipmaps = true;
  array.needsUpdate = true;

  const icons = new Map<TextureName, ImageData>();
  TEXTURE_LAYERS.forEach((name, i) => icons.set(name, frameSets[i][0]));
  return { array, animations, icons };
}

const ICON_SIZE = 64;

/**
 * Draws an isometric icon for a block from its own textures so the toolbar
 * always matches whatever texture pack is loaded.
 */
export function renderBlockIcon(
  def: BlockDef,
  icons: Map<TextureName, ImageData>
): string {
  const canvas = document.createElement("canvas");
  canvas.width = ICON_SIZE;
  canvas.height = ICON_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.imageSmoothingEnabled = false;

  const face = (layer: number, shade: number): HTMLCanvasElement => {
    const px = icons.get(TEXTURE_LAYERS[layer]);
    const c = document.createElement("canvas");
    c.width = TEXTURE_SIZE;
    c.height = TEXTURE_SIZE;
    const cc = c.getContext("2d");
    if (!cc || !px) return c;
    const shaded = new ImageData(new Uint8ClampedArray(px.data), TEXTURE_SIZE);
    for (let i = 0; i < shaded.data.length; i += 4) {
      shaded.data[i] *= shade;
      shaded.data[i + 1] *= shade;
      shaded.data[i + 2] *= shade;
    }
    cc.putImageData(shaded, 0, 0);
    return c;
  };

  if (def.geometry === RenderGeometry.Cross) {
    ctx.drawImage(face(def.faces[0], 1), 4, 4, ICON_SIZE - 8, ICON_SIZE - 8);
    return canvas.toDataURL();
  }

  const L = ICON_SIZE / (Math.SQRT2 / 2 + Math.cos(Math.PI / 6));
  const w = L / Math.SQRT2;
  const h = w / 2;
  const side = L * Math.cos(Math.PI / 6);
  const cx = ICON_SIZE / 2;
  const top = (ICON_SIZE - 2 * h - side) / 2;
  const s = TEXTURE_SIZE;

  ctx.save();
  ctx.setTransform(w / s, h / s, -w / s, h / s, cx, top);
  ctx.drawImage(face(def.faces[2], 1), 0, 0);
  ctx.restore();

  ctx.save();
  ctx.setTransform(w / s, h / s, 0, side / s, cx - w, top + h);
  ctx.drawImage(face(def.faces[1], 0.8), 0, 0);
  ctx.restore();

  ctx.save();
  ctx.setTransform(w / s, -h / s, 0, side / s, cx, top + 2 * h);
  ctx.drawImage(face(def.faces[4], 0.6), 0, 0);
  ctx.restore();

  return canvas.toDataURL();
}

/** Replaces every block's `uiTexture` with an icon rendered from its textures */
export function buildBlockIcons(icons: Map<TextureName, ImageData>) {
  for (const def of BLOCKS) {
    if (!def || def.geometry === RenderGeometry.None) continue;
    (def as any).uiTexture = renderBlockIcon(def, icons);
  }
}
