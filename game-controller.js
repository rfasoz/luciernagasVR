// game-controller.js
// Orquesta: inicio de experiencia, detección de toque por proximidad de mano,
// HUD en RV, pausa/reanudar, y pantalla de fin de sesión.

let gameInstance = null;
let currentSettings = null;
let proximityCheckInterval = null;

function startExperience(settings) {
  currentSettings = settings;
  const overlay = document.getElementById('ui-overlay');
  overlay.classList.add('hidden');

  setTimeout(() => {
    overlay.style.display = 'none';
    buildFirefliesScene();
  }, 850);
}

function buildFirefliesScene() {
  buildForestEnvironment();

  gameInstance = new FireflyGame(currentSettings);
  gameInstance.onScoreChange = updateHUDScore;
  gameInstance.onSessionTick = updateHUDTimer;
  gameInstance.onSessionComplete = showCompletionScreen;

  setupVRHud();
  setupProximityCapture();
  setupPauseControl();

  gameInstance.start();
}

function setupVRHud() {
  const hud = document.getElementById('vr-hud');
  hud.innerHTML = '';
  hud.setAttribute('visible', 'true');

  const bg = document.createElement('a-plane');
  bg.setAttribute('width', '0.9');
  bg.setAttribute('height', '0.32');
  bg.setAttribute('color', '#0B1929');
  bg.setAttribute('material', 'shader: flat; opacity: 0.55; transparent: true');
  bg.setAttribute('position', '0 0 -0.01');
  hud.appendChild(bg);

  const scoreText = document.createElement('a-text');
  scoreText.setAttribute('id', 'hud-score-text');
  scoreText.setAttribute('value', 'Luces reunidas: 0');
  scoreText.setAttribute('align', 'center');
  scoreText.setAttribute('color', '#FFD56B');
  scoreText.setAttribute('width', '2.2');
  scoreText.setAttribute('position', '0 0.06 0');
  hud.appendChild(scoreText);

  const timerText = document.createElement('a-text');
  timerText.setAttribute('id', 'hud-timer-text');
  timerText.setAttribute('value', `Tiempo restante: ${currentSettings.sessionMinutes}:00`);
  timerText.setAttribute('align', 'center');
  timerText.setAttribute('color', '#F5F0E8');
  timerText.setAttribute('width', '1.8');
  timerText.setAttribute('position', '0 -0.06 0');
  hud.appendChild(timerText);
}

function updateHUDScore(score) {
  const el = document.getElementById('hud-score-text');
  if (el) el.setAttribute('value', `Luces reunidas: ${score}`);
}

function updateHUDTimer(elapsedMs, totalMs) {
  const remainingMs = Math.max(0, totalMs - elapsedMs);
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const el = document.getElementById('hud-timer-text');
  if (el) el.setAttribute('value', `Tiempo restante: ${mins}:${secs.toString().padStart(2, '0')}`);
}

// Detección de captura: comprobamos proximidad entre manos y luciérnagas activas.
// Usamos proximidad (no clic de gatillo) porque el gesto natural es "tocar/alcanzar",
// más accesible que requerir precisión de puntería con raycaster.
function setupProximityCapture() {
  if (proximityCheckInterval) clearInterval(proximityCheckInterval);

  proximityCheckInterval = setInterval(() => {
    if (!gameInstance || !gameInstance.isRunning || gameInstance.isPaused) return;

    const leftHand = document.getElementById('leftHand').object3D;
    const rightHand = document.getElementById('rightHand').object3D;
    const handPositions = [leftHand.position, rightHand.position];

    gameInstance.activeFireflies.forEach(fireflyData => {
      if (fireflyData.captured) return;
      const fireflyPos = fireflyData.el.object3D.position;

      for (const handPos of handPositions) {
        const dist = Math.sqrt(
          Math.pow(handPos.x - fireflyPos.x, 2) +
          Math.pow(handPos.y - fireflyPos.y, 2) +
          Math.pow(handPos.z - fireflyPos.z, 2)
        );
        // Radio de captura generoso (0.22m) para no exigir precisión fina —
        // importante si hay neuropatía periférica o destreza fina reducida.
        if (dist < 0.22) {
          fireflyData.el.emit('firefly-touched');
          break;
        }
      }
    });
  }, 100);
}

// Pausa accesible: tecla Espacio (escritorio/pruebas) y botón A/X de los controllers Quest.
function setupPauseControl() {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') togglePause();
  });

  ['leftHand', 'rightHand'].forEach(handId => {
    const hand = document.getElementById(handId);
    hand.addEventListener('abuttondown', togglePause);
    hand.addEventListener('xbuttondown', togglePause);
  });
}

