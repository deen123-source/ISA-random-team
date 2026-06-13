// eSports Matchmaker Application Logic

// State management
let teams = [];
let matchedPairs = [];
let remainingTeams = [];
let logoDataUrl = null;
let isSpinning = false;
let soundEnabled = true;

// Web Audio API Context
let audioCtx = null;

// Initialize Audio Context on user interaction
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

// Sound Effects Synthesizer using Web Audio API
const sfx = {
  // Tick sound for UI interactions
  playTick(pitch = 600, duration = 0.05) {
    if (!soundEnabled) return;
    initAudio();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + duration);
    
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  },

  // Gacha Energy Charging Sound Effect (frequency sweep)
  playCharge(duration = 2.5) {
    if (!soundEnabled) return;
    initAudio();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1400, audioCtx.currentTime + duration);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(120, audioCtx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(700, audioCtx.currentTime + duration);

    gain.gain.setValueAtTime(0.01, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.08, audioCtx.currentTime + duration * 0.8);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc2.start();
    osc.stop(audioCtx.currentTime + duration);
    osc2.stop(audioCtx.currentTime + duration);
  },

  // Card Flip Sound Effect
  playFlip() {
    if (!soundEnabled) return;
    initAudio();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 0.25);

    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.25);
  },

  // Gacha Portal Reveal / Flash sound
  playReveal() {
    if (!soundEnabled) return;
    initAudio();
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.35);
    
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.35);
  },

  // Heavy clash sound (VS)
  playClash() {
    if (!soundEnabled) return;
    initAudio();
    
    const duration = 0.6;
    
    // Sub bass
    const subOsc = audioCtx.createOscillator();
    const subGain = audioCtx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(80, audioCtx.currentTime);
    subOsc.frequency.linearRampToValueAtTime(30, audioCtx.currentTime + duration);
    
    subGain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    subGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    
    subOsc.connect(subGain);
    subGain.connect(audioCtx.destination);
    
    subOsc.start();
    subOsc.stop(audioCtx.currentTime + duration);

    // Noise buffer for impact
    const bufferSize = audioCtx.sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    
    const noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 1000;
    
    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);
    
    noise.start();
    noise.stop(audioCtx.currentTime + duration);
  }
};

// Generate an eSports gaming logo dynamically using HTML5 Canvas
function generateDefaultLogo(teamName) {
  const canvas = document.createElement('canvas');
  canvas.width = 150;
  canvas.height = 150;
  const ctx = canvas.getContext('2d');
  
  // High quality rendering
  ctx.imageSmoothingEnabled = true;

  // Modern gaming gradients (red/crimson gaming theme)
  const gradients = [
    ['#ff1a1a', '#8b0000'], // Intense Crimson
    ['#9b0000', '#2b0000'], // Deep Blood Red
    ['#ff5555', '#7a001a'], // Electric Red
    ['#ffffff', '#8b0000'], // Silver & Crimson
    ['#161616', '#7a0000']  // Obsidian & Dark Red
  ];
  const chosenGrad = gradients[Math.floor(Math.random() * gradients.length)];
  
  // Background Shield / Crest Shape
  ctx.beginPath();
  ctx.moveTo(75, 10);   // Top middle
  ctx.lineTo(135, 30);  // Top right
  ctx.lineTo(125, 110); // Bottom right bend
  ctx.lineTo(75, 140);  // Bottom point
  ctx.lineTo(25, 110);  // Bottom left bend
  ctx.lineTo(15, 30);   // Top left
  ctx.closePath();
  
  // Fill gradient
  const grad = ctx.createLinearGradient(0, 0, 150, 150);
  grad.addColorStop(0, chosenGrad[0]);
  grad.addColorStop(1, chosenGrad[1]);
  ctx.fillStyle = grad;
  ctx.fill();
  
  // Cyberpunk Grid Lines pattern overlay inside shield
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 150; i += 15) {
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i, 150);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i); ctx.lineTo(150, i);
    ctx.stroke();
  }
  ctx.restore();

  // Shield border glow
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Draw team initials
  const initials = teamName
    .split(' ')
    .map(word => word.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'ES';
    
  ctx.font = 'bold 50px "Orbitron", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 3;
  
  ctx.fillText(initials, 75, 75);
  
  return canvas.toDataURL('image/png');
}

