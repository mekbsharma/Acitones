// Global State
let state = {
  studentName: '',
  activeTab: 'concepts',
  activeGame: 1,
  quizStarted: false,
  quizCurrentQuestion: 0,
  quizScore: 0,
  quizSelectedOption: null,
  quizAnswered: false,
  quizStartTime: null,
  quizTimerInterval: null,
  game1Matched: 0,
  synthesisLevel: 0,
  synthesisReagentSelected: null,
  synthesisState: {
    0: { reagent1: null, reagent2: null, completed: false }, // Ethanol -> Acetaldehyde -> Acetic Acid
    1: { reagent1: null, completed: false },                 // Propan-2-ol -> Acetone
    2: { reagent1: null, completed: false }                  // Benzaldehyde -> Benzoic Acid
  }
};

// Chemical Constants for Games
const Game1Molecules = [
  { id: 'm1', formula: 'HCHO', name: 'Formaldehyde (Methanal)', category: 'aldehyde' },
  { id: 'm2', formula: 'CH₃COCH₃', name: 'Acetone (Propanone)', category: 'ketone' },
  { id: 'm3', formula: 'CH₃COOH', name: 'Acetic Acid (Ethanoic Acid)', category: 'acid' },
  { id: 'm4', formula: 'CH₃CHO', name: 'Acetaldehyde (Ethanal)', category: 'aldehyde' },
  { id: 'm5', formula: 'C₆H₅COOH', name: 'Benzoic Acid', category: 'acid' },
  { id: 'm6', formula: 'CH₃COCH₂CH₃', name: 'Butanone', category: 'ketone' }
];

// Reagent configurations for Game 2
const ReagentsList = [
  { id: 'pcc', name: 'PCC (Pyridinium Chlorochromate)', description: 'Mild oxidizer; converts primary alcohols to aldehydes, secondary alcohols to ketones.' },
  { id: 'k2cr2o7', name: 'Acidified K₂Cr₂O₇', description: 'Strong oxidizer; converts primary alcohols/aldehydes to carboxylic acids, secondary alcohols to ketones.' },
  { id: 'lialh4', name: 'LiAlH₄', description: 'Strong reducing agent; converts carbonyls and acids to alcohols.' },
  { id: 'tollen', name: "Tollens' Reagent [Ag(NH₃)₂]⁺", description: 'Selective mild oxidizer; oxidizes aldehydes to acids, forms silver mirror.' },
  { id: 'nahco3', name: 'NaHCO₃ (Sodium Bicarbonate)', description: 'Weak base; reacts with carboxylic acids to release CO₂ gas.' },
  { id: 'i2_naoh', name: 'I₂ / NaOH', description: 'Reagent for Iodoform test; oxidizes methyl ketones to yield yellow CHI₃ precipitate.' }
];

const SynthesisLevels = [
  {
    pathName: 'Path A: Ethanol to Vinegar',
    steps: [
      { id: 'start', formula: 'CH₃CH₂OH', name: 'Ethanol (1° Alcohol)' },
      { id: 'reagent1', slotId: 'reagent1', validReagents: ['pcc', 'k2cr2o7'] }, // PCC is preferred, strong oxidizer also works but typically goes all the way. We will accept PCC or K2Cr2O7 since technically both oxidize, but PCC is the clean way to stop at aldehyde. Actually, let's accept PCC.
      { id: 'mid', formula: 'CH₃CHO', name: 'Acetaldehyde (Aldehyde)' },
      { id: 'reagent2', slotId: 'reagent2', validReagents: ['k2cr2o7', 'tollen'] }, // K2Cr2O7 or Tollens
      { id: 'end', formula: 'CH₃COOH', name: 'Acetic Acid (Carboxylic Acid)' }
    ]
  },
  {
    pathName: 'Path B: Acetone Synthesis',
    steps: [
      { id: 'start', formula: 'CH₃-CH(OH)-CH₃', name: 'Propan-2-ol (2° Alcohol)' },
      { id: 'reagent1', slotId: 'reagent1', validReagents: ['pcc', 'k2cr2o7'] }, // Both PCC and K2Cr2O7 work for secondary alcohol -> ketone
      { id: 'end', formula: 'CH₃COCH₃', name: 'Acetone (Ketone)' }
    ]
  },
  {
    pathName: 'Path C: Benzoic Acid',
    steps: [
      { id: 'start', formula: 'C₆H₅CHO', name: 'Benzaldehyde' },
      { id: 'reagent1', slotId: 'reagent1', validReagents: ['k2cr2o7', 'tollen'] }, // Mild or strong oxidizer
      { id: 'end', formula: 'C₆H₅COOH', name: 'Benzoic Acid' }
    ]
  }
];

