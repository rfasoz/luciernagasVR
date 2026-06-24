// firefly-game.js
// Lógica central: aparición, movimiento orbital suave, y captura de luciérnagas.

class FireflyGame {
  constructor(settings) {
    this.settings = settings;
    this.container = document.getElementById('firefly-container');
    this.activeFireflies = [];
    this.score = 0;
    this.spawnTimer = null;
    this.isPaused = false;
    this.isRunning = false;
    this.onScoreChange = null;
    this.onSessionTick = null;
    this.sessionStartTime = null;
    this.sessionDurationMs = settings.sessionMinutes * 60 * 1000;
    this.sessionTimer = null;
  }

  start() {
    this.isRunning = true;
    this.isPaused = false;
    this.sessionStartTime = Date.now();
    this.scheduleSpawn();
    this.sessionTimer = setInterval(() => this.tickSession(), 1000);
  }

  pause() {
    this.isPaused = true;
    if (this.spawnTimer) clearTimeout(this.spawnTimer);
  }

  resume() {
    if (!this.isRunning) return;
    this.isPaused = false;
    this.scheduleSpawn();
  }

  stop() {
    this.isRunning = false;
    if (this.spawnTimer) clearTimeout(this.spawnTimer);
    if (this.sessionTimer) clearInterval(this.sessionTimer);
    this.activeFireflies.forEach(f => this.removeFirefly(f));
    this.activeFireflies = [];
  }

  updateSettings(newSettings) {
    this.settings = newSettings;
    this.sessionDurationMs = newSettings.sessionMinutes * 60 * 1000;
  }

  tickSession() {
    if (!this.isRunning || this.isPaused) return;
    const elapsed = Date.now() - this.sessionStartTime;
    const remaining = Math.max(0, this.sessionDurationMs - elapsed);
    if (this.onSessionTick) this.onSessionTick(elapsed, this.sessionDurationMs);
    if (remaining <= 0) {
      this.completeSession();
    }
  }

  completeSession() {
    this.stop();
    if (this.onSessionComplete) this.onSessionComplete();
  }

  scheduleSpawn() {
    if (!this.isRunning || this.isPaused) return;
    if (this.activeFireflies.length < this.settings.maxActiveFireflies) {
      this.spawnFirefly();
    }
    this.spawnTimer = setTimeout(() => this.scheduleSpawn(), this.settings.spawnInterval);
  }

  // Genera una posición alcanzable: dentro de un arco frontal cómodo,
  // a una altura entre cadera y por encima de la cabeza (nunca al nivel del suelo o muy alto).
  generateSpawnPosition() {
    const reach = this.settings.reachDistance + 0.9; // distancia base + alcance configurado
    const horizontalAngle = (Math.random() - 0.5) * Math.PI * 1.1; // arco frontal amplio, no detrás
    const verticalAngle = (Math.random() - 0.3) * 0.6; // ligera variación en altura

    const x = Math.sin(horizontalAngle) * reach;
    const z = -Math.cos(horizontalAngle) * reach;
    const y = 1.3 + verticalAngle * 0.8; // entre ~1.0m y ~1.7m, cómodo para alcanzar de pie

    return { x, y: Math.max(0.9, Math.min(1.9, y)), z };
  }