// Load data from Local Storage
function loadData() {
  try {
    const storedTeams = localStorage.getItem('es_teams');
    const storedMatches = localStorage.getItem('es_matches');
    const storedRemaining = localStorage.getItem('es_remaining');
    
    if (storedTeams) {
      teams = JSON.parse(storedTeams);
    }
    if (storedMatches) {
      matchedPairs = JSON.parse(storedMatches);
    }
    if (storedRemaining) {
      remainingTeams = JSON.parse(storedRemaining);
    } else {
      remainingTeams = [...teams];
    }
  } catch (err) {
    console.error("Error loading data:", err);
    teams = [];
    matchedPairs = [];
    remainingTeams = [];
  }
  
  renderTeamsList();
  renderHistory();
  updateButtonsState();
}

// Save data to Local Storage
function saveData() {
  try {
    localStorage.setItem('es_teams', JSON.stringify(teams));
    localStorage.setItem('es_matches', JSON.stringify(matchedPairs));
    localStorage.setItem('es_remaining', JSON.stringify(remainingTeams));
  } catch (err) {
    console.error("Error saving data:", err);
  }
}

// Render Team Lists
function renderTeamsList() {
  const container = document.getElementById('team-list-container');
  const countBadge = document.getElementById('team-count');
  
  if (!container || !countBadge) return;
  
  container.innerHTML = '';
  countBadge.textContent = `${teams.length} ทีม`;
  
  if (teams.length === 0) {
    container.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 1.5rem 0;">ไม่มีทีมแข่งในระบบ</div>`;
    return;
  }
  
  teams.forEach((team) => {
    const isMatched = !remainingTeams.some(t => t.id === team.id);
    const item = document.createElement('div');
    item.className = 'team-item';
    if (isMatched) item.style.opacity = '0.5';
    
    item.innerHTML = `
      <div class="team-info">
        <img src="${team.logo}" class="team-logo-small" alt="${team.name}">
        <span class="team-name" style="${isMatched ? 'text-decoration: line-through;' : ''}">${team.name}</span>
        ${isMatched ? '<span style="font-size: 0.75rem; color: var(--accent-neon); background: rgba(255, 170, 0, 0.1); padding: 2px 6px; border-radius: 4px;">จับคู่แล้ว</span>' : ''}
      </div>
      <button class="delete-team-btn" onclick="deleteTeam('${team.id}')" title="ลบทีมนี้">
        <i class="fa-solid fa-trash-can"></i>
      </button>
    `;
    container.appendChild(item);
  });
}

// Render Match History List
function renderHistory() {
  const container = document.getElementById('history-list-container');
  const emptyPlaceholder = document.getElementById('empty-history');
  
  if (!container || !emptyPlaceholder) return;
  
  // Remove existing matches
  const matchCards = container.querySelectorAll('.match-card');
  matchCards.forEach(c => c.remove());
  
  if (matchedPairs.length === 0) {
    emptyPlaceholder.style.display = 'block';
    return;
  }
  
  emptyPlaceholder.style.display = 'none';
  
  matchedPairs.forEach((pair, index) => {
    const card = document.createElement('div');
    card.className = 'match-card';
    card.innerHTML = `
      <div class="match-card-number">MATCH #${index + 1}</div>
      <div class="match-card-team team-1">
        <img src="${pair.t1.logo}" alt="${pair.t1.name}">
        <span class="match-card-name">${pair.t1.name}</span>
      </div>
      <div class="match-card-vs">VS</div>
      <div class="match-card-team team-2">
        <img src="${pair.t2.logo}" alt="${pair.t2.name}">
        <span class="match-card-name">${pair.t2.name}</span>
      </div>
    `;
    container.appendChild(card);
  });
}

