import React, { useRef, useEffect, useCallback } from 'react';
import { SimulationState } from '../types/simulation';
import { Renderer } from '../utils/renderer';

interface SimulationCanvasProps {
  simulationState: SimulationState;
  onCameraUpdate: (camera: Partial<SimulationState['camera']>) => void;
  onCanvasClick?: (x: number, y: number) => void;
  isClickModeActive?: boolean;
  showEllipsoid?: boolean;
  showParticles?: boolean;
}
export function SimulationCanvas({ 
  simulationState, 
  onCameraUpdate, 
  onCanvasClick,
  isClickModeActive = false,
  showEllipsoid = false,
  showParticles = true
}: SimulationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const isDraggingRef = useRef(false);
  const lastPointerPosRef = useRef({ x: 0, y: 0 });
  const { internalWidth, internalHeight } = simulationState.canvas;

  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    if (!isClickModeActive || !onCanvasClick || isDraggingRef.current) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    // Pointer positions are in CSS pixels. The backing store also includes devicePixelRatio.
    const scaleX = internalWidth / rect.width;
    const scaleY = internalHeight / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    
    onCanvasClick(x, y);
  }, [isClickModeActive, onCanvasClick, internalWidth, internalHeight]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!e.isPrimary || e.button !== 0 || !simulationState.settings.is3D || isClickModeActive) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;
    lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
  }, [simulationState.settings.is3D, isClickModeActive]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!e.isPrimary || !isDraggingRef.current || !simulationState.settings.is3D) return;

    const deltaX = e.clientX - lastPointerPosRef.current.x;
    const deltaY = e.clientY - lastPointerPosRef.current.y;

    const sensitivity = 0.005;
    const newRotationX = simulationState.camera.rotation.x + deltaY * sensitivity;
    const newRotationY = simulationState.camera.rotation.y + deltaX * sensitivity;

    onCameraUpdate({
      rotation: {
        x: Math.max(-Math.PI / 2, Math.min(Math.PI / 2, newRotationX)),
        y: newRotationY
      }
    });

    lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
  }, [simulationState.camera.rotation, simulationState.settings.is3D, onCameraUpdate]);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.isPrimary) isDraggingRef.current = false;
  }, []);

  const handleWheel = useCallback((e: WheelEvent) => {
    if (!simulationState.settings.is3D) return;

    e.preventDefault();
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.1, Math.min(5, simulationState.camera.zoom * zoomFactor));

    onCameraUpdate({ zoom: newZoom });
  }, [simulationState.camera.zoom, simulationState.settings.is3D, onCameraUpdate]);

  // Add wheel event listener with passive: false to allow preventDefault
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      canvas.removeEventListener('wheel', handleWheel);
    };
  }, [handleWheel]);

  // Initialize renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set high DPI canvas
    const dpr = window.devicePixelRatio || 1;
    canvas.width = internalWidth * dpr;
    canvas.height = internalHeight * dpr;
    ctx.scale(dpr, dpr);
  }, [internalWidth, internalHeight]);

  // Camera changes don't require resetting the drawing buffer.
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) rendererRef.current = new Renderer(ctx, simulationState.camera);
  }, [simulationState.camera]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx || !rendererRef.current) return;

    // Clear canvas
    rendererRef.current.clear();

    // Set background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, internalWidth, internalHeight);

    // Draw 3D grid if in 3D mode
    if (simulationState.settings.is3D) {
      rendererRef.current.draw3DGrid();
    }

    // Sort particles by depth for proper rendering in 3D
    const sortedParticles = simulationState.settings.is3D ? [...simulationState.particles] : simulationState.particles;
    if (simulationState.settings.is3D) {
      sortedParticles.sort((a, b) => {
        const depthA = rendererRef.current!.calculateDepth(a.position);
        const depthB = rendererRef.current!.calculateDepth(b.position);
        return depthB - depthA; // Far to near
      });
    }

    // Draw ghost trails (fading trails from deleted particles)
    if (showParticles) {
      simulationState.ghostTrails.forEach(ghost => {
        rendererRef.current!.drawGhostTrail(
          ghost.trail,
          ghost.color,
          ghost.opacity,
          simulationState.settings.is3D
        );
      });
    }

    // Draw particle trails (only for top N most massive particles)
    if (showParticles && simulationState.settings.trailOpacity > 0) {
      const particlesByMass = [...sortedParticles].sort((a, b) => b.mass - a.mass);
      const topN = particlesByMass.slice(0, simulationState.settings.trailCount);
      const currentTime = performance.now();
      const TRAIL_FADE_IN_DURATION = 1000; // 1 second fade in

      topN.forEach(particle => {
        // Calculate fade-in opacity based on trail start time
        let opacity = simulationState.settings.trailOpacity;
        if (particle.trailStartTime !== undefined) {
          const timeSinceStart = currentTime - particle.trailStartTime;
          if (timeSinceStart < TRAIL_FADE_IN_DURATION) {
            // Fade in from 0 to full opacity
            const fadeInProgress = timeSinceStart / TRAIL_FADE_IN_DURATION;
            opacity = simulationState.settings.trailOpacity * fadeInProgress;
          }
        }

        rendererRef.current!.drawTrail(
          particle,
          simulationState.settings.is3D,
          opacity
        );
      });
    }

    // Draw particles
    if (showParticles) {
      sortedParticles.forEach(particle => {
        rendererRef.current!.drawParticle(particle, simulationState.settings.is3D);
      });
    }

    // Draw mass ellipsoid if available and in 3D mode (always draw last computed to avoid flicker)
    if (simulationState.massEllipsoid && simulationState.settings.is3D && showEllipsoid) {
      rendererRef.current!.drawMassEllipsoid(simulationState.massEllipsoid, simulationState.settings.is3D);
    }
  }, [simulationState, showEllipsoid, showParticles, internalWidth, internalHeight]);

  return (
    <div className="relative bg-gray-900 rounded-lg overflow-hidden shadow-xl">
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        className={`${
          isClickModeActive
            ? 'cursor-crosshair'
            : simulationState.settings.is3D
              ? 'cursor-grab active:cursor-grabbing'
              : 'cursor-default'
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onLostPointerCapture={handlePointerUp}
        onClick={handleCanvasClick}
        style={{
          width: '100%', height: 'auto', display: 'block',
          touchAction: simulationState.settings.is3D && !isClickModeActive ? 'none' : 'auto'
        }}
      />
    </div>
  );
}
