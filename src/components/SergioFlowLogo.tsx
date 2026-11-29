"use client";

import React, { useEffect, useRef } from "react";

interface SergioFlowLogoProps {
  size?: number;
  className?: string;
  animated?: boolean;
}

export function SergioFlowLogo({
  size = 36,
  className = "",
  animated = false,
}: SergioFlowLogoProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.max(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    let rafId = 0;
    let t = 0;

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    const render = () => {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const radius = size * 0.26;

      // 1. Deep Liquid Glass Squircle Background
      drawRoundedRect(0, 0, size, size, radius);
      const bgGrad = ctx.createLinearGradient(0, 0, size, size);
      bgGrad.addColorStop(0, "#0F172A");
      bgGrad.addColorStop(0.55, "#111C33");
      bgGrad.addColorStop(1, "#091E3A");
      ctx.fillStyle = bgGrad;
      ctx.fill();

      // 2. Subtle internal atmospheric glow
      ctx.save();
      ctx.clip();
      const glowX = size * (0.28 + (animated ? Math.sin(t * 0.8) * 0.06 : 0));
      const glowY = size * (0.22 + (animated ? Math.cos(t * 0.8) * 0.05 : 0));
      const radGrad = ctx.createRadialGradient(
        glowX,
        glowY,
        size * 0.02,
        glowX,
        glowY,
        size * 0.85
      );
      radGrad.addColorStop(0, "rgba(0, 122, 255, 0.45)");
      radGrad.addColorStop(0.55, "rgba(56, 189, 248, 0.14)");
      radGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = radGrad;
      ctx.fillRect(0, 0, size, size);

      // 3. Top Glass Specular Rim
      const rimGrad = ctx.createLinearGradient(0, 0, 0, size * 0.45);
      rimGrad.addColorStop(0, "rgba(255, 255, 255, 0.24)");
      rimGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = rimGrad;
      ctx.fillRect(0, 0, size, size * 0.45);

      // 4. Stylized "S" Flow Ribbons
      const s = size;

      // Upper ribbon (Cyan -> Sapphire)
      const upperGrad = ctx.createLinearGradient(s * 0.22, s * 0.2, s * 0.78, s * 0.55);
      upperGrad.addColorStop(0, "#7DD3FC");
      upperGrad.addColorStop(0.5, "#38BDF8");
      upperGrad.addColorStop(1, "#007AFF");

      ctx.beginPath();
      ctx.moveTo(s * 0.74, s * 0.26);
      ctx.bezierCurveTo(s * 0.56, s * 0.19, s * 0.30, s * 0.22, s * 0.26, s * 0.36);
      ctx.bezierCurveTo(s * 0.23, s * 0.46, s * 0.38, s * 0.51, s * 0.54, s * 0.54);
      ctx.strokeStyle = upperGrad;
      ctx.lineWidth = Math.max(2.2, s * 0.115);
      ctx.lineCap = "round";
      ctx.stroke();

      // Lower ribbon (Sapphire -> Indigo)
      const lowerGrad = ctx.createLinearGradient(s * 0.26, s * 0.48, s * 0.78, s * 0.82);
      lowerGrad.addColorStop(0, "#38BDF8");
      lowerGrad.addColorStop(0.45, "#007AFF");
      lowerGrad.addColorStop(1, "#6366F1");

      ctx.beginPath();
      ctx.moveTo(s * 0.46, s * 0.46);
      ctx.bezierCurveTo(s * 0.64, s * 0.49, s * 0.77, s * 0.54, s * 0.74, s * 0.65);
      ctx.bezierCurveTo(s * 0.70, s * 0.79, s * 0.44, s * 0.81, s * 0.26, s * 0.74);
      ctx.strokeStyle = lowerGrad;
      ctx.lineWidth = Math.max(2.2, s * 0.115);
      ctx.lineCap = "round";
      ctx.stroke();

      // Flow node accent dot
      const dotX = s * 0.74;
      const dotY = s * 0.26;
      ctx.beginPath();
      ctx.arc(dotX, dotY, Math.max(1.2, s * 0.045), 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();

      ctx.restore();

      // 5. Crisp Hairline Border
      drawRoundedRect(0.5, 0.5, size - 1, size - 1, radius);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();

      if (animated) {
        t += 0.025;
        rafId = requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [size, animated]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      aria-label="Sergio Flow Logo"
      style={{ width: size, height: size }}
      className={`shrink-0 block ${className}`}
    />
  );
}