// Add New Team
function addTeam(name) {
  const logo = logoDataUrl || generateDefaultLogo(name);
  const newTeam = {
    id: 'team_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    name: name,
    logo: logo
  };
  
  teams.push(newTeam);
  remainingTeams.push(newTeam);
  saveData();
  
  // Reset fields
  const nameInput = document.getElementById('team-name-input');
  if (nameInput) nameInput.value = '';
  clearLogoPreview();
  
  renderTeamsList();
  updateButtonsState();
  sfx.playTick(800, 0.08); // High chime
}

// Delete Team
window.deleteTeam = function(id) {
  if (isSpinning) return;
  teams = teams.filter(t => t.id !== id);
  remainingTeams = remainingTeams.filter(t => t.id !== id);
  // Also filter matched pairs containing this team
  matchedPairs = matchedPairs.filter(pair => pair.t1.id !== id && pair.t2.id !== id);
  
  saveData();
  renderTeamsList();
  renderHistory();
  updateButtonsState();
  sfx.playTick(400, 0.1);
};

function clearLogoPreview() {
  logoDataUrl = null;
  const logoInput = document.getElementById('team-logo-input');
  const previewBox = document.getElementById('logo-preview-box');
  const uploadBtnContainer = document.getElementById('upload-btn-container');
  
  if (logoInput) logoInput.value = '';
  if (previewBox) previewBox.style.display = 'none';
  if (uploadBtnContainer) uploadBtnContainer.style.display = 'flex';
}

// Control State Management
function updateButtonsState() {
  const spinBtn = document.getElementById('spin-btn');
  if (!spinBtn) return;
  
  if (isSpinning) {
    spinBtn.disabled = true;
    return;
  }
  
  // Needs at least 2 remaining teams to spin
  if (remainingTeams.length >= 2) {
    spinBtn.disabled = false;
    spinBtn.innerHTML = `<i class="fa-solid fa-bolt"></i> เริ่มสุ่มจับคู่ถัดไป! (${Math.floor(remainingTeams.length / 2)} คู่เหลือ)`;
  } else if (remainingTeams.length === 1) {
    // 1 odd team left
    spinBtn.disabled = false;
    spinBtn.innerHTML = `<i class="fa-solid fa-award"></i> สุ่มรับทีมผ่านเข้ารอบบาย (BYE)`;
  } else {
    spinBtn.disabled = true;
    spinBtn.innerHTML = `<i class="fa-solid fa-bolt"></i> เริ่มการสุ่มจับคู่!`;
  }
}

let currentPendingPair = null;

// Spawn a single logo particle at a random edge position flying toward center
function spawnLogoParticle(container, logoSrc, index, totalCount) {
  const particle = document.createElement('div');
  particle.className = 'logo-particle';

  const img = document.createElement('img');
  img.src = logoSrc;
  img.alt = '';
  particle.appendChild(img);

  // Random spawn position around the edges
  const angle = (Math.PI * 2 * index) / totalCount + (Math.random() * 0.5 - 0.25);
  const radius = 400 + Math.random() * 150; 
  
  const startX = 50 + Math.cos(angle) * (radius / 5); 
  const startY = 50 + Math.sin(angle) * (radius / 5);

  particle.style.setProperty('--start-x', `calc(${startX}% - 27px)`);
  particle.style.setProperty('--start-y', `calc(${startY}% - 27px)`);
  
  // FASTER: Stagger fly delays (reduced from 0.35 to 0.15)
  const flyDelay = 0.2 + index * 0.12 + Math.random() * 0.05;
  const flyDuration = 0.5 + Math.random() * 0.3; // Much faster duration
  
  particle.style.setProperty('--fly-delay', `${flyDelay}s`);
  particle.style.setProperty('--fly-duration', `${flyDuration}s`);

  if (Math.random() > 0.5) {
    particle.style.borderColor = 'var(--secondary-neon)';
    particle.style.boxShadow = '0 0 15px var(--secondary-neon)';
  }

  container.appendChild(particle);
  return (flyDelay + flyDuration) * 1000;
}