// Quiz Questions (10 total)
const QuizQuestions = [
  {
    q: "Which of the following compounds will NOT form a silver mirror when treated with Tollens' reagent?",
    options: [
      "Acetaldehyde (Ethanal)",
      "Formaldehyde (Methanal)",
      "Acetone (Propanone)",
      "Benzaldehyde"
    ],
    correct: 2,
    explanation: "Tollens' reagent is a mild oxidizing agent that reacts with aldehydes (oxidizing them to carboxylates while reducing silver ions to silver metal). Ketones like Acetone do not undergo oxidation under these mild conditions."
  },
  {
    q: "What is the correct IUPAC name of the compound CH₃-CH₂-CO-CH₃?",
    options: [
      "Butan-2-one",
      "Butanal",
      "Butanoic acid",
      "Propyl methyl ketone"
    ],
    correct: 0,
    explanation: "The molecule has 4 carbon atoms with a carbonyl double bond on carbon 2, which gives it the suffix '-one' for a ketone, hence Butan-2-one."
  },
  {
    q: "Oxidation of a secondary alcohol (like Propan-2-ol) yields which class of compounds?",
    options: [
      "Aldehyde",
      "Ketone",
      "Carboxylic Acid",
      "Ester"
    ],
    correct: 1,
    explanation: "Primary alcohols oxidize to aldehydes and then to carboxylic acids. Secondary alcohols oxidize to ketones because the carbonyl carbon has two carbon substituents bonded to it."
  },
  {
    q: "Which of the following acids has the highest acidity (lowest pKa value)?",
    options: [
      "CH₃COOH (Acetic Acid)",
      "HCOOH (Formic Acid)",
      "CF₃COOH (Trifluoroacetic Acid)",
      "CH₃CH₂COOH (Propionic Acid)"
    ],
    correct: 2,
    explanation: "Trifluoroacetic acid contains three highly electronegative fluorine atoms. They exert a strong electron-withdrawing inductive (-I) effect, stabilizing the negative charge on the carboxylate anion, which increases its acidity."
  },
  {
    q: "When a carboxylic acid is treated with aqueous Sodium Bicarbonate (NaHCO₃), effervescence is observed due to the release of:",
    options: [
      "Hydrogen gas (H₂)",
      "Oxygen gas (O₂)",
      "Carbon Dioxide gas (CO₂)",
      "Carbon Monoxide gas (CO)"
    ],
    correct: 2,
    explanation: "Carboxylic acids react with sodium bicarbonate in an acid-base neutralization reaction, forming sodium carboxylate, water, and carbonic acid, which decomposes to release Carbon Dioxide (CO₂) gas."
  },
  {
    q: "What product is obtained when Acetone is reduced using Lithium Aluminum Hydride (LiAlH₄) followed by acid workup?",
    options: [
      "Propan-1-ol",
      "Propan-2-ol",
      "Propane",
      "Propanal"
    ],
    correct: 1,
    explanation: "LiAlH₄ is a powerful nucleophilic reducing agent that donates hydride ions to carbonyl carbons. Reducing acetone (a ketone) yields Propan-2-ol (a secondary alcohol)."
  },
  {
    q: "Fehling's solution is reduced by aliphatic aldehydes to form a characteristic red precipitate of:",
    options: [
      "Copper(II) Oxide (CuO)",
      "Copper(I) Oxide (Cu₂O)",
      "Copper hydroxide (Cu(OH)₂)",
      "Copper metal (Cu)"
    ],
    correct: 1,
    explanation: "In Fehling's test, the aldehyde is oxidized to a carboxylate, and soluble blue Copper(II) complexes are reduced to insoluble red Copper(I) Oxide (Cu₂O) precipitate."
  },
  {
    q: "Which chemical reaction is used to convert methyl ketones into carboxylic acids containing one less carbon atom?",
    options: [
      "Aldol Condensation",
      "Cannizzaro Reaction",
      "Iodoform Reaction (Haloform)",
      "Clemmensen Reduction"
    ],
    correct: 2,
    explanation: "The haloform/iodoform reaction treats methyl ketones (R-CO-CH₃) with iodine and sodium hydroxide, cleaving the methyl group to form CHI₃ (iodoform) and a carboxylate salt with one fewer carbon atom."
  },
  {
    q: "What type of hybridization is exhibited by the carbonyl carbon in aldehydes and ketones?",
    options: [
      "sp³",
      "sp²",
      "sp",
      "dsp²"
    ],
    correct: 1,
    explanation: "The carbonyl carbon is bonded to three groups (one double-bonded oxygen and two other atoms) in a trigonal planar geometry, which is characteristic of sp² hybridization."
  },
  {
    q: "Why is formic acid (HCOOH) stronger than acetic acid (CH₃COOH)?",
    options: [
      "The methyl group is electron-withdrawing",
      "The methyl group is electron-donating (+I effect)",
      "Formic acid forms stronger hydrogen dimers",
      "Resonance is more pronounced in formic acid"
    ],
    correct: 1,
    explanation: "The methyl group (-CH₃) in acetic acid is electron-donating (+I effect). It increases electron density on the carboxyl group, destabilizing the negative charge on the carboxylate ion and making it less willing to donate protons."
  }
];

