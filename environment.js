// environment.js
// Construye el bosque nocturno: suelo, árboles, niebla suave, estrellas.
// Todo estático o con animaciones MUY lentas y predecibles (evitar mareo).

function buildForestEnvironment() {
  const env = document.getElementById('forest-environment');

  // Niebla suave para profundidad, sin ocultar demasiado (evita sensación de encierro)
  const scene = document.getElementById('main-scene');
  scene.setAttribute('fog', 'type: exponential; color: #0B1929; density: 0.045');

  // Suelo: musgo suave, ligeramente irregular visualmente vía textura de color
  const ground = document.createElement('a-circle');
  ground.setAttribute('radius', '18');
  ground.setAttribute('rotation', '-90 0 0');
  ground.setAttribute('color', '#1A2E26');
  ground.setAttribute('material', 'shader: standard; roughness: 1; metalness: 0');
  env.appendChild(ground);

  // Anillo de luz cálida en el suelo, marca el área segura de juego (importante: orientación espacial)
  const safetyRing = document.createElement('a-ring');
  safetyRing.setAttribute('radius-inner', '1.55');
  safetyRing.setAttribute('radius-outer', '1.65');
  safetyRing.setAttribute('rotation', '-90 0 0');
  safetyRing.setAttribute('position', '0 0.01 0');
  safetyRing.setAttribute('color', '#FFD56B');
  safetyRing.setAttribute('material', 'shader: flat; opacity: 0.35; side: double');
  env.appendChild(safetyRing);

  // Cielo: gradiente nocturno cálido en vez de negro plano
  const sky = document.createElement('a-sky');
  sky.setAttribute('color', '#0B1929');
  sky.setAttribute('radius', '40');
  env.appendChild(sky);

  // Estrellas: puntos estáticos, sin parpadeo (el parpadeo rápido puede ser incómodo)
  const starsField = document.createElement('a-entity');
  starsField.setAttribute('id', 'stars');
  for (let i = 0; i < 80; i++) {
    const star = document.createElement('a-sphere');
    const angle = Math.random() * Math.PI * 2;
    const elevation = 0.3 + Math.random() * 0.6; // mantener en la mitad superior del cielo
    const radius = 35;
    const x = Math.cos(angle) * radius * Math.cos(elevation);
    const y = 4 + Math.sin(elevation) * radius * 0.6;
    const z = Math.sin(angle) * radius * Math.cos(elevation);
    star.setAttribute('position', `${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`);
    star.setAttribute('radius', (0.04 + Math.random() * 0.05).toFixed(2));
    star.setAttribute('color', '#F5F0E8');
    star.setAttribute('material', 'shader: flat; opacity: ' + (0.4 + Math.random() * 0.4).toFixed(2));
    starsField.appendChild(star);
  }
  env.appendChild(starsField);

  // Árboles simplificados (formas geométricas estilizadas, no realistas) en un anillo amplio
  const treeCount = 16;
  const treeRadius = 6.5;
  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2 + (Math.random() * 0.3);
    const dist = treeRadius + Math.random() * 2.5;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    env.appendChild(createTree(x, z));
  }

  // Plantas bajas decorativas, más cerca, para profundidad sin obstruir el juego
  for (let i = 0; i < 10; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 3 + Math.random() * 2.5;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    env.appendChild(createBush(x, z));
  }
}

function createTree(x, z) {
  const tree = document.createElement('a-entity');
  tree.setAttribute('position', `${x.toFixed(2)} 0 ${z.toFixed(2)}`);

  const trunkHeight = 2.2 + Math.random() * 1.5;
  const trunk = document.createElement('a-cylinder');
  trunk.setAttribute('radius', '0.18');
  trunk.setAttribute('height', trunkHeight.toFixed(2));
  trunk.setAttribute('position', `0 ${(trunkHeight / 2).toFixed(2)} 0`);
  trunk.setAttribute('color', '#1F2E28');
  trunk.setAttribute('material', 'shader: standard; roughness: 1');
  tree.appendChild(trunk);

  const foliageColor = ['#2D4A3E', '#26433A', '#345647'][Math.floor(Math.random() * 3)];
  const foliage = document.createElement('a-cone');
  foliage.setAttribute('radius-bottom', (1.1 + Math.random() * 0.6).toFixed(2));
  foliage.setAttribute('radius-top', '0.05');
  foliage.setAttribute('height', (2.5 + Math.random() * 1.2).toFixed(2));
  foliage.setAttribute('position', `0 ${(trunkHeight + 1.2).toFixed(2)} 0`);
  foliage.setAttribute('color', foliageColor);
  foliage.setAttribute('material', 'shader: standard; roughness: 1');
  tree.appendChild(foliage);

  return tree;
}

function createBush(x, z) {
  const bush = document.createElement('a-sphere');
  bush.setAttribute('position', `${x.toFixed(2)} 0.25 ${z.toFixed(2)}`);
  bush.setAttribute('radius', (0.3 + Math.random() * 0.25).toFixed(2));
  bush.setAttribute('color', '#2D4A3E');
  bush.setAttribute('material', 'shader: standard; roughness: 1');
  bush.setAttribute('scale', '1 0.6 1');
  return bush;
}

window.buildForestEnvironment = buildForestEnvironment;