// New: Spawn energy streaks for extra "cool" speed effect
function spawnEnergyStreak(container) {
  const streak = document.createElement('div');
  streak.className = 'energy-streak';
  
  const side = Math.floor(Math.random() * 4);
  let x, y, rot;
  
  if (side === 0) { x = Math.random() * 100; y = -10; rot = 0; } // Top
  else if (side === 1) { x = 110; y = Math.random() * 100; rot = 90; } // Right
  else if (side === 2) { x = Math.random() * 100; y = 110; rot = 180; } // Bottom
  else { x = -10; y = Math.random() * 100; rot = 270; } // Left

  streak.style.left = x + '%';
  streak.style.top = y + '%';
  streak.style.transform = `rotate(${rot}deg)`;
  
  container.appendChild(streak);
  
  const anime = streak.animate([
    { transform: `rotate(${rot}deg) translateY(0px)`, opacity: 0 },
    { transform: `rotate(${rot}deg) translateY(500px)`, opacity: 1, offset: 0.2 },
    { transform: `rotate(${rot}deg) translateY(1500px)`, opacity: 0 }
  ], {
    duration: 400 + Math.random() * 400,
    easing: 'cubic-bezier(0.4, 0, 0.2, 1)'
  });

  anime.onfinish = () => streak.remove();
}

// Start Random Gacha Matchup Draw with Gravitational Logo Merge
// Spawn a fast logo particle flying to the center with ease-in acceleration
function spawnLogoParticleFast(container, logoSrc) {
  const particle = document.createElement('div');
  particle.className = 'logo-particle-fast';

  const img = document.createElement('img');
  img.src = logoSrc;
  img.alt = '';
  particle.appendChild(img);

  // Random angle around the center
  const angle = Math.random() * Math.PI * 2;
  // Start far away (outside the screen / container boundary)
  const radius = 500 + Math.random() * 200; 
  
  const startX = 50 + Math.cos(angle) * (radius / 10); 
  const startY = 50 + Math.sin(angle) * (radius / 10);
  
  particle.style.left = `calc(${startX}% - 27.5px)`;
  particle.style.top = `calc(${startY}% - 27.5px)`;

  if (Math.random() > 0.5) {
    particle.style.borderColor = 'var(--primary-neon)';
    particle.style.boxShadow = '0 0 20px var(--primary-neon)';
  } else {
    particle.style.borderColor = 'var(--secondary-neon)';
    particle.style.boxShadow = '0 0 20px var(--secondary-neon)';
  }

  container.appendChild(particle);

  const flyDuration = 180 + Math.random() * 120; // 0.18s to 0.3s
  
  const animation = particle.animate([
    {
      opacity: 0,
      transform: 'scale(0.3) rotate(0deg)',
      left: `calc(${startX}% - 27.5px)`,
      top: `calc(${startY}% - 27.5px)`
    },
    {
      opacity: 1,
      transform: 'scale(1.2) rotate(180deg)',
      offset: 0.15
    },
    {
      opacity: 1,
      transform: 'scale(0.5) rotate(360deg)',
      left: 'calc(50% - 27.5px)',
      top: 'calc(50% - 27.5px)',
      offset: 0.95
    },
    {
      opacity: 0,
      transform: 'scale(0) rotate(360deg)',
      left: 'calc(50% - 27.5px)',
      top: 'calc(50% - 27.5px)'
    }
  ], {
    duration: flyDuration,
    easing: 'ease-in'
  });

  animation.onfinish = () => {
    spawnImpactSparks(container);
    sfx.playTick(600 + Math.random() * 600, 0.03);
    particle.remove();
  };
}