// Page Init & Onboarding
window.addEventListener('DOMContentLoaded', () => {
  // Navigation handling
  const navLinks = document.querySelectorAll('nav a');
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('href').substring(1);
      switchTab(targetId);
    });
  });

  // SVG Hover Visualizer Effects
  setupSVGInteractions('aldehyde');
  setupSVGInteractions('ketone');
  setupSVGInteractions('acid');

  // Handle Enter key in onboarding
  document.getElementById('student-name-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      registerStudent();
    }
  });
});

// Toast notification helper
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toast-text');
  const toastIcon = document.getElementById('toast-icon');
  
  toastText.innerText = message;
  toast.className = 'toast-msg show-toast';
  
  if (type === 'success') {
    toast.classList.add('toast-success');
    toastIcon.innerHTML = '✓';
  } else if (type === 'error') {
    toast.classList.add('toast-error');
    toastIcon.innerHTML = '✗';
  }
  
  setTimeout(() => {
    toast.classList.remove('show-toast', 'toast-success', 'toast-error');
  }, 3000);
}

// Register Student (Onboarding)
function registerStudent() {
  const nameInput = document.getElementById('student-name-input');
  const nameValue = nameInput.value.trim();
  
  if (nameValue === '') {
    showToast('Please enter a valid name', 'error');
    return;
  }
  
  state.studentName = nameValue;
  
  // Update UI with student name
  const nameHolders = document.querySelectorAll('.student-name-placeholder');
  nameHolders.forEach(el => el.innerText = nameValue);
  
  document.getElementById('nav-student-name').innerText = nameValue;
  document.getElementById('avatar-initial').innerText = nameValue.charAt(0).toUpperCase();
  document.getElementById('welcome-name').innerText = nameValue;
  
  // Smoothly reveal content
  document.getElementById('onboarding-container').style.display = 'none';
  document.getElementById('dashboard-welcome').style.display = 'block';
  document.getElementById('main-nav').style.display = 'block';
  document.getElementById('student-profile').style.display = 'flex';
  document.getElementById('portal-content').style.display = 'block';
  
  showToast(`Welcome to the portal, ${nameValue}!`);
  
  // Initialize games on load
  initGame1();
  loadSynthesisLevel(0);
}

