import { RECOVERED_COLOR, type MuscleGroup } from "@/lib/recovery";

export type BodyView = "front" | "back";
export type BodyFills = Record<MuscleGroup, string>;

type RegionLabel = MuscleGroup | "untracked" | null;
type Rgb = [number, number, number];

const UNTRACKED = RECOVERED_COLOR;

function hexToRgb(hex: string): Rgb {
  const value = hex.replace("#", "");
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

function luma(r: number, g: number, b: number) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function isBackground(r: number, g: number, b: number, a: number) {
  return a < 20 || r + g + b < 24;
}

function isGraySkin(r: number, g: number, b: number) {
  return Math.abs(r - g) < 16 && Math.abs(g - b) < 16 && Math.max(r, g, b) < 95;
}

function isBarrier(r: number, g: number, b: number, a: number) {
  return isBackground(r, g, b, a) || luma(r, g, b) < 52 || isGraySkin(r, g, b);
}

function isFill(r: number, g: number, b: number, a: number) {
  return !isBarrier(r, g, b, a) && g > 40;
}

function classifyByCentroid(
  view: BodyView,
  cx: number,
  cy: number,
): RegionLabel {
  if (cy < 0.19) {
    return null;
  }

  if (view === "front") {
    if (cy < 0.3 && (cx < 0.35 || cx > 0.65)) {
      return "shoulders";
    }
    if (cy < 0.34 && cx >= 0.25 && cx <= 0.75) {
      return "chest";
    }
    if (cy < 0.43 && (cx < 0.3 || cx > 0.7)) {
      return "biceps";
    }
    if (cy < 0.46 && cx >= 0.3 && cx <= 0.7) {
      return "abs";
    }
    if (cy < 0.54 && cx >= 0.3 && cx <= 0.7) {
      return null;
    }
    if (cy < 0.715) {
      return "thighs";
    }
    if (cy < 0.925) {
      return "calves";
    }
    return "untracked";
  }

  if (cy < 0.29 && (cx < 0.32 || cx > 0.68)) {
    return "shoulders";
  }
  if (cy < 0.46 && cx >= 0.24 && cx <= 0.76) {
    return "back";
  }
  if (cy < 0.38 && (cx < 0.28 || cx > 0.72)) {
    return "triceps";
  }
  if (cy < 0.54 && (cx < 0.28 || cx > 0.72)) {
    return "untracked";
  }
  if (cy < 0.715) {
    return "thighs";
  }
  if (cy < 0.925) {
    return "calves";
  }
  return "untracked";
}

function classifyTallRegion(
  view: BodyView,
  cx: number,
  yn: number,
): RegionLabel {
  if (cx < 0.28 || cx > 0.72) {
    if (yn >= 0.415) {
      return "untracked";
    }
    return view === "front" ? "biceps" : "triceps";
  }

  if (yn < 0.715) {
    return "thighs";
  }
  if (yn < 0.925) {
    return "calves";
  }
  return "untracked";
}

function dilateBarriers(barrier: Uint8Array, width: number, height: number) {
  const next = new Uint8Array(barrier);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (barrier[y * width + x] === 0) {
        continue;
      }

      for (let oy = -1; oy <= 1; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          const nx = x + ox;
          const ny = y + oy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            next[ny * width + nx] = 1;
          }
        }
      }
    }
  }

  return next;
}

function growLabels(
  labels: Array<RegionLabel>,
  data: Uint8ClampedArray,
  width: number,
  height: number,
) {
  for (let pass = 0; pass < 10; pass += 1) {
    const updates: Array<[number, RegionLabel]> = [];

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const index = y * width + x;
        if (labels[index] !== null) {
          continue;
        }

        const pixel = index * 4;
        const r = data[pixel];
        const g = data[pixel + 1];
        const b = data[pixel + 2];
        const a = data[pixel + 3];
        if (
          isBackground(r, g, b, a) ||
          luma(r, g, b) < 42 ||
          isGraySkin(r, g, b)
        ) {
          continue;
        }

        const votes = new Map<Exclude<RegionLabel, null>, number>();
        for (let oy = -1; oy <= 1; oy += 1) {
          for (let ox = -1; ox <= 1; ox += 1) {
            if (ox === 0 && oy === 0) {
              continue;
            }
            const nx = x + ox;
            const ny = y + oy;
            if (nx < 0 || nx >= width || ny < 0 || ny >= height) {
              continue;
            }
            const neighbor = labels[ny * width + nx];
            if (neighbor) {
              votes.set(neighbor, (votes.get(neighbor) ?? 0) + 1);
            }
          }
        }

        if (votes.size === 0) {
          continue;
        }

        let best: Exclude<RegionLabel, null> | null = null;
        let bestCount = 0;
        for (const [label, count] of votes) {
          if (count > bestCount) {
            best = label;
            bestCount = count;
          }
        }
        if (best) {
          updates.push([index, best]);
        }
      }
    }

    if (updates.length === 0) {
      break;
    }

    for (const [index, label] of updates) {
      labels[index] = label;
    }
  }
}

