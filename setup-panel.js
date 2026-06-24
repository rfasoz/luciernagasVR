// setup-panel.js
// Panel de bienvenida y configuración antes de entrar en RV.
// Diseñado para ser simple: perfiles preconfigurados + ajuste fino opcional.

const INTENSITY_PROFILES = {
  suave: {
    label: 'Suave',
    description: 'Movimientos cortos, ritmo lento. Ideal para días de poca energía.',
    spawnInterval: 4200,      // ms entre apariciones de luciérnagas
    reachDistance: 0.35,      // metros de estiramiento de brazo necesario (cerca del cuerpo)
    fireflyLifetime: 14000,   // ms que dura una luciérnaga antes de desaparecer sola
    fireflySpeed: 0.15,       // velocidad de movimiento ambiental
    sessionMinutes: 5,
    maxActiveFireflies: 2
  },
  moderado: {
    label: 'Moderado',
    description: 'Más alcance y ritmo. Para días con energía estable.',
    spawnInterval: 2800,
    reachDistance: 0.55,
    fireflyLifetime: 11000,
    fireflySpeed: 0.28,
    sessionMinutes: 8,
    maxActiveFireflies: 3
  },
  activo: {
    label: 'Activo',
    description: 'Estiramientos más amplios y giros de torso. Para días con buena energía.',
    spawnInterval: 1900,
    reachDistance: 0.75,
    fireflyLifetime: 9000,
    fireflySpeed: 0.4,
    sessionMinutes: 10,
    maxActiveFireflies: 4
  }
};

let selectedProfile = null;
let customSettings = null;

function renderSetupPanel() {
  const overlay = document.getElementById('ui-overlay');

  overlay.innerHTML = `
    <div class="setup-card">
      <p class="setup-eyebrow">Bosque de Luciérnagas</p>
      <h1 class="setup-title">Un paseo nocturno<br>a tu propio ritmo</h1>
      <p class="setup-sub">Elige cómo te sientes hoy. Puedes cambiarlo en cualquier momento dentro de la experiencia.</p>

      <div class="profile-grid" id="profile-grid">
        ${Object.entries(INTENSITY_PROFILES).map(([key, p]) => `
          <button class="profile-card" data-profile="${key}">
            <span class="profile-name">${p.label}</span>
            <span class="profile-desc">${p.description}</span>
            <span class="profile-meta">${p.sessionMinutes} min sugeridos</span>
          </button>
        `).join('')}
      </div>

      <button class="link-button" id="toggle-advanced">Ajustar manualmente</button>

      <div class="advanced-panel" id="advanced-panel" style="display:none;">
        <label class="slider-row">
          <span>Ritmo de aparición</span>
          <input type="range" id="slider-speed" min="1" max="10" value="5">
        </label>
        <label class="slider-row">
          <span>Distancia de alcance</span>
          <input type="range" id="slider-reach" min="1" max="10" value="5">
        </label>
        <label class="slider-row">
          <span>Duración de sesión (min)</span>
          <input type="range" id="slider-duration" min="3" max="15" value="8">
          <span id="duration-value">8 min</span>
        </label>
      </div>

      <button class="start-button" id="start-button" disabled>Elige un ritmo para comenzar</button>

      <p class="setup-footnote">Puedes hacer pausa o terminar en cualquier momento. No hay penalizaciones ni límites de tiempo estrictos.</p>
    </div>
  `;

  injectSetupStyles();
  attachSetupListeners();
}