// Switch Navigation Tabs
function switchTab(tabId) {
  if (!state.studentName) {
    showToast('Please enter your name to unlock the modules first!', 'error');
    return;
  }
  
  // Highlight navigation link
  const navLinks = document.querySelectorAll('nav a');
  navLinks.forEach(link => {
    if (link.getAttribute('href').substring(1) === tabId) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Smooth scroll to section
  const section = document.getElementById(tabId);
  if (section) {
    // Add active animation class
    const sections = document.querySelectorAll('section');
    sections.forEach(s => s.classList.remove('active-section'));
    section.classList.add('active-section');
    
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

// SVG Atom hover label setup
function setupSVGInteractions(panelPrefix) {
  const panel = document.getElementById(`${panelPrefix}-panel`);
  if (!panel) return;
  
  const labelText = document.getElementById(`${panelPrefix}-node-info`);
  const hoverGroups = panel.querySelectorAll('.highlight-group');
  
  hoverGroups.forEach(group => {
    group.addEventListener('mouseenter', () => {
      const infoText = group.getAttribute('data-lbl');
      labelText.innerText = infoText;
      labelText.style.color = 'var(--text-primary)';
      group.style.transform = 'scale(1.3)';
    });
    
    group.addEventListener('mouseleave', () => {
      labelText.innerText = 'Hover atoms to explore bonding';
      labelText.style.color = 'var(--text-muted)';
      group.style.transform = 'scale(1)';
    });
  });
}

// Show/Hide Concept Explorer detail panels
function showConcept(type) {
  const panels = ['aldehyde', 'ketone', 'acid'];
  panels.forEach(p => {
    const el = document.getElementById(`${p}-panel`);
    if (p === type) {
      el.style.display = 'block';
      setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 50);
    } else {
      el.style.display = 'none';
    }
  });
}

function closeConcept(type) {
  const el = document.getElementById(`${type}-panel`);
  if (el) {
    el.style.display = 'none';
  }
}

// ----------------------------------------------------
// GAME 1: FUNCTIONAL GROUP MATCHER LOGIC
// ----------------------------------------------------
let game1Pool = [...Game1Molecules];

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function initGame1() {
  state.game1Matched = 0;
  document.getElementById('game1-matched-count').innerText = '0';
  
  // Empty drops
  document.getElementById('drop-box-aldehyde').innerHTML = '';
  document.getElementById('drop-box-ketone').innerHTML = '';
  document.getElementById('drop-box-acid').innerHTML = '';
  
  // Shuffle & Render Draggables
  shuffleArray(game1Pool);
  const container = document.getElementById('draggable-molecules-pool');
  container.innerHTML = '';
  
  game1Pool.forEach(mol => {
    const div = document.createElement('div');
    div.className = 'drag-item';
    div.draggable = true;
    div.id = mol.id;
    div.innerHTML = `
      <span class="drag-formula">${mol.formula}</span>
      <span class="drag-name">${mol.name}</span>
    `;
    
    // Drag Events
    div.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', mol.id);
      div.classList.add('dragging');
    });
    
    div.addEventListener('dragend', () => {
      div.classList.remove('dragging');
    });
    
    container.appendChild(div);
  });
  
  // Setup Drop Targets
  const dropTargets = document.querySelectorAll('.drop-target');
  dropTargets.forEach(target => {
    // Prevent default to allow drop
    target.addEventListener('dragover', (e) => {
      e.preventDefault();
      target.classList.add('drag-over');
    });
    
    target.addEventListener('dragleave', () => {
      target.classList.remove('drag-over');
    });
    
    target.addEventListener('drop', (e) => {
      e.preventDefault();
      target.classList.remove('drag-over');
      
      const molId = e.dataTransfer.getData('text/plain');
      const molData = Game1Molecules.find(m => m.id === molId);
      const targetGroup = target.getAttribute('data-group');
      
      if (!molData) return;
      
      const draggedEl = document.getElementById(molId);
      if (!draggedEl) return; // Already dropped
      
      if (molData.category === targetGroup) {
        // Correct Match
        showToast(`Correct! ${molData.formula} is indeed an ${targetGroup}!`, 'success');
        
        // Remove from pool, render as small tag in the box
        draggedEl.remove();
        
        const dropBox = target.querySelector('.drop-items-box');
        const badge = document.createElement('div');
        badge.className = 'dropped-item';
        badge.innerHTML = `
          <span>${molData.formula}</span>
          <span style="font-size: 0.7rem; color: #22c55e;">✓</span>
        `;
        dropBox.appendChild(badge);
        
        state.game1Matched++;
        document.getElementById('game1-matched-count').innerText = state.game1Matched;
        
        if (state.game1Matched === Game1Molecules.length) {
          showToast("Excellent! All functional groups matched successfully! 🧪", "success");
        }
      } else {
        // Wrong Match
        showToast(`Try again! ${molData.formula} does not belong to the ${targetGroup} group.`, 'error');
        // Visual shake effect
        draggedEl.style.transform = 'translateX(-10px)';
        setTimeout(() => draggedEl.style.transform = 'translateX(10px)', 100);
        setTimeout(() => draggedEl.style.transform = 'translateX(-10px)', 200);
        setTimeout(() => draggedEl.style.transform = 'translateX(0)', 300);
      }
    });
  });
}

function resetGame1() {
  initGame1();
  showToast("Matcher board has been reset.");
}

function switchGame(gameNum) {
  state.activeGame = gameNum;
  document.getElementById('tab-game1').className = gameNum === 1 ? 'game-tab active-tab' : 'game-tab';
  document.getElementById('tab-game2').className = gameNum === 2 ? 'game-tab active-tab' : 'game-tab';
  
  document.getElementById('game1-container').className = gameNum === 1 ? 'game-container active-game' : 'game-container';
  document.getElementById('game2-container').className = gameNum === 2 ? 'game-container active-game' : 'game-container';
  
  if (gameNum === 2) {
    loadSynthesisLevel(state.synthesisLevel);
  }
}

// ----------------------------------------------------
// GAME 2: SYNTHESIS PATHWAY LOGIC
// ----------------------------------------------------
function loadSynthesisLevel(lvlIndex) {
  state.synthesisLevel = lvlIndex;
  
  // Highlight level tabs
  for (let i = 0; i < 3; i++) {
    const el = document.getElementById(`synthesis-level-${i}`);
    if (el) {
      el.className = i === lvlIndex ? 'game-tab active-tab' : 'game-tab';
    }
  }
  
  renderSynthesisBoard();
  renderReagentPalette();
  updateSynthesisFeedback("Select a reagent from the palette, then click a dotted connection slot.");
}

function renderSynthesisBoard() {
  const board = document.getElementById('synthesis-board-layout');
  board.innerHTML = '';
  
  const levelData = SynthesisLevels[state.synthesisLevel];
  const levelState = state.synthesisState[state.synthesisLevel];
  
  levelData.steps.forEach((step, idx) => {
    if (step.slotId) {
      // It is a Reagent Connection Arrow/Slot
      const appliedReagentId = levelState[step.slotId];
      const isCompleted = appliedReagentId !== null;
      
      const connectionDiv = document.createElement('div');
      connectionDiv.className = `reagent-connection ${isCompleted ? 'completed-arrow' : ''}`;
      
      // Determine slot styling
      let slotClass = 'reagent-slot';
      let slotText = 'Click to Add Reagent';
      if (isCompleted) {
        slotClass += ' filled-slot';
        const reagentObj = ReagentsList.find(r => r.id === appliedReagentId);
        slotText = reagentObj ? reagentObj.name.split(' (')[0] : appliedReagentId.toUpperCase();
      } else if (state.synthesisReagentSelected) {
        slotClass += ' active-slot';
      }
      
      connectionDiv.innerHTML = `
        <div class="connection-arrow"></div>
        <div class="${slotClass}" onclick="applyReagentToSlot('${step.slotId}')">${slotText}</div>
      `;
      board.appendChild(connectionDiv);
    } else {
      // It is a Molecule Node
      const nodeDiv = document.createElement('div');
      nodeDiv.className = 'molecule-node';
      
      // Node is active if it is reached or completed
      let isNodeCompleted = false;
      if (idx === 0) {
        isNodeCompleted = true; // Starter is always solved
      } else {
        // Node is completed if the preceding reagent slot is filled
        const prevStep = levelData.steps[idx - 1];
        if (prevStep.slotId && levelState[prevStep.slotId]) {
          isNodeCompleted = true;
        }
      }
      
      if (isNodeCompleted) {
        nodeDiv.classList.add('completed-node');
      }
      
      nodeDiv.innerHTML = `
        <span class="node-formula">${step.formula}</span>
        <span class="node-name">${step.name}</span>
      `;
      board.appendChild(nodeDiv);
    }
  });
}

function renderReagentPalette() {
  const palette = document.getElementById('reagent-palette-options');
  palette.innerHTML = '';
  
  ReagentsList.forEach(reagent => {
    const btn = document.createElement('button');
    btn.className = 'reagent-option';
    if (state.synthesisReagentSelected === reagent.id) {
      btn.style.borderColor = 'var(--color-accent)';
      btn.style.background = 'rgba(99, 102, 241, 0.15)';
    }
    
    btn.innerHTML = reagent.name;
    btn.title = reagent.description;
    btn.onclick = () => selectReagent(reagent.id);
    palette.appendChild(btn);
  });
}

function selectReagent(reagentId) {
  state.synthesisReagentSelected = reagentId;
  const reagentObj = ReagentsList.find(r => r.id === reagentId);
  updateSynthesisFeedback(`Selected: ${reagentObj.name}. Now click on a connection arrow slot.`);
  renderReagentPalette();
  renderSynthesisBoard();
}

function applyReagentToSlot(slotId) {
  if (!state.synthesisReagentSelected) {
    showToast("Please select a reagent from the palette first!", "error");
    return;
  }
  
  const levelData = SynthesisLevels[state.synthesisLevel];
  const levelState = state.synthesisState[state.synthesisLevel];
  const stepObj = levelData.steps.find(s => s.slotId === slotId);
  
  if (levelState[slotId] !== null) {
    showToast("This step is already solved!", "success");
    return;
  }
  
  // Verify order (if this is slot 2, slot 1 must be solved first)
  if (slotId === 'reagent2') {
    if (!levelState['reagent1']) {
      showToast("Please solve the first reaction step before proceeding!", "error");
      return;
    }
  }

  // Check if selected reagent matches the list of valid reagents for this transformation step
  if (stepObj.validReagents.includes(state.synthesisReagentSelected)) {
    // Correct application
    levelState[slotId] = state.synthesisReagentSelected;
    state.synthesisReagentSelected = null; // reset selection
    
    showToast("Reaction Successful! Step completed.", "success");
    
    // Check if level completed
    let isPathSolved = true;
    levelData.steps.forEach(s => {
      if (s.slotId && !levelState[s.slotId]) {
        isPathSolved = false;
      }
    });
    
    if (isPathSolved) {
      levelState.completed = true;
      showToast(`Congratulations! You have completed the synthesis for ${levelData.pathName}!`, "success");
      updateSynthesisFeedback(`Path Complete! Success.`);
    } else {
      updateSynthesisFeedback("Step complete. Choose the next reagent to complete the path.");
    }
    
    renderSynthesisBoard();
    renderReagentPalette();
  } else {
    // Incorrect application
    const selectedObj = ReagentsList.find(r => r.id === state.synthesisReagentSelected);
    showToast(`Reaction failed! ${selectedObj ? selectedObj.name.split(' (')[0] : 'Reagent'} will not yield the target molecule.`, "error");
  }
}

function updateSynthesisFeedback(msg) {
  document.getElementById('synthesis-feedback-msg').innerText = msg;
}

function resetSynthesisLevel() {
  state.synthesisState[state.synthesisLevel] = {
    reagent1: null,
    reagent2: state.synthesisLevel === 0 ? null : undefined,
    completed: false
  };
  state.synthesisReagentSelected = null;
  loadSynthesisLevel(state.synthesisLevel);
  showToast("Synthesis pathway has been reset.");
}


// ----------------------------------------------------
// QUIZ & CERTIFICATION SYSTEM
// ----------------------------------------------------
function startQuiz() {
  if (!state.studentName) {
    showToast("Please sign in with your name first!", "error");
    return;
  }
  state.quizStarted = true;
  state.quizCurrentQuestion = 0;
  state.quizScore = 0;
  state.quizAnswered = false;
  state.quizSelectedOption = null;
  state.quizStartTime = new Date();
  
  // Hide pre-start, show active quiz
  document.getElementById('quiz-prestart').style.display = 'none';
  document.getElementById('quiz-results').style.display = 'none';
  document.getElementById('cert-section').style.display = 'none';
  document.getElementById('quiz-active').style.display = 'block';
  
  // Start visual timer
  clearInterval(state.quizTimerInterval);
  state.quizTimerInterval = setInterval(updateQuizTimer, 1000);
  
  renderQuizQuestion();
}

function updateQuizTimer() {
  if (!state.quizStartTime) return;
  const elapsed = Math.floor((new Date() - state.quizStartTime) / 1000);
  const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const secs = String(elapsed % 60).padStart(2, '0');
  document.getElementById('quiz-timer-text').innerText = `Time: ${mins}:${secs}`;
}

function renderQuizQuestion() {
  const currentQ = QuizQuestions[state.quizCurrentQuestion];
  
  // Progress Bar
  const pct = ((state.quizCurrentQuestion) / QuizQuestions.length) * 100;
  document.getElementById('quiz-progress-fill').style.width = `${pct}%`;
  document.getElementById('current-q-index').innerText = state.quizCurrentQuestion + 1;
  
  // Question text
  document.getElementById('quiz-question-placeholder').innerText = currentQ.q;
  
  // Clear feedback box
  document.getElementById('quiz-feedback').style.display = 'none';
  
  // Question options
  const optionsContainer = document.getElementById('quiz-options-placeholder');
  optionsContainer.innerHTML = '';
  
  currentQ.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-option-btn';
    btn.innerHTML = `
      <div class="quiz-option-marker">${String.fromCharCode(65 + idx)}</div>
      <span>${opt}</span>
    `;
    btn.onclick = () => selectQuizOption(idx);
    optionsContainer.appendChild(btn);
  });
  
  // Adjust control button
  const nextBtn = document.getElementById('btn-quiz-next');
  nextBtn.innerText = "Submit Answer";
  nextBtn.className = "btn";
  nextBtn.style.opacity = "0.5";
  nextBtn.disabled = true;
  state.quizAnswered = false;
  state.quizSelectedOption = null;
}