  spawnFirefly() {
    const pos = this.generateSpawnPosition();
    const id = `firefly-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const firefly = document.createElement('a-entity');
    firefly.setAttribute('id', id);
    firefly.setAttribute('position', `${pos.x.toFixed(2)} ${pos.y.toFixed(2)} ${pos.z.toFixed(2)}`);

    // Núcleo luminoso
    const core = document.createElement('a-sphere');
    core.setAttribute('radius', '0.06');
    core.setAttribute('color', '#FFD56B');
    core.setAttribute('material', 'shader: flat; emissive: #FFD56B; emissiveIntensity: 1');
    firefly.appendChild(core);

    // Halo de luz (glow suave)
    const glow = document.createElement('a-sphere');
    glow.setAttribute('radius', '0.14');
    glow.setAttribute('color', '#FFE9A8');
    glow.setAttribute('material', 'shader: flat; opacity: 0.35; transparent: true');
    firefly.appendChild(glow);

    // Luz puntual real para iluminar el entorno cercano
    const light = document.createElement('a-light');
    light.setAttribute('type', 'point');
    light.setAttribute('color', '#FFD56B');
    light.setAttribute('intensity', '0.5');
    light.setAttribute('distance', '3');
    firefly.appendChild(light);

    // Animación de pulso MUY suave (no parpadeo brusco)
    core.setAttribute('animation__pulse', {
      property: 'material.emissiveIntensity',
      from: 0.7, to: 1, dir: 'alternate', loop: true, dur: 1400, easing: 'easeInOutSine'
    });

    // Movimiento orbital lento alrededor de su punto de origen (deriva suave)
    const driftRadius = 0.18 + Math.random() * 0.12;
    const driftDuration = (6000 + Math.random() * 4000) / Math.max(this.settings.fireflySpeed, 0.05);
    this.applyDrift(firefly, pos, driftRadius, driftDuration);

    this.container.appendChild(firefly);

    const fireflyData = {
      id,
      el: firefly,
      spawnTime: Date.now(),
      lifetime: this.settings.fireflyLifetime,
      captured: false
    };
    this.activeFireflies.push(fireflyData);

    // Listener de captura (raycaster del controller dispara este evento)
    firefly.addEventListener('firefly-touched', () => this.captureFirefly(fireflyData));

    // Auto-desaparición suave si no es atrapada (sin penalización, solo se va)
    fireflyData.timeoutId = setTimeout(() => {
      if (!fireflyData.captured) this.releaseFirefly(fireflyData);
    }, this.settings.fireflyLifetime);
  }

  applyDrift(el, basePos, radius, duration) {
    // Trayectoria circular lenta y predecible — fácil de seguir visualmente y con la vista
    const keyframeCount = 4;
    let positions = [];
    for (let i = 0; i <= keyframeCount; i++) {
      const angle = (i / keyframeCount) * Math.PI * 2;
      positions.push(
        `${(basePos.x + Math.cos(angle) * radius).toFixed(2)} ` +
        `${(basePos.y + Math.sin(angle * 0.7) * radius * 0.5).toFixed(2)} ` +
        `${(basePos.z + Math.sin(angle) * radius).toFixed(2)}`
      );
    }
    el.setAttribute('animation__drift', {
      property: 'position',
      to: positions.join(','),
      dur: duration,
      loop: true,
      easing: 'easeInOutSine'
    });
  }

  captureFirefly(fireflyData) {
    if (fireflyData.captured) return;
    fireflyData.captured = true;
    clearTimeout(fireflyData.timeoutId);

    this.score += 1;
    if (this.onScoreChange) this.onScoreChange(this.score);

    // Efecto de captura: destello y partículas doradas, luego desaparece
    this.playCaptureEffect(fireflyData.el);

    setTimeout(() => this.removeFirefly(fireflyData), 600);
  }

  releaseFirefly(fireflyData) {
    // Desaparece suavemente sin efecto de "fallo" — solo se va, sin culpa
    const el = fireflyData.el;
    el.setAttribute('animation__fade', {
      property: 'scale',
      to: '0 0 0',
      dur: 800,
      easing: 'easeInQuad'
    });
    setTimeout(() => this.removeFirefly(fireflyData), 850);
  }

  playCaptureEffect(el) {
    el.removeAttribute('animation__drift');
    el.setAttribute('animation__capture_scale', {
      property: 'scale',
      from: '1 1 1', to: '2.2 2.2 2.2',
      dur: 300, easing: 'easeOutQuad'
    });
    el.setAttribute('animation__capture_fade', {
      property: 'scale',
      from: '2.2 2.2 2.2', to: '0 0 0',
      dur: 300, delay: 300, easing: 'easeInQuad'
    });

    // Partículas simples: pequeñas esferas que se dispersan y caen suavemente
    const particleCount = 6;
    const basePos = el.getAttribute('position');
    for (let i = 0; i < particleCount; i++) {
      const particle = document.createElement('a-sphere');
      particle.setAttribute('radius', '0.025');
      particle.setAttribute('color', '#FFD56B');
      particle.setAttribute('material', 'shader: flat; opacity: 0.9; transparent: true');
      particle.setAttribute('position', `${basePos.x} ${basePos.y} ${basePos.z}`);

      const angle = (i / particleCount) * Math.PI * 2;
      const spreadDist = 0.25;
      const targetX = basePos.x + Math.cos(angle) * spreadDist;
      const targetZ = basePos.z + Math.sin(angle) * spreadDist;
      const targetY = basePos.y - 0.3 - Math.random() * 0.2;

      particle.setAttribute('animation__spread', {
        property: 'position',
        to: `${targetX.toFixed(2)} ${targetY.toFixed(2)} ${targetZ.toFixed(2)}`,
        dur: 700,
        easing: 'easeOutQuad'
      });
      particle.setAttribute('animation__fadeout', {
        property: 'material.opacity',
        to: 0,
        dur: 700,
        easing: 'easeInQuad'
      });

      this.container.appendChild(particle);
      setTimeout(() => particle.remove(), 750);
    }
  }

  removeFirefly(fireflyData) {
    this.activeFireflies = this.activeFireflies.filter(f => f.id !== fireflyData.id);
    if (fireflyData.el && fireflyData.el.parentNode) {
      fireflyData.el.parentNode.removeChild(fireflyData.el);
    }
  }
}

window.FireflyGame = FireflyGame;
