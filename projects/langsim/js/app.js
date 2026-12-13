/**
 * Main application controller for the Language Evolution Simulator
 * Handles UI interactions, simulation control, and application state
 */

class LanguageEvolutionApp {
    constructor() {
        // Application state
        this.simulation = null;
        this.renderer = null;
        this.isRunning = false;
        this.animationId = null;
        this.simulationSpeed = 20; // FPS
        this.lastFrameTime = 0;

        // UI elements
        this.initializeUIElements();

        // Initialize application
        this.initialize();
    }

    initializeUIElements() {
        // Canvas and main elements
        this.canvas = document.getElementById('world-canvas');
        this.loadingScreen = document.getElementById('loading-screen');
        this.loadingBar = document.getElementById('loading-bar');
        this.loadingText = document.querySelector('.loading-text');

        // Control elements
        this.playPauseBtn = document.getElementById('play-pause-btn');
        this.resetBtn = document.getElementById('reset-btn');
        this.newWorldBtn = document.getElementById('new-world-btn');
        this.settingsBtn = document.getElementById('settings-btn');

        // Map mode controls
        this.mapModeSelect = document.getElementById('mapmode-select');
        this.vocabularySelect = document.getElementById('vocabulary-select');
        this.vocabularyLabel = document.getElementById('vocabulary-label');
        // Offer the same meanings as the seed lexicons.
        for (const meaning of VocabularyModule.getVocabularySubset().sort((a, b) => a.localeCompare(b))) {
            this.vocabularySelect.add(new Option(meaning, meaning));
        }
        this.vocabularySelect.value = 'tree';

        // Statistics display
        this.tickCounter = document.getElementById('tick-counter');
        this.languageCount = document.getElementById('language-count');
        this.communityCount = document.getElementById('community-count');

        // Language panel
        this.languagePanel = document.getElementById('language-panel');
        this.closePanelBtn = document.getElementById('close-panel-btn');

        // Settings modal
        this.settingsModal = document.getElementById('settings-modal');
        this.closeSettingsBtn = document.getElementById('close-settings-btn');
        this.applySettingsBtn = document.getElementById('apply-settings-btn');
        this.resetSettingsBtn = document.getElementById('reset-settings-btn');

        // Statistics panel
        this.statsPanel = document.getElementById('stats-panel');
        this.statsBtn = document.getElementById('stats-btn');

        // Help overlay
        this.helpOverlay = document.getElementById('help-overlay');
        this.closeHelpBtn = document.getElementById('close-help-btn');

        // World generation modal
        this.worldGenModal = document.getElementById('world-gen-modal');
        this.generateWorldBtn = document.getElementById('generate-world-btn');
        this.cancelGenBtn = document.getElementById('cancel-gen-btn');

        // Bind event listeners
        this.bindEventListeners();
    }