// Spawn visual spark particles when logo collides in the center
function spawnImpactSparks(container) {
  const sparkCount = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < sparkCount; i++) {
    const spark = document.createElement('div');
    spark.className = 'impact-spark';
    spark.style.left = 'calc(50% - 3px)';
    spark.style.top = 'calc(50% - 3px)';
    
    const angle = Math.random() * Math.PI * 2;
    const distance = 30 + Math.random() * 80;
    const destX = 50 + Math.cos(angle) * (distance / 5);
    const destY = 50 + Math.sin(angle) * (distance / 5);
    
    spark.style.backgroundColor = Math.random() > 0.5 ? 'var(--primary-neon)' : 'var(--secondary-neon)';
    spark.style.boxShadow = `0 0 10px ${spark.style.backgroundColor}`;
    
    container.appendChild(spark);
    
    const sparkAnimation = spark.animate([
      { transform: 'scale(1)', opacity: 1, left: 'calc(50% - 3px)', top: 'calc(50% - 3px)' },
      { transform: 'scale(0.1)', opacity: 0, left: `calc(${destX}% - 3px)`, top: `calc(${destY}% - 3px)` }
    ], {
      duration: 150 + Math.random() * 150,
      easing: 'ease-out'
    });
    
    sparkAnimation.onfinish = () => spark.remove();
  }
}

// Start Random Gacha Matchup Draw with continuous storm of logos flying in
function runMatchupDraw() {
  if (isSpinning || remainingTeams.length === 0) return;
  initAudio();
  
  isSpinning = true;
  updateButtonsState();
  
  // Select matching teams
  let team1, team2;

  if (remainingTeams.length === 1) {
    team1 = remainingTeams.splice(0, 1)[0];
    team2 = {
      id: 'wildcard_bye',
      name: 'ผ่านเข้ารอบ (BYE)',
      logo: generateDefaultLogo('BYE')
    };
  } else {
    const idx1 = Math.floor(Math.random() * remainingTeams.length);
    team1 = remainingTeams.splice(idx1, 1)[0];
    
    const idx2 = Math.floor(Math.random() * remainingTeams.length);
    team2 = remainingTeams.splice(idx2, 1)[0];
  }

  currentPendingPair = { t1: team1, t2: team2 };

  // DOM references
  const overlay = document.getElementById('gacha-overlay');
  const coreWrapper = document.getElementById('gacha-core-wrapper');
  const core = document.getElementById('gacha-core');
  const statusText = document.getElementById('gacha-status-text');
  const particleContainer = document.getElementById('gacha-particle-container');
  const cardsContainer = document.getElementById('gacha-cards-container');
  const blueCard = document.getElementById('blue-card');
  const redCard = document.getElementById('red-card');
  const vsBadge = document.getElementById('gacha-vs-badge');
  const confirmBtn = document.getElementById('confirm-gacha-btn');
  const spinNextBtn = document.getElementById('confirm-spin-next-btn');

  // Load team details on card fronts
  document.getElementById('blue-reveal-logo').src = team1.logo;
  document.getElementById('blue-reveal-name').textContent = team1.name;
  document.getElementById('red-reveal-logo').src = team2.logo;
  document.getElementById('red-reveal-name').textContent = team2.name;

  // Reset UI states
  overlay.style.display = 'flex';
  coreWrapper.style.display = 'flex';
  coreWrapper.style.opacity = '1';
  coreWrapper.style.transform = 'scale(1)';
  cardsContainer.style.display = 'none';
  particleContainer.innerHTML = '';
  
  blueCard.classList.remove('flipped');
  redCard.classList.remove('flipped');
  vsBadge.classList.remove('reveal');
  confirmBtn.classList.remove('reveal');
  if (spinNextBtn) {
    spinNextBtn.classList.remove('reveal');
    spinNextBtn.style.display = 'none';
  }
  overlay.classList.remove('flash-screen');
  core.classList.remove('absorbing');
  core.classList.remove('ultra-shake');
  core.classList.add('shake-element');
  statusText.textContent = 'INITIALIZING MATCHUP ENGINE...';

  // Build the pool of logos
  const allLogos = teams.map(t => t.logo);
  
  // Play charging sound for 5 seconds
  sfx.playCharge(5.0);

  const startTime = Date.now();
  const totalDuration = 5000;

  // Continuously spawn logo particles from all directions
  const spawnInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    if (elapsed >= totalDuration) {
      clearInterval(spawnInterval);
      return;
    }

    // Dynamic text status updates
    if (elapsed < 1500) {
      statusText.textContent = 'GATHERING TEAMS ENERGY...';
    } else if (elapsed < 3000) {
      statusText.textContent = 'COLLIDING FIELD VECTORS...';
      if (!core.classList.contains('ultra-shake')) {
        core.classList.remove('shake-element');
        core.classList.add('ultra-shake');
      }
    } else if (elapsed < 4200) {
      statusText.textContent = 'FUSING LOGO CORES...';
    } else {
      statusText.textContent = 'CORE OVERLOAD IMMINENT!!!';
    }

    // Denser spawns over time
    const logoCount = 2 + Math.floor(elapsed / 1500); 
    for (let c = 0; c < logoCount; c++) {
      const chosenLogo = allLogos[Math.floor(Math.random() * allLogos.length)] || team1.logo;
      spawnLogoParticleFast(particleContainer, chosenLogo);
    }
  }, 90);

  // Core visual scale animation showing tension buildup
  const scaleAnimation = coreWrapper.animate([
    { transform: 'scale(1)' },
    { transform: 'scale(1.3)', offset: 0.9 },
    { transform: 'scale(1.4)' }
  ], {
    duration: totalDuration,
    easing: 'ease-in-out'
  });

  // Streaks interval
  const streakInterval = setInterval(() => {
    if (isSpinning) spawnEnergyStreak(particleContainer);
    else clearInterval(streakInterval);
  }, 80);

  // EXPLOSION at exactly 5 seconds
  setTimeout(() => {
    clearInterval(streakInterval);
    clearInterval(spawnInterval);
    triggerExplosionAndReveal(core, coreWrapper, overlay, particleContainer, cardsContainer, blueCard, redCard, vsBadge, confirmBtn, spinNextBtn, statusText);
  }, totalDuration);
}

