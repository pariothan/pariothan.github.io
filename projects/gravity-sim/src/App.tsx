
import { useSimulation } from './hooks/useSimulation';
import { SimulationCanvas } from './components/SimulationCanvas';
import { ControlPanel } from './components/ControlPanel';
import { DotCreationPanel } from './components/DotCreationPanel';
import { Atom } from 'lucide-react';

function App() {
  const {
    simulationState,
    updateSettings,
    updateCamera,
    resetSimulation,
    addParticles,
    addParticleAtPosition,
    toggleClickMode,
    isClickModeActive,
    clickModeMass,
    toggleEllipsoid,
    showEllipsoid,
    toggleParticles,
    showParticles
  } = useSimulation();

  return (
    <div className="min-h-screen bg-parchment text-ink">
      {/* Header */}
      <header className="bg-manuscript shadow-lg border-b-2 border-gold">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:py-6">
          <div className="flex items-center gap-3">
            <div className="hidden sm:block p-3 bg-gold rounded border-2 border-manuscript">
              <Atom size={32} className="text-manuscript" />
            </div>
            <div>
              <h1 className="text-xl sm:text-3xl lg:text-4xl text-balance font-cinzel font-semibold text-parchment">
                PHILOSOPHIÆ NATURALIS PRINCIPIA MATHEMATICA
              </h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-4 sm:py-8 animate-fadeIn">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-8">
          {/* Simulation Canvas */}
          <div className="min-w-0 xl:col-span-2">
            <div className="gold-glow rounded-lg mx-auto max-w-[800px]">
              <SimulationCanvas
                simulationState={simulationState}
                onCameraUpdate={updateCamera}
                onCanvasClick={(x, y) => addParticleAtPosition(x, y, clickModeMass)}
                isClickModeActive={isClickModeActive}
                showEllipsoid={showEllipsoid}
                showParticles={showParticles}
              />
            </div>

            {(isClickModeActive || simulationState.settings.is3D) && (
              <p className="mt-3 text-center text-sm text-ink font-crimson italic">
                {isClickModeActive
                  ? `Tap the canvas to place a particle of mass ${clickModeMass.toFixed(1)}`
                  : 'Drag to rotate the view. Use a scroll wheel to zoom.'}
              </p>
            )}
          </div>

          {/* Control Panels */}
          <div className="min-w-0 xl:col-span-1">
            <div className="space-y-6">
              <ControlPanel
                settings={simulationState.settings}
                onSettingsChange={updateSettings}
                onReset={resetSimulation}
                particleCount={simulationState.particles.length}
                performance={simulationState.performance}
                onToggleEllipsoid={toggleEllipsoid}
                showEllipsoid={showEllipsoid}
                onToggleParticles={toggleParticles}
                showParticles={showParticles}
              />

              <DotCreationPanel
                onBatchSpawn={(count, mass) => addParticles(count, mass)}
                onToggleClickMode={(enabled, mass) => toggleClickMode(enabled, mass)}
                isClickModeActive={isClickModeActive}
                clickModeMass={clickModeMass}
              />
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}

export default App;