function togglePause() {
  if (!gameInstance) return;
  if (gameInstance.isPaused) {
    gameInstance.resume();
    showPauseOverlay(false);
  } else {
    gameInstance.pause();
    showPauseOverlay(true);
  }
}

function showPauseOverlay(isPaused) {
  let pauseHud = document.getElementById('pause-hud');
  if (isPaused) {
    if (!pauseHud) {
      pauseHud = document.createElement('a-entity');
      pauseHud.setAttribute('id', 'pause-hud');
      pauseHud.setAttribute('position', '0 1.6 -1.2');

      const bg = document.createElement('a-plane');
      bg.setAttribute('width', '1.5');
      bg.setAttribute('height', '0.65');
      bg.setAttribute('color', '#0B1929');
      bg.setAttribute('material', 'shader: flat; opacity: 0.8; transparent: true');
      pauseHud.appendChild(bg);

      const text = document.createElement('a-text');
      text.setAttribute('value', 'En pausa\nPresiona A o X para continuar');
      text.setAttribute('align', 'center');
      text.setAttribute('color', '#FFD56B');
      text.setAttribute('width', '2.4');
      text.setAttribute('position', '0 0.13 0.01');
      pauseHud.appendChild(text);

      // Botón para terminar la sesión por completo en cualquier momento, sin esperar
      // a que se acabe el tiempo. Importante para días de fatiga repentina.
      const endButton = document.createElement('a-plane');
      endButton.setAttribute('width', '0.9');
      endButton.setAttribute('height', '0.16');
      endButton.setAttribute('color', '#9B8BC4');
      endButton.setAttribute('position', '0 -0.18 0.01');
      endButton.setAttribute('class', 'clickable');

      const endText = document.createElement('a-text');
      endText.setAttribute('value', 'Terminar aquí por hoy');
      endText.setAttribute('align', 'center');
      endText.setAttribute('color', '#0B1929');
      endText.setAttribute('width', '2');
      endText.setAttribute('position', '0 0 0.01');
      endButton.appendChild(endText);

      endButton.addEventListener('click', () => {
        gameInstance.stop();
        pauseHud.remove();
        showCompletionScreen();
      });

      pauseHud.appendChild(endButton);
      document.getElementById('main-scene').appendChild(pauseHud);
    }
  } else if (pauseHud) {
    pauseHud.remove();
  }
}

function showCompletionScreen() {
  const hud = document.getElementById('vr-hud');
  hud.setAttribute('visible', 'false');

  const completionHud = document.createElement('a-entity');
  completionHud.setAttribute('id', 'completion-hud');
  completionHud.setAttribute('position', '0 1.6 -1.3');

  const bg = document.createElement('a-plane');
  bg.setAttribute('width', '1.6');
  bg.setAttribute('height', '0.7');
  bg.setAttribute('color', '#0B1929');
  bg.setAttribute('material', 'shader: flat; opacity: 0.85; transparent: true');
  completionHud.appendChild(bg);

  const text = document.createElement('a-text');
  text.setAttribute('value', `Paseo completado\n\nLuces reunidas: ${gameInstance.score}\n\nGracias por este momento contigo misma`);
  text.setAttribute('align', 'center');
  text.setAttribute('color', '#FFD56B');
  text.setAttribute('width', '2.6');
  text.setAttribute('position', '0 0 0.01');
  text.setAttribute('line-height', '50');
  completionHud.appendChild(text);

  document.getElementById('main-scene').appendChild(completionHud);

  setTimeout(() => {
    showReturnToMenuOption(completionHud);
  }, 4000);
}

function showReturnToMenuOption(completionHud) {
  const button = document.createElement('a-plane');
  button.setAttribute('width', '0.8');
  button.setAttribute('height', '0.18');
  button.setAttribute('color', '#FFD56B');
  button.setAttribute('position', '0 -0.27 0.02');
  button.setAttribute('class', 'clickable');

  const buttonText = document.createElement('a-text');
  buttonText.setAttribute('value', 'Volver al inicio');
  buttonText.setAttribute('align', 'center');
  buttonText.setAttribute('color', '#2A2010');
  buttonText.setAttribute('width', '2');
  buttonText.setAttribute('position', '0 0 0.01');
  button.appendChild(buttonText);

  button.addEventListener('click', () => {
    location.reload();
  });

  completionHud.appendChild(button);
}

window.startExperience = startExperience;