// Explosion -> Card Flip Reveal Sequence
function triggerExplosionAndReveal(core, coreWrapper, overlay, particleContainer, cardsContainer, blueCard, redCard, vsBadge, confirmBtn, spinNextBtn, statusText) {
  core.classList.remove('shake-element');
  core.classList.remove('ultra-shake');
  core.classList.remove('absorbing');

  // Create shockwave rings
  for (let i = 0; i < 6; i++) {
    const ring = document.createElement('div');
    ring.className = 'shockwave-ring';
    ring.style.animationDelay = `${i * 0.08}s`;
    ring.style.borderColor = i % 2 === 0 ? 'var(--primary-neon)' : 'var(--secondary-neon)';
    particleContainer.appendChild(ring);
  }
  
  sfx.playClash(); // Massive explosion sound
  overlay.classList.add('flash-screen');
  
  // Add heavy shake to the whole overlay for the explosion
  overlay.classList.add('ultra-shake');
  setTimeout(() => overlay.classList.remove('ultra-shake'), 400);

  // Fade out core
  coreWrapper.style.opacity = '0';
  coreWrapper.style.transform = 'scale(3)'; // Bigger expansion
  
  setTimeout(() => {
    coreWrapper.style.display = 'none';
    particleContainer.innerHTML = ''; 
    cardsContainer.style.display = 'flex';
    statusText.textContent = '';

    // Stage 1: Reveal Blue Card
    setTimeout(() => {
      sfx.playFlip();
      blueCard.classList.add('flipped');
      blueCard.style.transform = 'scale(1.1) rotateY(180deg)';
      setTimeout(() => blueCard.style.transform = 'rotateY(180deg)', 200);
    }, 400);

    // Stage 2: Reveal VS
    setTimeout(() => {
      sfx.playReveal();
      vsBadge.classList.add('reveal');
      overlay.classList.add('flash-screen');
      setTimeout(() => overlay.classList.remove('flash-screen'), 100);
    }, 1000);

    // Stage 3: Reveal Red Card
    setTimeout(() => {
      sfx.playFlip();
      redCard.classList.add('flipped');
      redCard.style.transform = 'scale(1.1) rotateY(180deg)';
      setTimeout(() => redCard.style.transform = 'rotateY(180deg)', 200);
    }, 1600);

    // Stage 4: Reveal Confirm Buttons
    setTimeout(() => {
      sfx.playTick(900, 0.15);
      confirmBtn.classList.add('reveal');
      
      if (spinNextBtn) {
        if (remainingTeams.length >= 2) {
          spinNextBtn.style.display = 'inline-flex';
          spinNextBtn.innerHTML = `<i class="fa-solid fa-bolt"></i> ยืนยันและสุ่มต่อ (${Math.floor(remainingTeams.length / 2)} คู่เหลือ)`;
          spinNextBtn.classList.add('reveal');
        } else if (remainingTeams.length === 1) {
          spinNextBtn.style.display = 'inline-flex';
          spinNextBtn.innerHTML = `<i class="fa-solid fa-award"></i> ยืนยันและจับคู่บาย`;
          spinNextBtn.classList.add('reveal');
        } else {
          spinNextBtn.style.display = 'none';
          spinNextBtn.classList.remove('reveal');
        }
      }
    }, 2200);

  }, 500);
}