    bindEventListeners() {
        // Control buttons
        this.playPauseBtn.addEventListener('click', () => this.toggleSimulation());
        this.resetBtn.addEventListener('click', () => this.resetSimulation());
        this.newWorldBtn.addEventListener('click', () => this.showWorldGenModal());
        this.settingsBtn.addEventListener('click', () => this.showSettings());

        // Map mode controls
        this.mapModeSelect.addEventListener('change', (e) => this.setMapMode(e.target.value));
        this.vocabularySelect.addEventListener('change', (e) => this.setVocabularyWord(e.target.value));

        // Panel controls
        this.closePanelBtn.addEventListener('click', () => this.hideLanguagePanel());
        this.statsBtn.addEventListener('click', () => this.toggleStatsPanel());

        // Settings modal
        this.closeSettingsBtn.addEventListener('click', () => this.hideSettings());
        this.applySettingsBtn.addEventListener('click', () => this.applySettings());
        this.resetSettingsBtn.addEventListener('click', () => this.resetSettings());

        // Help
        this.closeHelpBtn.addEventListener('click', () => this.hideHelp());

        // World generation modal
        this.generateWorldBtn.addEventListener('click', () => this.confirmGenerateWorld());
        this.cancelGenBtn.addEventListener('click', () => this.hideWorldGenModal());

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));

        // Canvas events
        this.canvas.addEventListener('languageSelected', (e) => this.showLanguageDetails(e.detail));

        // Settings range inputs
        this.setupSettingsInputs();

        // Resize handling
        new ResizeObserver(() => this.handleResize()).observe(this.canvas.parentElement);

        // Close modals on escape or outside click
        this.setupModalHandling();
    }

    setupSettingsInputs() {
        // Update display values for range inputs
        const rangeInputs = document.querySelectorAll('input[type="range"]');
        rangeInputs.forEach(input => {
            const valueSpan = document.getElementById(input.id + '-value');
            if (valueSpan) {
                input.addEventListener('input', () => {
                    let value = input.value;
                    if (input.id === 'simulation-speed') {
                        value += ' FPS';
                    }
                    valueSpan.textContent = value;
                });
            }
        });
    }

    showWorldGenModal() {
        this.worldGenModal.classList.remove('hidden');
        // Update input values with current settings
        document.getElementById('gen-grid-width').value = CONFIG.GRID_W;
        document.getElementById('gen-grid-height').value = CONFIG.GRID_H;
        document.getElementById('gen-land-prob').value = CONFIG.LAND_PROB_INIT;
        document.getElementById('gen-land-prob-value').textContent = document.getElementById('gen-land-prob').value;
    }

    hideWorldGenModal() {
        this.worldGenModal.classList.add('hidden');
    }

    async confirmGenerateWorld() {
        if (![...this.worldGenModal.querySelectorAll('input')].every(input => input.reportValidity())) return;

        CONFIG.GRID_W = document.getElementById('gen-grid-width').valueAsNumber;
        CONFIG.GRID_H = document.getElementById('gen-grid-height').valueAsNumber;
        CONFIG.LAND_PROB_INIT = document.getElementById('gen-land-prob').valueAsNumber;
        this.seedLanguageCount = document.getElementById('gen-seed-languages').valueAsNumber;
        this.hideWorldGenModal();
        await this.generateNewWorld();
    }

    setupModalHandling() {
        // Close modals on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideSettings();
                this.hideLanguagePanel();
                this.hideHelp();
                this.hideWorldGenModal();
                if (!this.statsPanel.classList.contains('hidden')) this.toggleStatsPanel();
            }
        });

        // Close modals on outside click
        this.settingsModal.addEventListener('click', (e) => {
            if (e.target === this.settingsModal) {
                this.hideSettings();
            }
        });

        this.helpOverlay.addEventListener('click', (e) => {
            if (e.target === this.helpOverlay) {
                this.hideHelp();
            }
        });

        this.worldGenModal.addEventListener('click', (e) => {
            if (e.target === this.worldGenModal) {
                this.hideWorldGenModal();
            }
        });
    }

    async initialize() {
        try {
            this.showLoading('Initializing application...');
            await this.sleep(100);

            // Generate initial world
            await this.generateNewWorld();
        } catch (error) {
            console.error('Failed to initialize application:', error);
            this.showError('Failed to initialize application');
        }
    }

    async generateNewWorld() {
        this.showLoading('Generating new world...');
        this.pauseSimulation();

        try {
            this.updateProgress(10);
            await this.sleep(50);

            // Generate world using current settings
            const width = CONFIG.GRID_W;
            const height = CONFIG.GRID_H;
            const landProb = CONFIG.LAND_PROB_INIT;
            const islandBias = CONFIG.ISLAND_BIAS;
            const smoothSteps = CONFIG.SMOOTH_STEPS;

            this.updateProgress(30);
            await this.sleep(50);

            const worldMask = WorldModule.generateProceduralWorld(width, height, landProb, islandBias, smoothSteps);
            this.updateProgress(50);
            await this.sleep(50);

            const world = new WorldModule.World(worldMask);
            this.updateProgress(70);
            await this.sleep(50);

            const seedCount = this.seedLanguageCount || CONFIG.STARTER_WORDS.length;
            this.simulation = new SimulationModule.LanguageEvolutionSimulation(world, seedCount);
            this.updateProgress(85);
            await this.sleep(50);

            this.hideLanguagePanel();
            this.renderer?.dispose();
            this.renderer = new VisualizationModule.LanguageRenderer(this.canvas, world, this.simulation);
            this.renderer.mapMode = this.mapModeSelect.value;
            this.renderer.vocabularyWord = this.vocabularySelect.value;

            // Ensure canvas is properly sized
            this.handleResize();
            this.updateProgress(95);
            await this.sleep(50);

            this.updateProgress(100);
            await this.sleep(50);

            // Update UI
            this.updateMapModeUI();
            this.updateUI();

            // Hide loading screen
            this.hideLoading();

        } catch (error) {
            console.error('Failed to generate world:', error);
            this.showError('Failed to generate world');
            this.hideLoading();
        }
    }

    async resetSimulation() {
        if (!this.simulation) return;

        this.showLoading('Resetting simulation...');
        this.pauseSimulation();

        try {
            await this.sleep(100);

            // Create new simulation with same world and seed count
            const seedCount = this.seedLanguageCount || CONFIG.STARTER_WORDS.length;
            this.simulation = new SimulationModule.LanguageEvolutionSimulation(this.simulation.world, seedCount);
            this.hideLanguagePanel();
            this.renderer.simulation = this.simulation;

            this.renderer.draw();
            this.updateUI();

        } catch (error) {
            console.error('Failed to reset simulation:', error);
            this.showError('Failed to reset simulation');
        } finally {
            this.hideLoading();
        }
    }

    toggleSimulation() {
        if (this.isRunning) {
            this.pauseSimulation();
        } else {
            this.startSimulation();
        }
    }

    startSimulation() {
        if (!this.simulation || this.isRunning) return;

        this.isRunning = true;
        this.playPauseBtn.textContent = 'Pause';
        this.playPauseBtn.classList.remove('paused');
        this.playPauseBtn.classList.add('playing');

        this.lastFrameTime = performance.now();
        this.animationLoop();
    }

    pauseSimulation() {
        this.isRunning = false;
        this.playPauseBtn.textContent = 'Play';
        this.playPauseBtn.classList.remove('playing');
        this.playPauseBtn.classList.add('paused');

        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    animationLoop(currentTime = performance.now()) {
        if (!this.isRunning) return;

        const deltaTime = currentTime - this.lastFrameTime;
        const targetFrameTime = 1000 / this.simulationSpeed;

        if (deltaTime >= targetFrameTime) {
            // Update simulation
            if (this.simulation) {
                this.simulation.step();
                this.renderer.draw();
                this.updateUI();
            }

            this.lastFrameTime = currentTime;
        }

        this.animationId = requestAnimationFrame((time) => this.animationLoop(time));
    }

    setMapMode(mode) {
        if (this.renderer && Object.values(VisualizationModule.MapMode).includes(mode)) {
            this.renderer.mapMode = mode;
            this.updateMapModeUI();
            this.renderer.draw();
        }
    }

    setVocabularyWord(word) {
        if (this.renderer) {
            this.renderer.vocabularyWord = word;
            if (this.renderer.mapMode === VisualizationModule.MapMode.VOCABULARY_ITEM) {
                this.renderer.draw();
            }
        }
    }

    updateMapModeUI() {
        if (!this.renderer) return;

        const isVocabMode = this.renderer.mapMode === VisualizationModule.MapMode.VOCABULARY_ITEM;
        this.vocabularySelect.style.display = isVocabMode ? 'inline-block' : 'none';
        this.vocabularyLabel.style.display = isVocabMode ? 'inline-block' : 'none';
    }

    updateUI() {
        if (!this.simulation) return;

        const stats = this.simulation.getDetailedStats();

        // Update header statistics
        this.tickCounter.textContent = `Tick: ${stats.tick}`;
        this.languageCount.textContent = `Languages: ${stats.languages}`;
        this.communityCount.textContent = `Communities: ${stats.speakingCommunities}/${stats.totalCommunities}`;

        if (!this.statsPanel.classList.contains('hidden')) this.updateStatsPanel(stats);
    }

    updateStatsPanel(stats) {
        const leaderboard = document.getElementById('language-leaderboard');
        const sampleWords = document.getElementById('sample-words-list');

        if (leaderboard && stats.topLanguages) {
            leaderboard.innerHTML = '';
            stats.topLanguages.slice(0, 8).forEach((item, index) => {
                const div = document.createElement('div');
                div.className = 'leaderboard-item';
                div.innerHTML = `
                    <span>${index + 1}. ${item.language.name}</span>
                    <span>${item.speakers} speakers</span>
                `;
                leaderboard.appendChild(div);
            });
        }

        if (sampleWords && this.simulation.languages.size > 0) {
            // Keep examples readable while the simulation advances.
            const sampleLang = stats.topLanguages?.[0]?.language ?? this.simulation.languages.values().next().value;
            document.querySelector('#sample-words h4').textContent = `Sample Words · ${sampleLang.name}`;
            const sampleWordEntries = Array.from(sampleLang.lexicon.entries()).slice(0, 5);

            sampleWords.innerHTML = '';
            sampleWordEntries.forEach(([meaning, word]) => {
                const div = document.createElement('div');
                div.className = 'sample-word';
                div.textContent = `${word.stringForm} = "${meaning}"`;
                sampleWords.appendChild(div);
            });
        }
    }

    showLanguageDetails(language) {
        const detail = new VisualizationModule.LanguageDetailDisplay(language);

        // Update language panel content
        this.updateLanguagePanel(detail);
        this.showLanguagePanel();
    }

    updateLanguagePanel(detail) {
        const overviewData = detail.getOverviewData();
        const phonologyData = detail.getPhonologyData();

        // Update overview section
        document.getElementById('language-title').textContent = `Language: ${overviewData.name}`;
        document.getElementById('lang-id').textContent = overviewData.id;
        document.getElementById('lang-generation').textContent = overviewData.generation;
        document.getElementById('lang-prestige').textContent = overviewData.prestige;
        document.getElementById('lang-conservatism').textContent = overviewData.conservatism;
        document.getElementById('lang-phonemes').textContent = overviewData.phonemes;
        document.getElementById('lang-vocabulary').textContent = overviewData.vocabulary;

        // Update phonology section
        document.getElementById('vowel-count').textContent = phonologyData.vowels.length;
        document.getElementById('vowel-list').textContent = phonologyData.vowels.join(' ');
        document.getElementById('consonant-count').textContent = phonologyData.consonants.length;
        document.getElementById('consonant-list').textContent = phonologyData.consonants.join(' ');
        document.getElementById('constraints-summary').textContent = phonologyData.constraintsSummary;

        // Update vocabulary section
        this.updateVocabularyDisplay(detail);

        // Set up vocabulary search
        const vocabSearch = document.getElementById('vocab-search');
        vocabSearch.value = '';
        vocabSearch.oninput = (e) => {
            this.updateVocabularyDisplay(detail, e.target.value);
        };
    }

    updateVocabularyDisplay(detail, searchTerm = '') {
        const vocabularyList = document.getElementById('vocabulary-list');
        const vocabData = detail.searchVocabulary(searchTerm);

        vocabularyList.innerHTML = '';

        if (vocabData.length === 0) {
            const div = document.createElement('div');
            div.className = 'vocab-item';
            div.textContent = 'No matching vocabulary found.';
            vocabularyList.appendChild(div);
            return;
        }

        vocabData.slice(0, 100).forEach(item => { // Limit to 100 items for performance
            const div = document.createElement('div');
            div.className = 'vocab-item';

            let originText = '';
            if (item.borrowed) {
                // Get the donor language name from simulation
                const donorLang = this.simulation?.languages?.get(item.borrowed);
                const donorName = donorLang ? donorLang.name : `lang ${item.borrowed}`;
                originText = ` (borrowed from ${donorName})`;
            } else if (item.generation > 0) {
                originText = ` (gen ${item.generation})`;
            }

            div.innerHTML = `
                <div>
                    <span class="vocab-meaning">${item.meaning}</span>
                    <span class="vocab-word">${item.form}</span>
                </div>
                ${originText ? `<div class="vocab-origin">${originText}</div>` : ''}
            `;
            vocabularyList.appendChild(div);
        });

        if (vocabData.length > 100) {
            const div = document.createElement('div');
            div.className = 'vocab-item';
            div.style.fontStyle = 'italic';
            div.textContent = `... and ${vocabData.length - 100} more words`;
            vocabularyList.appendChild(div);
        }
    }

    showLanguagePanel() {
        if (!this.statsPanel.classList.contains('hidden')) this.toggleStatsPanel();
        this.languagePanel.classList.remove('hidden');
    }

    hideLanguagePanel() {
        this.languagePanel.classList.add('hidden');
    }

    showSettings() {
        this.loadCurrentSettings();
        this.settingsModal.classList.remove('hidden');
    }

    hideSettings() {
        this.settingsModal.classList.add('hidden');
    }

    showHelp() {
        this.helpOverlay.classList.remove('hidden');
    }

    hideHelp() {
        this.helpOverlay.classList.add('hidden');
    }

    toggleStatsPanel() {
        const hidden = this.statsPanel.classList.toggle('hidden');
        this.statsBtn.setAttribute('aria-expanded', String(!hidden));
        if (!hidden) {
            this.hideLanguagePanel();
            this.updateUI();
        }
    }

    loadCurrentSettings() {
        // Load current settings into the form
        document.getElementById('grid-width').value = CONFIG.GRID_W;
        document.getElementById('grid-height').value = CONFIG.GRID_H;
        document.getElementById('land-prob').value = CONFIG.LAND_PROB_INIT;
        document.getElementById('island-bias').value = CONFIG.ISLAND_BIAS;
        document.getElementById('smooth-steps').value = CONFIG.SMOOTH_STEPS;

        document.getElementById('p-mutate').value = CONFIG.P_MUTATE;
        document.getElementById('p-spread').value = CONFIG.P_SPREAD;
        document.getElementById('p-borrow').value = CONFIG.P_BORROW;
        document.getElementById('p-split').value = CONFIG.P_LANGUAGE_SPLIT;
        document.getElementById('p-long-distance').value = CONFIG.P_LONG_DISTANCE_SPREAD;

        document.getElementById('draw-boundaries').checked = CONFIG.DRAW_BOUNDARIES;
        document.getElementById('print-stats').checked = CONFIG.PRINT_STATS;
        document.getElementById('simulation-speed').value = this.simulationSpeed;

        // Trigger input events to update displays
        document.querySelectorAll('input[type="range"]').forEach(input => {
            input.dispatchEvent(new Event('input'));
        });
    }

    applySettings() {
        if (![...this.settingsModal.querySelectorAll('input')].every(input => input.reportValidity())) return;
        try {
            // Update CONFIG values
            CONFIG.GRID_W = parseInt(document.getElementById('grid-width').value);
            CONFIG.GRID_H = parseInt(document.getElementById('grid-height').value);
            CONFIG.LAND_PROB_INIT = parseFloat(document.getElementById('land-prob').value);
            CONFIG.ISLAND_BIAS = parseFloat(document.getElementById('island-bias').value);
            CONFIG.SMOOTH_STEPS = parseInt(document.getElementById('smooth-steps').value);

            CONFIG.P_MUTATE = parseFloat(document.getElementById('p-mutate').value);
            CONFIG.P_SPREAD = parseFloat(document.getElementById('p-spread').value);
            CONFIG.P_BORROW = parseFloat(document.getElementById('p-borrow').value);
            CONFIG.P_LANGUAGE_SPLIT = parseFloat(document.getElementById('p-split').value);
            CONFIG.P_LONG_DISTANCE_SPREAD = parseFloat(document.getElementById('p-long-distance').value);

            CONFIG.DRAW_BOUNDARIES = document.getElementById('draw-boundaries').checked;
            CONFIG.PRINT_STATS = document.getElementById('print-stats').checked;
            this.simulationSpeed = parseInt(document.getElementById('simulation-speed').value);

            this.hideSettings();

            // Redraw if renderer exists
            if (this.renderer) {
                this.renderer.draw();
            }

        } catch (error) {
            console.error('Failed to apply settings:', error);
            this.showError('Failed to apply settings');
        }
    }

    resetSettings() {
        CONFIG.reset();
        this.simulationSpeed = CONFIG.DEFAULT_FPS;
        this.loadCurrentSettings();
    }

    handleKeyboard(event) {
        if (!this.loadingScreen.classList.contains('hidden') ||
            event.target.matches('input, textarea, select') ||
            (event.target.matches('button') && event.code === 'Space') ||
            document.querySelector('.modal:not(.hidden)')) {
            return;
        }

        switch (event.code) {
            case 'Space':
                event.preventDefault();
                this.toggleSimulation();
                break;
            case 'KeyR':
                event.preventDefault();
                this.resetSimulation();
                break;
            case 'KeyN':
                event.preventDefault();
                this.generateNewWorld();
                break;
            case 'KeyM':
                event.preventDefault();
                if (this.renderer) {
                    this.renderer.cycleMapMode();
                    this.mapModeSelect.value = this.renderer.mapMode;
                    this.updateMapModeUI();
                    this.renderer.draw();
                }
                break;
            case 'KeyV':
                event.preventDefault();
                if (this.renderer) {
                    const select = this.vocabularySelect;
                    select.selectedIndex = (select.selectedIndex + 1) % select.options.length;
                    this.setVocabularyWord(select.value);
                }
                break;
            case 'KeyS':
                event.preventDefault();
                this.toggleStatsPanel();
                break;
            case 'KeyH':
            case 'Slash': // '?' key
                if (event.shiftKey && event.code === 'Slash') {
                    event.preventDefault();
                    this.showHelp();
                } else if (event.code === 'KeyH') {
                    event.preventDefault();
                    this.showHelp();
                }
                break;
            case 'Escape':
                this.hideSettings();
                this.hideLanguagePanel();
                this.hideHelp();
                break;
        }
    }

    handleResize() {
        if (this.renderer) {
            const container = this.canvas.parentElement;
            const rect = container.getBoundingClientRect();
            this.renderer.resize(rect.width, rect.height);
            this.renderer.draw();
        }
    }

    showLoading(text = 'Loading...') {
        this.loadingText.textContent = text;
        this.loadingScreen.classList.remove('hidden');
        this.updateProgress(0);
    }

    hideLoading() {
        this.loadingScreen.classList.add('hidden');
    }

    updateProgress(percent) {
        this.loadingBar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
    }

    showError(message) {
        console.error(message);
        // Could implement a toast notification system here
        alert(message);
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new LanguageEvolutionApp();
});

// Export for global access
window.LanguageEvolutionApp = LanguageEvolutionApp;