function selectQuizOption(optIdx) {
  if (state.quizAnswered) return;
  
  state.quizSelectedOption = optIdx;
  
  // Render active border
  const options = document.querySelectorAll('.quiz-option-btn');
  options.forEach((opt, idx) => {
    if (idx === optIdx) {
      opt.classList.add('selected');
    } else {
      opt.classList.remove('selected');
    }
  });
  
  // Enable submit
  const nextBtn = document.getElementById('btn-quiz-next');
  nextBtn.style.opacity = "1";
  nextBtn.disabled = false;
}

function handleQuizNext() {
  const currentQ = QuizQuestions[state.quizCurrentQuestion];
  const nextBtn = document.getElementById('btn-quiz-next');
  
  if (!state.quizAnswered) {
    // Evaluate Answer
    state.quizAnswered = true;
    const isCorrect = state.quizSelectedOption === currentQ.correct;
    
    if (isCorrect) {
      state.quizScore++;
    }
    
    // Render feedbacks on options
    const options = document.querySelectorAll('.quiz-option-btn');
    options.forEach((opt, idx) => {
      opt.classList.remove('selected');
      if (idx === currentQ.correct) {
        opt.classList.add('correct-ans');
      } else if (idx === state.quizSelectedOption && !isCorrect) {
        opt.classList.add('incorrect-ans');
      }
    });
    
    // Fill explanation box
    const feedbackBox = document.getElementById('quiz-feedback');
    const feedbackTitle = document.getElementById('quiz-feedback-title-text');
    const feedbackDesc = document.getElementById('quiz-feedback-desc-text');
    
    feedbackTitle.innerText = isCorrect ? "✓ Correct!" : "✗ Incorrect";
    feedbackTitle.style.color = isCorrect ? "var(--color-success)" : "var(--color-danger)";
    feedbackDesc.innerText = currentQ.explanation;
    feedbackBox.style.display = 'block';
    
    // Update control button text
    if (state.quizCurrentQuestion === QuizQuestions.length - 1) {
      nextBtn.innerText = "Finish Quiz";
    } else {
      nextBtn.innerText = "Next Question";
    }
  } else {
    // Proceed to next question or end
    if (state.quizCurrentQuestion < QuizQuestions.length - 1) {
      state.quizCurrentQuestion++;
      renderQuizQuestion();
    } else {
      finishQuiz();
    }
  }
}

