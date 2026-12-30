"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  RECOVERED_COLOR,
  RECOVERY_COLORS,
  RECOVERY_HOURS,
  muscleFill,
  type MuscleGroup,
} from "@/lib/recovery";
import { recolorBodyImage, type BodyFills, type BodyView } from "@/lib/recolor-body";
import styles from "./muscle-map.module.css";

export function MuscleMap({
  lastTrainedHoursAgo,
}: {
  lastTrainedHoursAgo: Record<MuscleGroup, number | null>;
}) {
  const fills = useMemo(() => {
    return Object.fromEntries(
      (Object.keys(RECOVERY_HOURS) as MuscleGroup[]).map((group) => [
        group,
        muscleFill(group, lastTrainedHoursAgo[group]),
      ]),
    ) as BodyFills;
  }, [lastTrainedHoursAgo]);

  return (
    <div className={styles.muscleMap}>
      <BodyCanvas
        src="/figma/top-body-front.png"
        view="front"
        fills={fills}
        label="前面の筋肉回復マップ"
      />
      <BodyCanvas
        src="/figma/top-body-back.png"
        view="back"
        fills={fills}
        label="背面の筋肉回復マップ"
      />
    </div>
  );
}

function BodyCanvas({
  src,
  view,
  fills,
  label,
}: {
  src: string;
  view: BodyView;
  fills: BodyFills;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const image = new Image();
    image.src = src;
    image.onload = () => {
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) {
        return;
      }

      context.drawImage(image, 0, 0);
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      recolorBodyImage(imageData, view, fills);
      context.putImageData(imageData, 0, 0);
    };
  }, [fills, src, view]);

  return <canvas ref={canvasRef} role="img" aria-label={label} />;
}

export function RecoveryLegend() {
  return (
    <ul className={styles.recoveryLegend}>
      <li>
        <span style={{ background: RECOVERY_COLORS[72] }} />
        72時間 胸・背中・脚
      </li>
      <li>
        <span style={{ background: RECOVERY_COLORS[48] }} />
        48時間 肩・二頭・三頭
      </li>
      <li>
        <span style={{ background: RECOVERY_COLORS[24] }} />
        24時間 ふくらはぎ・腹筋
      </li>
      <li>
        <span style={{ background: RECOVERED_COLOR }} />
        回復済み
      </li>
    </ul>
  );
}
