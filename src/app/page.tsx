/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { MuscleMap, RecoveryLegend } from "@/components/muscle-map";
import { SAMPLE_LAST_TRAINED_HOURS_AGO } from "@/lib/recovery";
import styles from "./page.module.css";

type Screen = "login" | "top" | "record";

const navItems = [
  { label: "プロフィール", icon: "/figma/nav-note.png", screen: "top" },
  { label: "推移", icon: "/figma/nav-trend.png", screen: "top" },
  { label: "記録", icon: "/figma/nav-note.png", screen: "record" },
  { label: "比較", icon: "/figma/nav-scale.png", screen: "top" },
  { label: "設定", icon: "/figma/nav-settings.png", screen: "top" },
] as const;

const recordRows = [
  { icon: "/figma/record-shoulders-icon.png", label: "サイドレイズ" },
  { icon: "/figma/record-back-icon.png", label: "" },
  { icon: "/figma/record-back-icon.png", label: "" },
  { icon: "/figma/record-chest-icon.png", label: "" },
];

export default function Page() {
  const [screen, setScreen] = useState<Screen>("login");

  return (
    <main className={styles.appShell}>
      <div className={styles.phone}>
        {screen === "login" && <LoginScreen onEnter={() => setScreen("top")} />}
        {screen === "top" && <TopScreen onNavigate={setScreen} />}
        {screen === "record" && <RecordScreen onNavigate={setScreen} />}
      </div>
    </main>
  );
}

function LoginScreen({ onEnter }: { onEnter: () => void }) {
  return (
    <section className={styles.screen} aria-label="ログイン">
      <img className={styles.loginGlow} src="/figma/login-lime-glow.svg" alt="" />
      <div className={styles.veil} />
      <div className={styles.logoMark} aria-hidden="true">
        <img className={styles.scoreOrbit} src="/figma/login-score-orbit.svg" alt="" />
        <img className={styles.scoreCore} src="/figma/login-score-core.svg" alt="" />
        <img className={styles.leftEye} src="/figma/login-eye.svg" alt="" />
        <img className={styles.rightEye} src="/figma/login-eye.svg" alt="" />
      </div>
      <h1 className={styles.loginTitle}>FIT CONNECT</h1>
      <div className={styles.loginActions}>
        <button className={styles.primaryButton} type="button" onClick={onEnter}>
          ログイン
        </button>
        <button className={styles.secondaryButton} type="button" onClick={onEnter}>
          新規登録
        </button>
      </div>
    </section>
  );
}

function TopScreen({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  return (
    <section className={styles.screen} aria-label="トップ">
      <div className={styles.veil} />
      <header className={styles.topHeader}>
        <div>
          <h1>Monday</h1>
          <p>November 16</p>
        </div>
        <ProfileButton />
      </header>
      <div className={styles.bodyCard}>
        <MuscleMap lastTrainedHoursAgo={SAMPLE_LAST_TRAINED_HOURS_AGO} />
        <RecoveryLegend />
      </div>
      <BottomNav current="top" onNavigate={onNavigate} />
    </section>
  );
}

function RecordScreen({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  return (
    <section className={styles.screen} aria-label="記録">
      <img className={styles.recordGlow} src="/figma/record-green-glow.svg" alt="" />
      <div className={styles.veil} />
      <header className={styles.recordHeader}>
        <div>
          <h1>RECORD</h1>
          <p>記録</p>
        </div>
        <ProfileButton />
      </header>
      <section className={styles.recordCard} aria-label="セット記録">
        <div className={styles.exerciseRail}>
          <img src="/figma/record-shoulders-icon.png" alt="" />
          <span>サイドレイズ</span>
        </div>
        <div className={styles.recordGrid}>
          <div className={styles.metric}>
            <strong>8.0</strong>
            <span>kg</span>
          </div>
          <div className={styles.operatorColumn}>
            {Array.from({ length: 5 }).map((_, index) => (
              <span key={`multiply-${index}`}>×</span>
            ))}
          </div>
          <div className={styles.metric}>
            <strong>10</strong>
            <span>回</span>
          </div>
          <div className={styles.operatorColumn}>
            {Array.from({ length: 5 }).map((_, index) => (
              <span key={`equal-${index}`}>＝</span>
            ))}
          </div>
          <div className={styles.metricTotal}>
            <strong>80</strong>
            <span>kg</span>
          </div>
        </div>
      </section>
      <div className={styles.recordList}>
        {recordRows.map((row, index) => (
          <button className={styles.recordRow} type="button" key={`${row.icon}-${index}`}>
            <span>
              <img src={row.icon} alt="" />
            </span>
            {row.label && <strong>{row.label}</strong>}
          </button>
        ))}
      </div>
      <BottomNav current="record" onNavigate={onNavigate} />
    </section>
  );
}

function ProfileButton() {
  return (
    <button className={styles.profileButton} type="button" aria-label="プロフィール">
      A
    </button>
  );
}

function BottomNav({
  current,
  onNavigate,
}: {
  current: Screen;
  onNavigate: (screen: Screen) => void;
}) {
  return (
    <nav className={styles.bottomNav} aria-label="メインナビゲーション">
      {navItems.map((item) => (
        <button
          className={item.screen === current ? styles.navItemActive : styles.navItem}
          type="button"
          key={item.label}
          onClick={() => onNavigate(item.screen)}
        >
          <img src={item.icon} alt="" />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}