import React, { useEffect, useRef } from "react";

export default function BackgroundBeams() {
  const canvasRef = useRef(null);

  useEffect(() => {
    try {
      if (!canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      let animationFrameId;
      let width = (canvas.width = window.innerWidth || document.documentElement.clientWidth || 360);
      let height = (canvas.height = window.innerHeight || document.documentElement.clientHeight || 640);

      const handleResize = () => {
        try {
          width = canvas.width = window.innerWidth || document.documentElement.clientWidth || 360;
          height = canvas.height = window.innerHeight || document.documentElement.clientHeight || 640;
        } catch (e) {}
      };

      window.addEventListener("resize", handleResize);

      // Beams parameters
      const beams = [];
      const beamCount = 6;

      for (let i = 0; i < beamCount; i++) {
        beams.push({
          x: Math.random() * width,
          y: Math.random() * height,
          length: Math.random() * 300 + 200,
          angle: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.4 + 0.1,
          width: Math.random() * 1.5 + 0.5,
          opacity: Math.random() * 0.2 + 0.05,
        });
      }

      const draw = () => {
        try {
          ctx.clearRect(0, 0, width, height);

          const isDark = document.documentElement.classList.contains("dark");
          const isUsc = document.documentElement.classList.contains("color-theme-usc");
          
          let primaryColor = "34, 197, 94";
          let secondaryColor = "234, 179, 8";

          if (!isUsc) {
            primaryColor = "59, 130, 246";
            secondaryColor = "56, 189, 248";
          }

          beams.forEach((beam) => {
            beam.x += Math.cos(beam.angle) * beam.speed;
            beam.y += Math.sin(beam.angle) * beam.speed;

            if (beam.x < -beam.length) beam.x = width + beam.length;
            if (beam.x > width + beam.length) beam.x = -beam.length;
            if (beam.y < -beam.length) beam.y = height + beam.length;
            if (beam.y > height + beam.length) beam.y = -beam.length;

            const grad = ctx.createLinearGradient(
              beam.x,
              beam.y,
              beam.x + Math.cos(beam.angle) * beam.length,
              beam.y + Math.sin(beam.angle) * beam.length
            );

            grad.addColorStop(0, `rgba(${primaryColor}, 0)`);
            grad.addColorStop(0.5, `rgba(${secondaryColor}, ${beam.opacity})`);
            grad.addColorStop(1, `rgba(${primaryColor}, 0)`);

            ctx.strokeStyle = grad;
            ctx.lineWidth = beam.width;
            ctx.beginPath();
            ctx.moveTo(beam.x, beam.y);
            ctx.lineTo(
              beam.x + Math.cos(beam.angle) * beam.length,
              beam.y + Math.sin(beam.angle) * beam.length
            );
            ctx.stroke();
          });

          animationFrameId = requestAnimationFrame(draw);
        } catch (err) {}
      };

      draw();

      return () => {
        window.removeEventListener("resize", handleResize);
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
      };
    } catch (e) {}
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-0 opacity-40 dark:opacity-30"
    />
  );
}