function finishQuiz() {
  clearInterval(state.quizTimerInterval);
  state.quizStarted = false;
  
  const scorePct = Math.round((state.quizScore / QuizQuestions.length) * 100);
  
  document.getElementById('quiz-active').style.display = 'none';
  const resultsContainer = document.getElementById('quiz-results');
  resultsContainer.style.display = 'block';
  
  document.getElementById('results-score-pct').innerText = `${scorePct}%`;
  document.getElementById('results-correct-count').innerText = `${state.quizScore} / ${QuizQuestions.length}`;
  
  const passStatus = document.getElementById('results-pass-status');
  const successActions = document.getElementById('results-success-actions');
  const failActions = document.getElementById('results-fail-actions');
  
  if (scorePct >= 80) {
    // Passed
    passStatus.innerText = "PASSED";
    passStatus.style.color = "var(--color-success)";
    successActions.style.display = "block";
    failActions.style.display = "none";
    
    // Generate certificate
    generateCertificate(scorePct);
  } else {
    // Failed
    passStatus.innerText = "FAILED";
    passStatus.style.color = "var(--color-danger)";
    successActions.style.display = "none";
    failActions.style.display = "block";
  }
  
  resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function generateCertificate(scorePct) {
  // Populate Certificate fields
  document.getElementById('cert-recipient-name-placeholder').innerText = state.studentName;
  document.getElementById('cert-score-placeholder').innerText = `${scorePct}%`;
  
  // Set current date
  const now = new Date();
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  const dateStr = now.toLocaleDateString('en-US', options);
  
  document.getElementById('cert-date-placeholder').innerText = dateStr;
  document.getElementById('cert-date-sign').innerText = now.toISOString().split('T')[0];
  
  // Show certificate section
  document.getElementById('cert-section').style.display = 'block';
}

function restartQuiz() {
  startQuiz();
}
