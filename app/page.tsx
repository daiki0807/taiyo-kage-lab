"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";
import Image from "next/image";

const START_HOUR = 6;
const END_HOUR = 18;
const ASSET_BASE = process.env.NEXT_PUBLIC_ASSET_BASE ?? "";

type SceneStyle = CSSProperties & {
  "--sun-x": string;
  "--sun-y": string;
  "--scene-image": string;
  "--warm-overlay": string;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function formatTime(hour: number) {
  const minutes = Math.round(hour * 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

function getObservation(hour: number) {
  if (hour < 10.5) return { period: "朝", sun: "東より", shadow: "西より", length: "長い", note: "太陽が低いと、かげは長くなるね。" };
  if (hour < 13.5) return { period: "昼", sun: "南より", shadow: "北より", length: "短い", note: "太陽が高いと、かげは短くなるね。" };
  return { period: "夕方", sun: "西より", shadow: "東より", length: "長い", note: "太陽がまた低くなると、かげは長くなるね。" };
}

function getShadow(progress: number, altitude: number) {
  // 南を向いた校庭。画面の左が東、右が西、手前が北。
  const angle = progress * Math.PI;
  const length = 252 - altitude * 160;
  const endX = 500 + Math.cos(angle) * length;
  const endY = 478 + Math.sin(angle) * (36 + altitude * 45);
  const dx = endX - 500;
  const dy = endY - 478;
  const magnitude = Math.hypot(dx, dy);
  const normalX = -dy / magnitude;
  const normalY = dx / magnitude;
  const base = 10;
  const tip = 3;
  return {
    path: `M ${500 + normalX * base} ${478 + normalY * base} L ${endX + normalX * tip} ${endY + normalY * tip} L ${endX - normalX * tip} ${endY - normalY * tip} L ${500 - normalX * base} ${478 - normalY * base} Z`,
    endX,
    endY,
  };
}

export default function Home() {
  const [hour, setHour] = useState(9);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const progress = (hour - START_HOUR) / (END_HOUR - START_HOUR);
  const altitude = Math.sin(progress * Math.PI);
  const observation = getObservation(hour);
  const shadow = getShadow(progress, altitude);

  const sceneStyle = useMemo<SceneStyle>(() => ({
    "--sun-x": `${8 + progress * 84}%`,
    "--sun-y": `${57 - altitude * 41}%`,
    "--scene-image": `url("${ASSET_BASE}/scene/schoolyard.jpg")`,
    "--warm-overlay": `rgba(255, 159, 52, ${Math.round((1 - altitude) * 17) / 100})`,
  }), [altitude, progress]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setHour((current) => {
        if (current >= END_HOUR - 0.01) {
          setIsPlaying(false);
          return END_HOUR;
        }
        return Math.min(END_HOUR, current + 0.05);
      });
    }, 70);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  function changeHour(nextHour: number) {
    setHour(clamp(Math.round(nextHour * 4) / 4, START_HOUR, END_HOUR));
    setIsPlaying(false);
    setShowAnswer(false);
  }

  function moveSun(event: PointerEvent<HTMLDivElement>) {
    const scene = event.currentTarget.closest(".scene");
    if (!scene) return;
    const bounds = scene.getBoundingClientRect();
    const relativeX = clamp((event.clientX - bounds.left) / bounds.width, 0.08, 0.92);
    changeHour(START_HOUR + ((relativeX - 0.08) / 0.84) * (END_HOUR - START_HOUR));
  }

  function moveSunByKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    changeHour(hour + (event.key === "ArrowRight" ? 0.25 : -0.25));
  }

  function togglePlay() {
    if (!isPlaying && hour >= END_HOUR) setHour(START_HOUR);
    setShowAnswer(false);
    setIsPlaying((current) => !current);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="title-group">
          <p className="eyebrow">3年 理科・かげと太陽</p>
          <h1>太陽とかげの一日</h1>
        </div>
        <div className="time-chip" aria-label={`時こく ${formatTime(hour)}`}>
          <span>{observation.period}</span>
          <strong>{formatTime(hour)}</strong>
        </div>
      </header>

      <p className="intro">↔ 太陽を 左右に うごかせるよ。ぼうのかげを見てみよう。</p>

      <div className="learning-grid">
        <section className="scene-card" aria-label="太陽とぼうのかげの観察画面">
          <div className="scene" style={sceneStyle}>
            <div className="scene-tint" aria-hidden="true" />
            <div
              className="sun"
              role="slider"
              tabIndex={0}
              aria-label="太陽の位置"
              aria-valuemin={START_HOUR}
              aria-valuemax={END_HOUR}
              aria-valuenow={Math.round(hour * 100) / 100}
              aria-valuetext={`${formatTime(hour)}の太陽`}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                moveSun(event);
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) moveSun(event);
              }}
              onPointerUp={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
              }}
              onKeyDown={moveSunByKeyboard}
              title="左右にドラッグできます"
            >
              <span className="sun-disc" aria-hidden="true" />
              <span className="sun-label">太陽</span>
            </div>

            <svg className="ground-overlay" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="shadow-gradient" x1="500" y1="478" x2={shadow.endX} y2={shadow.endY} gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#28313a" stopOpacity="0.68" />
                  <stop offset="1" stopColor="#28313a" stopOpacity="0.22" />
                </linearGradient>
              </defs>
              <path d={shadow.path} fill="url(#shadow-gradient)" />
            </svg>
            <Image className="observation-stick" src={`${ASSET_BASE}/scene/observation-stick.png`} alt="" width={182} height={700} unoptimized draggable={false} />
            <span className="stick-label">ぼう</span>

            <span className={`direction east ${showHints ? "visible" : ""}`}>東</span>
            <span className={`direction south ${showHints ? "visible" : ""}`}>南</span>
            <span className={`direction west ${showHints ? "visible" : ""}`}>西</span>
            <span className={`direction north ${showHints ? "visible" : ""}`}>北（手前）</span>

            <button
              className={`hint-toggle ${showHints ? "is-on" : ""}`}
              type="button"
              aria-pressed={showHints}
              onClick={() => setShowHints((current) => !current)}
            >
              方向ヒント {showHints ? "をかくす" : "をみる"}
            </button>
          </div>
          <p className="model-note">春・秋ごろの晴れた日のイメージです。時こくやかげの長さは目安です。</p>
        </section>

        <section className="controls" aria-label="時刻の操作">
          <div className="preset-row">
            {[
              { label: "朝", time: 8 },
              { label: "昼", time: 12 },
              { label: "夕方", time: 16 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                className={Math.abs(hour - preset.time) < 0.13 ? "active" : ""}
                aria-pressed={Math.abs(hour - preset.time) < 0.13}
                onClick={() => changeHour(preset.time)}
              >
                <strong>{preset.label}</strong>
                <span>{formatTime(preset.time)}</span>
              </button>
            ))}
          </div>
          <div className="timeline-control">
            <div className="timeline-labels" aria-hidden="true"><span>6時</span><span>12時</span><span>18時</span></div>
            <input
              type="range"
              min={START_HOUR}
              max={END_HOUR}
              step={0.25}
              value={hour}
              aria-label="時刻"
              onChange={(event) => changeHour(Number(event.target.value))}
            />
            <div className="action-row">
              <button className="play-button" type="button" onClick={togglePlay}>{isPlaying ? "一日を とめる" : "▶ 一日を うごかす"}</button>
              <button className="reset-button" type="button" onClick={() => changeHour(9)}>↺ もどす</button>
            </div>
          </div>
        </section>

        <aside className="observation-panel">
          <div className="observation-heading">
            <p className="step-label">みてみよう</p>
            <h2>{observation.period}の {formatTime(hour)}</h2>
          </div>
          <div className="question-card">
            <p>かげは どちらに のびている？</p>
            <p>朝・昼・夕方で 長さは どうかわる？</p>
          </div>
          <button className="answer-toggle" type="button" aria-expanded={showAnswer} onClick={() => setShowAnswer((current) => !current)}>
            {showAnswer ? "こたえを かくす" : "たしかめる"}
          </button>
          {showAnswer && (
            <div className="answer-card" aria-live="polite">
              <p>太陽は <strong>{observation.sun}</strong>、かげは <strong>{observation.shadow}</strong>。</p>
              <p>かげは <strong>{observation.length}</strong>。</p>
              <p>{observation.note}</p>
            </div>
          )}
          <p className="field-note">本当の空では、太陽を直接見ないでね。地面のかげを見よう。</p>
        </aside>
      </div>
    </main>
  );
}