function injectSetupStyles() {
  if (document.getElementById('setup-styles')) return;
  const style = document.createElement('style');
  style.id = 'setup-styles';
  style.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Outfit:wght@300;400;500;600&display=swap');

    .setup-card {
      max-width: 560px;
      width: 90vw;
      padding: 48px 40px;
      text-align: center;
      font-family: 'Outfit', sans-serif;
    }

    .setup-eyebrow {
      font-size: 13px;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--lavender);
      margin: 0 0 16px;
      font-weight: 500;
    }

    .setup-title {
      font-family: 'Fraunces', serif;
      font-size: 38px;
      font-weight: 500;
      line-height: 1.2;
      color: var(--warm-white);
      margin: 0 0 16px;
    }

    .setup-sub {
      color: #B8C4CC;
      font-size: 16px;
      line-height: 1.5;
      margin: 0 0 32px;
      font-weight: 300;
    }

    .profile-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 12px;
      margin-bottom: 20px;
    }

    .profile-card {
      background: rgba(245, 240, 232, 0.04);
      border: 1.5px solid rgba(245, 240, 232, 0.12);
      border-radius: 14px;
      padding: 20px 14px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 8px;
      transition: all 0.25s ease;
      color: var(--warm-white);
      text-align: left;
    }

    .profile-card:hover {
      border-color: var(--firefly-gold);
      background: rgba(255, 213, 107, 0.06);
    }

    .profile-card.selected {
      border-color: var(--firefly-gold);
      background: rgba(255, 213, 107, 0.1);
      box-shadow: 0 0 0 1px var(--firefly-gold);
    }

    .profile-name {
      font-family: 'Fraunces', serif;
      font-size: 19px;
      font-weight: 500;
    }

    .profile-desc {
      font-size: 12.5px;
      color: #9FAEB8;
      line-height: 1.4;
      font-weight: 300;
    }

    .profile-meta {
      font-size: 11px;
      color: var(--lavender);
      margin-top: auto;
      font-weight: 500;
    }

    .link-button {
      background: none;
      border: none;
      color: #8FA0AB;
      font-size: 13px;
      text-decoration: underline;
      cursor: pointer;
      margin-bottom: 8px;
      font-family: 'Outfit', sans-serif;
    }

    .advanced-panel {
      background: rgba(245, 240, 232, 0.03);
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 20px;
      text-align: left;
    }

    .slider-row {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
      font-size: 13px;
      color: #C5CFD6;
    }

    .slider-row span:first-child {
      flex: 0 0 140px;
    }

    .slider-row input[type="range"] {
      flex: 1;
      accent-color: var(--firefly-gold);
    }

    .start-button {
      width: 100%;
      padding: 16px;
      border-radius: 12px;
      border: none;
      background: var(--firefly-gold);
      color: #2A2010;
      font-family: 'Outfit', sans-serif;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: opacity 0.2s ease, transform 0.15s ease;
      margin-bottom: 16px;
    }

    .start-button:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }

    .start-button:not(:disabled):hover {
      transform: translateY(-1px);
    }

    .setup-footnote {
      font-size: 12px;
      color: #6E7C86;
      line-height: 1.5;
      margin: 0;
      font-weight: 300;
    }

    @media (max-width: 600px) {
      .profile-grid { grid-template-columns: 1fr; }
      .setup-title { font-size: 28px; }
    }
  `;
  document.head.appendChild(style);
}

function attachSetupListeners() {
  const cards = document.querySelectorAll('.profile-card');
  const startButton = document.getElementById('start-button');
  const advancedToggle = document.getElementById('toggle-advanced');
  const advancedPanel = document.getElementById('advanced-panel');
  const durationSlider = document.getElementById('slider-duration');
  const durationValue = document.getElementById('duration-value');

  cards.forEach(card => {
    card.addEventListener('click', () => {
      cards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedProfile = card.dataset.profile;
      customSettings = null;
      startButton.disabled = false;
      startButton.textContent = `Comenzar en modo ${INTENSITY_PROFILES[selectedProfile].label}`;
    });
  });

  advancedToggle.addEventListener('click', () => {
    const isHidden = advancedPanel.style.display === 'none';
    advancedPanel.style.display = isHidden ? 'block' : 'none';
    advancedToggle.textContent = isHidden ? 'Ocultar ajustes' : 'Ajustar manualmente';

    if (isHidden) {
      // Al abrir el panel manual, generar configuración a partir de los valores
      // por defecto de los sliders, para que el botón de inicio quede listo de inmediato.
      cards.forEach(c => c.classList.remove('selected'));
      selectedProfile = null;
      buildCustomSettings();
      startButton.disabled = false;
      startButton.textContent = 'Comenzar con ajustes personalizados';
    }
  });

  durationSlider.addEventListener('input', (e) => {
    durationValue.textContent = `${e.target.value} min`;
  });

  [
    document.getElementById('slider-speed'),
    document.getElementById('slider-reach'),
    durationSlider
  ].forEach(slider => {
    slider.addEventListener('input', () => {
      cards.forEach(c => c.classList.remove('selected'));
      selectedProfile = null;
      buildCustomSettings();
      startButton.disabled = false;
      startButton.textContent = 'Comenzar con ajustes personalizados';
    });
  });

  startButton.addEventListener('click', () => {
    const settings = customSettings || INTENSITY_PROFILES[selectedProfile];
    startExperience(settings);
  });
}

function buildCustomSettings() {
  const speedVal = parseInt(document.getElementById('slider-speed').value, 10);
  const reachVal = parseInt(document.getElementById('slider-reach').value, 10);
  const durationVal = parseInt(document.getElementById('slider-duration').value, 10);

  // Mapeo de escalas 1-10 a rangos de juego reales, manteniendo límites seguros
  customSettings = {
    label: 'Personalizado',
    spawnInterval: mapRange(speedVal, 1, 10, 5000, 1600),
    reachDistance: mapRange(reachVal, 1, 10, 0.25, 0.8),
    fireflyLifetime: mapRange(speedVal, 1, 10, 16000, 8000),
    fireflySpeed: mapRange(speedVal, 1, 10, 0.12, 0.45),
    sessionMinutes: durationVal,
    maxActiveFireflies: Math.round(mapRange(reachVal, 1, 10, 2, 4))
  };
}

function mapRange(value, inMin, inMax, outMin, outMax) {
  return outMin + ((value - inMin) / (inMax - inMin)) * (outMax - outMin);
}

window.addEventListener('DOMContentLoaded', renderSetupPanel);