export function recolorBodyImage(
  imageData: ImageData,
  view: BodyView,
  fills: BodyFills,
) {
  const { data, width, height } = imageData;
  const fillRgb = Object.fromEntries(
    (Object.keys(fills) as MuscleGroup[]).map((group) => [
      group,
      hexToRgb(fills[group]),
    ]),
  ) as Record<MuscleGroup, Rgb>;
  const untracked = hexToRgb(UNTRACKED);
  const barrier = new Uint8Array(width * height);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pixel = (y * width + x) * 4;
      if (isBarrier(data[pixel], data[pixel + 1], data[pixel + 2], data[pixel + 3])) {
        barrier[y * width + x] = 1;
      }
    }
  }

  const dilated = dilateBarriers(barrier, width, height);
  const labels: Array<RegionLabel> = Array.from({ length: width * height }, () => null);
  const seen = new Uint8Array(width * height);
  const neighbors = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const start = y * width + x;
      if (seen[start]) {
        continue;
      }

      const pixel = start * 4;
      const fill =
        dilated[start] === 0 &&
        isFill(data[pixel], data[pixel + 1], data[pixel + 2], data[pixel + 3]);
      if (!fill) {
        seen[start] = 1;
        continue;
      }

      const queue = [start];
      seen[start] = 1;
      const points: number[] = [];

      while (queue.length > 0) {
        const current = queue.pop();
        if (current === undefined) {
          break;
        }
        points.push(current);
        const cx = current % width;
        const cy = Math.floor(current / width);

        for (const [ox, oy] of neighbors) {
          const nx = cx + ox;
          const ny = cy + oy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) {
            continue;
          }
          const next = ny * width + nx;
          if (seen[next]) {
            continue;
          }
          seen[next] = 1;
          const nextPixel = next * 4;
          if (
            dilated[next] === 0 &&
            isFill(
              data[nextPixel],
              data[nextPixel + 1],
              data[nextPixel + 2],
              data[nextPixel + 3],
            )
          ) {
            queue.push(next);
          }
        }
      }

      if (points.length < 40) {
        continue;
      }

      let minY = height;
      let maxY = 0;
      let sumX = 0;
      let sumY = 0;
      for (const point of points) {
        const px = point % width;
        const py = Math.floor(point / width);
        minY = Math.min(minY, py);
        maxY = Math.max(maxY, py);
        sumX += px;
        sumY += py;
      }

      const regionHeight = (maxY - minY) / height;
      const centroidX = sumX / points.length / width;
      const centroidY = sumY / points.length / height;

      for (const point of points) {
        const yn = Math.floor(point / width) / height;
        labels[point] =
          regionHeight > 0.2
            ? classifyTallRegion(view, centroidX, yn)
            : classifyByCentroid(view, centroidX, centroidY);
      }
    }
  }

  growLabels(labels, data, width, height);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const pixel = index * 4;
      const r = data[pixel];
      const g = data[pixel + 1];
      const b = data[pixel + 2];
      const a = data[pixel + 3];

      if (isBackground(r, g, b, a)) {
        data[pixel + 3] = 0;
        continue;
      }

      let label = labels[index];
      if (
        label === null &&
        !isGraySkin(r, g, b) &&
        luma(r, g, b) >= 42 &&
        g > r
      ) {
        label = classifyByCentroid(view, x / width, y / height);
      }

      if (!label) {
        continue;
      }

      const [nr, ng, nb] = label === "untracked" ? untracked : fillRgb[label];
      data[pixel] = nr;
      data[pixel + 1] = ng;
      data[pixel + 2] = nb;
    }
  }
}