// Confirm the drawn match and commit to brackets
function commitDrawnMatch() {
  if (!currentPendingPair) return;
  
  matchedPairs.push(currentPendingPair);
  saveData();
  
  // Close Gacha Overlay
  document.getElementById('gacha-overlay').style.display = 'none';
  
  currentPendingPair = null;
  isSpinning = false;

  renderTeamsList();
  renderHistory();
  updateButtonsState();

  // Highlight empty state off
  const placeholder = document.getElementById('screen-placeholder');
  placeholder.innerHTML = `
    <i class="fa-solid fa-trophy" style="color: var(--accent-neon); text-shadow: 0 0 15px var(--accent-neon);"></i>
    <p style="color: #fff;">จับคู่แมตช์สำเร็จแล้ว!</p>
    <span style="font-size: 0.95rem; color: var(--text-muted); display: block; margin-top: 5px;">ผลจับคู่ถูกส่งเข้าระบบด้านล่างเรียบร้อย</span>
  `;
}

// Confirm the drawn match and spin the next matchup immediately
function commitAndSpinNext() {
  if (!currentPendingPair) return;
  
  matchedPairs.push(currentPendingPair);
  saveData();
  
  currentPendingPair = null;
  isSpinning = false;

  renderTeamsList();
  renderHistory();
  updateButtonsState();

  const placeholder = document.getElementById('screen-placeholder');
  placeholder.innerHTML = `
    <i class="fa-solid fa-trophy" style="color: var(--accent-neon); text-shadow: 0 0 15px var(--accent-neon);"></i>
    <p style="color: #fff;">จับคู่แมตช์สำเร็จแล้ว!</p>
    <span style="font-size: 0.95rem; color: var(--text-muted); display: block; margin-top: 5px;">ผลจับคู่ถูกส่งเข้าระบบด้านล่างเรียบร้อย</span>
  `;

  // Start next round immediately
  if (remainingTeams.length >= 1) {
    runMatchupDraw();
  } else {
    document.getElementById('gacha-overlay').style.display = 'none';
  }
}

// Reset matches but keep teams list
function resetMatches() {
  if (isSpinning) return;
  matchedPairs = [];
  remainingTeams = [...teams];
  saveData();
  
  // Reset UI
  const placeholder = document.getElementById('screen-placeholder');
  placeholder.innerHTML = `
    <i class="fa-solid fa-radiation"></i>
    <p>พร้อมทำการสุ่มคู่แข่ง</p>
    <span style="font-size: 0.9rem; color: var(--text-muted); display: block; margin-top: 5px;">กรุณาใส่ทีมแข่งอย่างน้อย 2 ทีมเพื่อเริ่มการจับคู่</span>
  `;
  
  renderTeamsList();
  renderHistory();
  updateButtonsState();
  sfx.playTick(300, 0.15);
}

// Clear all data (reset everything)
function clearAll() {
  if (isSpinning) return;
  if (confirm('คุณต้องการลบข้อมูลทีมแข่งขันและประวัติสุ่มทั้งหมดใช่หรือไม่?')) {
    teams = [];
    matchedPairs = [];
    remainingTeams = [];
    saveData();
    
    // Reset UI
    const placeholder = document.getElementById('screen-placeholder');
    placeholder.innerHTML = `
      <i class="fa-solid fa-radiation"></i>
      <p>พร้อมทำการสุ่มคู่แข่ง</p>
      <span style="font-size: 0.9rem; color: var(--text-muted); display: block; margin-top: 5px;">กรุณาใส่ทีมแข่งอย่างน้อย 2 ทีมเพื่อเริ่มการจับคู่</span>
    `;
    
    renderTeamsList();
    renderHistory();
    updateButtonsState();
    sfx.playTick(200, 0.3);
  }
}

// Event Listeners Setup
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  
  // Logo Upload Processing
  const logoInput = document.getElementById('team-logo-input');
  const uploadBtnContainer = document.getElementById('upload-btn-container');
  const previewBox = document.getElementById('logo-preview-box');
  const previewImg = document.getElementById('logo-preview-img');
  const removeLogoBtn = document.getElementById('remove-logo-btn');

  if (logoInput && uploadBtnContainer && previewBox && previewImg && removeLogoBtn) {
    logoInput.addEventListener('change', function(e) {
      const file = e.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = function(event) {
        logoDataUrl = event.target.result;
        previewImg.src = logoDataUrl;
        uploadBtnContainer.style.display = 'none';
        previewBox.style.display = 'block';
        sfx.playTick(700, 0.05);
      };
      reader.readAsDataURL(file);
    });

    removeLogoBtn.addEventListener('click', function() {
      clearLogoPreview();
    });
  }
  
  // Form submission
  const teamForm = document.getElementById('team-form');
  if (teamForm) {
    teamForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('team-name-input');
      if (nameInput) {
        const name = nameInput.value.trim();
        if (name) {
          addTeam(name);
        }
      }
    });
  }
  
  // Spin button
  const spinBtn = document.getElementById('spin-btn');
  if (spinBtn) spinBtn.addEventListener('click', runMatchupDraw);

  // Confirm Gacha Match button
  const confirmBtn = document.getElementById('confirm-gacha-btn');
  if (confirmBtn) confirmBtn.addEventListener('click', commitDrawnMatch);

  // Confirm and spin next button
  const confirmSpinNextBtn = document.getElementById('confirm-spin-next-btn');
  if (confirmSpinNextBtn) confirmSpinNextBtn.addEventListener('click', commitAndSpinNext);
  
  // Reset matches button
  const resetBtn = document.getElementById('reset-matches-btn');
  if (resetBtn) resetBtn.addEventListener('click', resetMatches);
  
  // Clear all button
  const clearBtn = document.getElementById('clear-all-btn');
  if (clearBtn) clearBtn.addEventListener('click', clearAll);
  
  // Sound toggle
  const soundToggle = document.getElementById('sound-toggle');
  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      soundToggle.classList.toggle('active', soundEnabled);
      if (soundEnabled) {
        soundToggle.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
        sfx.playTick(600, 0.05);
      } else {
        soundToggle.innerHTML = '<i class="fa-solid fa-volume-xmark"></i>';
      }
    });
  }

  // Enable/Resume Web Audio Context on general body clicks
  document.body.addEventListener('click', () => {
    initAudio();
  }, { once: true });
});
