// ============================================================
// Rotina Priorizada — main app logic
// State, rendering, gamification, history, ICS calendar import, PWA
// Depends on frog-items.js (loaded first)
// ============================================================

const STORAGE_KEY = 'rotina_priorizada_state_v4';
const LEGACY_KEYS = ['rotina_priorizada_state_v3', 'rotina_priorizada_state_v2'];
const HELP_KEY = 'rotina_priorizada_help_seen';
const PRIORITY_ORDER = { 'A-1':0,'A-2':1,'A-3':2,'B':3,'C':4,'D':5 };
const SPIN_COST = 10;
const SPIN_COOLDOWN_MS = 24*60*60*1000;
const HISTORY_MAX_DAYS = 30;

const DEFAULTS = {
  sections: [
    { id:'trabalho', name:'Trabalho', subtitle:'carreira, projetos, dinheiro' },
    { id:'pessoal',  name:'Pessoal',  subtitle:'saúde, família, hábitos' }
  ],
  tasks: [
    { id:'t-1', sectionId:'trabalho', priority:'A-1', task:'Sua tarefa mais difícil de hoje', context:'🐸 O SAPO. Faça PRIMEIRO, antes de qualquer coisa fácil.', repeat:false },
    { id:'t-2', sectionId:'trabalho', priority:'A-2', task:'Reunião ou prazo crítico do dia', context:'Importante e com data marcada. Faça depois do sapo.', repeat:false },
    { id:'t-3', sectionId:'trabalho', priority:'B',   task:'E-mails e tarefas administrativas', context:'Bloqueia 30-60min em vez de deixar consumir o dia.', repeat:true },
    { id:'t-4', sectionId:'trabalho', priority:'D',   task:'Tarefas operacionais que dão pra delegar', context:'Você não precisa fazer pessoalmente.', repeat:false },
    { id:'p-1', sectionId:'pessoal',  priority:'A-3', task:'Exercício físico', context:'Hábito diário. Saúde é a base de tudo.', repeat:true },
    { id:'p-2', sectionId:'pessoal',  priority:'B',   task:'Tempo offline / família', context:'Desconectar é tão importante quanto produzir.', repeat:true },
    { id:'p-3', sectionId:'pessoal',  priority:'C',   task:'Algo que te dá curiosidade ou prazer', context:'Sem impacto real, mas alimenta a alma.', repeat:false }
  ]
};

function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function todayStr() { return new Date().toDateString(); }
function yesterdayStr() { const d = new Date(); d.setDate(d.getDate()-1); return d.toDateString(); }
function escapeHtml(s) { return (s ?? '').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function loadState() {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const k of LEGACY_KEYS) {
        const legacy = localStorage.getItem(k);
        if (legacy) { raw = legacy; try{localStorage.removeItem(k);}catch{} break; }
      }
    }
    if (!raw) return seedState();
    const s = JSON.parse(raw);
    s.tasks = (s.tasks || []).map(t => ({ ...t, repeat: !!t.repeat }));
    s.gems = s.gems ?? 0;
    s.streak = s.streak ?? 0;
    s.lastCompletionDate = s.lastCompletionDate || null;
    s.lastSpinAt = s.lastSpinAt || 0;
    s.owned = s.owned || {};
    s.equipped = s.equipped || {};
    s.history = s.history || [];
    s.lastClearedTasks = 0;
    Object.entries(ITEMS).forEach(([id, item]) => { if (item.isDefault) s.owned[id] = true; });
    ['cor','textura','chapeu','oculos','acessorio'].forEach(slot => {
      if (!s.equipped[slot]) {
        const def = Object.entries(ITEMS).find(([_, i]) => i.slot === slot && i.isDefault);
        if (def) s.equipped[slot] = def[0];
      }
    });
    const today = todayStr();
    if (s.date !== today) {
      // Save snapshot of yesterday before reset
      if (s.date && s.tasks.length > 0) {
        const total = s.tasks.length;
        const done = s.tasks.filter(t => s.checked && s.checked[t.id]).length;
        const snapshot = {
          date: s.date,
          total, done,
          pct: total > 0 ? Math.round(done/total*100) : 0,
          tasks: s.tasks.map(t => ({
            task: t.task, priority: t.priority, sectionId: t.sectionId, done: !!(s.checked && s.checked[t.id])
          }))
        };
        s.history.unshift(snapshot);
        if (s.history.length > HISTORY_MAX_DAYS) s.history = s.history.slice(0, HISTORY_MAX_DAYS);
      }
      // Streak: keep if last completion was yesterday, else reset
      if (s.lastCompletionDate && s.lastCompletionDate !== yesterdayStr() && s.lastCompletionDate !== today) {
        s.streak = 0;
      }
      const before = s.tasks.length;
      s.tasks = s.tasks.filter(t => t.repeat);
      s.lastClearedTasks = before - s.tasks.length;
      s.checked = {};
      s.date = today;
      saveState(s);
    }
    return s;
  } catch { return seedState(); }
}

function seedState() {
  const equipped = {}, owned = {};
  Object.entries(ITEMS).forEach(([id, item]) => { if (item.isDefault) { owned[id] = true; equipped[item.slot] = id; } });
  const s = {
    sections: JSON.parse(JSON.stringify(DEFAULTS.sections)),
    tasks: JSON.parse(JSON.stringify(DEFAULTS.tasks)),
    checked: {}, date: todayStr(), lastClearedTasks: 0,
    gems: 0, streak: 0, lastCompletionDate: null, lastSpinAt: 0,
    owned, equipped, history: []
  };
  saveState(s); return s;
}
function saveState(s) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {} }

let state = loadState();
let editingId = null;
let activeCollectionTab = 'cor';

function priorityClass(p) { return 'priority-' + ({'A-1':'A1','A-2':'A2','A-3':'A3','B':'B','C':'C','D':'D'}[p] || 'C'); }
function tasksForSection(sectionId) {
  return state.tasks.filter(t => t.sectionId === sectionId).sort((a,b) => {
    const pa = PRIORITY_ORDER[a.priority] ?? 99;
    const pb = PRIORITY_ORDER[b.priority] ?? 99;
    if (pa !== pb) return pa - pb;
    const ca = !!state.checked[a.id], cb = !!state.checked[b.id];
    if (ca !== cb) return ca - cb;
    return a.id.localeCompare(b.id);
  });
}
function toggleHelp() {
  const block = document.getElementById('helpBlock');
  block.classList.toggle('open');
  try { localStorage.setItem(HELP_KEY, block.classList.contains('open') ? 'open' : 'closed'); } catch {}
}
function initHelp() {
  try { const seen = localStorage.getItem(HELP_KEY); if (seen === null || seen === 'open') document.getElementById('helpBlock').classList.add('open'); } catch {}
}
function spawnFireflies() {
  const layer = document.getElementById('fireflies');
  for (let i = 0; i < 7; i++) {
    const f = document.createElement('div');
    f.className = 'firefly';
    f.style.left = Math.random()*100 + '%';
    f.style.top = (60 + Math.random()*40) + '%';
    f.style.animationDelay = (Math.random()*18) + 's,' + (Math.random()*3) + 's';
    f.style.animationDuration = (16 + Math.random()*8) + 's,' + (2 + Math.random()*2) + 's';
    layer.appendChild(f);
  }
}

function renderAvatar() { document.getElementById('avatarWrap').innerHTML = renderFrog(null, { background: true }); }
function renderHeaderStats() {
  document.getElementById('gemsCount').textContent = state.gems;
  document.getElementById('streakCount').textContent = state.streak;
  document.getElementById('streakPill').classList.toggle('active', state.streak >= 3);
}
function renderResetNotice() {
  const el = document.getElementById('resetNotice');
  if (state.lastClearedTasks > 0) {
    el.className = 'reset-notice';
    el.innerHTML = '☀️ <strong>Bom dia!</strong> Reset automático: ' + state.lastClearedTasks + ' tarefa(s) foram apagadas e o snapshot de ontem foi salvo no histórico. Adicione o que vai fazer hoje.';
  } else { el.className = ''; el.innerHTML = ''; }
}
function renderSapoBanner() {
  const banner = document.getElementById('sapoBanner');
  if (state.tasks.length === 0) {
    banner.className = 'sapo-banner done';
    banner.innerHTML = '<div class="sapo-emoji">☀️</div><div><div class="sapo-title">Dia novo, lista limpa</div><div class="sapo-text">O que vai fazer hoje?</div><div class="sapo-context">Clique em <strong>+ Tarefa</strong> ou em <strong>📥 Agenda</strong> pra importar do Google Calendar.</div></div>';
    return;
  }
  const order = ['A-1','A-2','A-3','B','C'];
  let target = null;
  for (const p of order) {
    target = state.tasks.filter(t => t.priority === p && !state.checked[t.id]).sort((a,b) => a.id.localeCompare(b.id))[0];
    if (target) break;
  }
  const a1 = state.tasks.filter(t => t.priority === 'A-1');
  const a1Done = a1.length > 0 && a1.every(t => state.checked[t.id]);
  if (!target) {
    banner.className = 'sapo-banner done';
    banner.innerHTML = '<div class="sapo-emoji">🎯</div><div><div class="sapo-title">Tudo limpo</div><div class="sapo-text">Sem tarefas pendentes</div><div class="sapo-context">Bom trabalho! Hora de descansar ou planejar amanhã.</div></div>';
    return;
  }
  const isSapo = target.priority === 'A-1';
  const eaten = !isSapo && a1Done;
  const sec = state.sections.find(s => s.id === target.sectionId);
  banner.className = 'sapo-banner' + (isSapo ? '' : (eaten ? ' done' : ' next'));
  const emoji = isSapo ? '🐸' : (eaten ? '🐸✅' : '👉');
  const title = isSapo ? 'Sapo do dia' : (eaten ? 'Sapo comido — próxima' : 'Próxima tarefa');
  banner.innerHTML = '<div class="sapo-emoji">'+emoji+'</div><div><div class="sapo-title">'+title+'</div><div class="sapo-text">'+escapeHtml(target.task)+' <span style="color:var(--text-muted);font-weight:400;font-size:14px">— '+escapeHtml(sec ? sec.name : '')+'</span></div><div class="sapo-context">'+escapeHtml(target.context || '')+'</div></div>';
}
function canSpinNow() { return (Date.now() - (state.lastSpinAt || 0)) >= SPIN_COOLDOWN_MS; }
function formatCooldown() {
  const remaining = SPIN_COOLDOWN_MS - (Date.now() - state.lastSpinAt);
  if (remaining <= 0) return 'agora';
  const h = Math.floor(remaining / 3600000);
  const m = Math.floor((remaining % 3600000) / 60000);
  return h > 0 ? h+'h'+m+'m' : m+'m';
}
function renderRewardsBar() {
  const el = document.getElementById('rewardsBar');
  const total = Object.keys(ITEMS).filter(id => !ITEMS[id].isDefault && !ITEMS[id].earned).length;
  const owned = Object.keys(state.owned).filter(id => state.owned[id] && !ITEMS[id]?.isDefault).length;
  const canSpin = canSpinNow();
  const gemMsg = state.gems >= SPIN_COST
    ? (canSpin ? `Você tem <strong>${state.gems} 💎</strong> e pode girar a roleta!` : `Você tem <strong>${state.gems} 💎</strong>. Próximo giro em ${formatCooldown()}.`)
    : `<strong>${state.gems}/${SPIN_COST} 💎</strong> pra próxima rodada. Continue marcando tarefas.`;
  el.innerHTML = `<div class="rewards-info"><div class="rewards-title">🎰 Recompensas</div><div class="rewards-text">${gemMsg}</div><div class="rewards-text" style="margin-top:6px;font-size:13px;color:var(--text-secondary)">Coleção: <strong style="color:var(--green-bright)">${owned}/${total}</strong> · Streak: <strong style="color:#fb923c">${state.streak} dias 🔥</strong></div></div><button class="btn-roulette" onclick="openRoulette()" ${(state.gems < SPIN_COST || !canSpin) ? 'disabled' : ''}>🎰 Girar (-10 💎)</button>`;
}
function renderSections() {
  document.getElementById('sectionsContainer').innerHTML = state.sections.map(sec => {
    const items = tasksForSection(sec.id);
    const subtitle = sec.subtitle ? '<span class="badge">'+escapeHtml(sec.subtitle)+'</span>' : '';
    const editBtn = '<button class="section-edit" onclick="editSection(\''+sec.id+'\')" title="Editar categoria">✎</button>';
    const body = items.length === 0
      ? '<div class="empty-section">Sem tarefas nesta categoria. Clique em <strong>+ Tarefa</strong>.</div>'
      : '<table>'+items.map(renderRow).join('')+'</table>';
    return '<div class="section"><div class="section-title"><strong>'+escapeHtml(sec.name)+'</strong> '+subtitle+editBtn+'</div>'+body+'</div>';
  }).join('');
}
function renderRow(item) {
  const c = !!state.checked[item.id], r = !!item.repeat;
  return '<tr class="task-row '+(c?'completed':'')+'" data-id="'+item.id+'"><td><span class="priority-badge '+priorityClass(item.priority)+'">'+item.priority+'</span></td><td><div class="task-name">'+escapeHtml(item.task)+(r?'<span class="repeat-badge">🔁 diária</span>':'')+'</div><div class="task-context">'+escapeHtml(item.context || '')+'</div></td><td><span class="checkbox '+(c?'checked':'')+'" onclick="toggleCheck(\''+item.id+'\',event)" role="checkbox"></span><button class="icon-btn '+(r?'repeat-on':'')+'" onclick="toggleRepeat(\''+item.id+'\')" title="'+(r?'Não repetir':'Repetir todos os dias')+'">🔁</button><button class="icon-btn" onclick="openEditTask(\''+item.id+'\')" title="Editar">✎</button></td></tr>';
}
function updateProgress() {
  const total = state.tasks.length;
  const done = state.tasks.filter(t => state.checked[t.id]).length;
  const pct = total > 0 ? (done/total*100) : 0;
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('progressText').textContent = done + '/' + total + ' concluídas';
}
function renderAll() { renderAvatar(); renderHeaderStats(); renderResetNotice(); renderSapoBanner(); renderRewardsBar(); renderSections(); updateProgress(); }

function toggleCheck(id, evt) {
  const was = !!state.checked[id];
  state.checked[id] = !was;
  saveState(state);
  if (!was) {
    state.gems += 1; saveState(state);
    if (evt && evt.target) showGemPop(evt.target);
    const frog = document.querySelector('.avatar-frog');
    if (frog) { frog.classList.add('frog-bounce'); setTimeout(() => frog.classList.remove('frog-bounce'), 600); }
    checkAllDoneCelebration();
  }
  renderAll();
}
function showGemPop(target) {
  const rect = target.getBoundingClientRect();
  const pop = document.createElement('div');
  pop.className = 'gem-pop'; pop.textContent = '+1 💎';
  pop.style.left = (rect.left + rect.width/2 - 20) + 'px';
  pop.style.top = (rect.top + window.scrollY - 8) + 'px';
  document.body.appendChild(pop);
  setTimeout(() => pop.remove(), 1200);
}
function checkAllDoneCelebration() {
  if (state.tasks.length === 0) return;
  if (!state.tasks.every(t => state.checked[t.id])) return;
  if (state.lastCompletionDate === todayStr()) return;
  const wasYesterday = state.lastCompletionDate === yesterdayStr();
  state.streak = wasYesterday ? state.streak + 1 : 1;
  state.lastCompletionDate = todayStr();
  let bonus = 0, msg = '';
  if (state.streak === 3)  { bonus = 1;  msg = ' Streak de 3 dias — +1 💎!'; }
  if (state.streak === 7)  { bonus = 5;  msg = ' Uma semana! +5 💎!'; }
  if (state.streak === 14) { bonus = 10; msg = ' 14 dias! +10 💎!'; }
  if (state.streak === 21) { bonus = 21; msg = ' 🏆 21 DIAS — Hábito formado! Faixa Habit Master desbloqueada!'; state.owned['ace-master'] = true; }
  state.gems += bonus; saveState(state);
  launchConfetti();
  setTimeout(() => alert('🎉 Dia completo!\n\n+'+(bonus > 0 ? bonus + ' gemas bônus' : 'streak mantido')+'\nStreak atual: '+state.streak+' 🔥'+msg), 600);
}
function launchConfetti() {
  const colors = ['#4ade80','#86efac','#fbbf24','#5eead4','#f472b6','#a78bfa'];
  const layer = document.createElement('div');
  layer.className = 'confetti';
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left = Math.random()*100 + '%';
    p.style.background = colors[Math.floor(Math.random()*colors.length)];
    p.style.animationDelay = (Math.random()*0.4) + 's';
    p.style.animationDuration = (1.6 + Math.random()*1.2) + 's';
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 3500);
}

function toggleRepeat(id) { const t = state.tasks.find(x=>x.id===id); if(!t) return; t.repeat = !t.repeat; saveState(state); renderAll(); }
function resetDay() { if (!confirm('Limpar todos os checks (tarefas voltam pra não-feitas)?')) return; state.checked = {}; state.date = todayStr(); saveState(state); renderAll(); }
function clearAllTasks() { if (!confirm('Apagar TODAS as tarefas? (As categorias serão mantidas.)')) return; state.tasks = []; state.checked = {}; saveState(state); renderAll(); }
function restoreDefaults() {
  if (!confirm('Restaurar exemplos? Suas tarefas/categorias customizadas serão apagadas.\n\nColeção, gemas, streak e histórico serão MANTIDOS.')) return;
  const preserved = { gems:state.gems, streak:state.streak, lastCompletionDate:state.lastCompletionDate, lastSpinAt:state.lastSpinAt, owned:state.owned, equipped:state.equipped, history:state.history };
  state = seedState(); Object.assign(state, preserved); saveState(state); renderAll();
}
function editSection(sectionId) {
  const sec = state.sections.find(s => s.id === sectionId); if (!sec) return;
  const newName = prompt('Nome da categoria:', sec.name); if (newName === null) return;
  if (!newName.trim()) {
    if (confirm('Nome vazio — quer EXCLUIR esta categoria? Todas as tarefas serão apagadas.')) {
      state.tasks = state.tasks.filter(t => t.sectionId !== sectionId);
      state.sections = state.sections.filter(s => s.id !== sectionId);
      saveState(state); renderAll();
    }
    return;
  }
  const newSubtitle = prompt('Subtítulo (opcional):', sec.subtitle || '');
  sec.name = newName.trim(); sec.subtitle = (newSubtitle || '').trim();
  saveState(state); renderAll();
}

function fillSectionsSelect() { document.getElementById('m_section').innerHTML = state.sections.map(s => '<option value="'+escapeHtml(s.id)+'">'+escapeHtml(s.name)+'</option>').join(''); }
function openAddTask(prefill) {
  if (state.sections.length === 0) alert('Você não tem nenhuma categoria. Crie uma primeiro.');
  editingId = null; fillSectionsSelect();
  document.getElementById('modalTitle').textContent = 'Nova tarefa';
  document.getElementById('m_priority').value = (prefill && prefill.priority) || 'A-1';
  document.getElementById('m_task').value = (prefill && prefill.task) || '';
  document.getElementById('m_context').value = (prefill && prefill.context) || '';
  document.getElementById('m_repeat').checked = false;
  document.getElementById('m_delete').style.display = 'none';
  document.getElementById('modalOverlay').classList.add('open');
  setTimeout(() => document.getElementById('m_task').focus(), 50);
}
function openEditTask(id) {
  const t = state.tasks.find(x => x.id === id); if (!t) return;
  editingId = id; fillSectionsSelect();
  document.getElementById('modalTitle').textContent = 'Editar tarefa';
  document.getElementById('m_section').value = t.sectionId;
  document.getElementById('m_priority').value = t.priority;
  document.getElementById('m_task').value = t.task;
  document.getElementById('m_context').value = t.context || '';
  document.getElementById('m_repeat').checked = !!t.repeat;
  document.getElementById('m_delete').style.display = '';
  document.getElementById('modalOverlay').classList.add('open');
  setTimeout(() => document.getElementById('m_task').focus(), 50);
}
function closeModal() { document.getElementById('modalOverlay').classList.remove('open'); editingId = null; }
function saveTask() {
  const sectionId = document.getElementById('m_section').value;
  const priority = document.getElementById('m_priority').value;
  const taskText = document.getElementById('m_task').value.trim();
  const context = document.getElementById('m_context').value.trim();
  const repeat = document.getElementById('m_repeat').checked;
  if (!taskText) { alert('Coloca um nome pra tarefa.'); return; }
  if (!state.sections.find(s => s.id === sectionId)) { alert('Categoria inválida.'); return; }
  if (editingId) {
    const t = state.tasks.find(x => x.id === editingId);
    if (t) { t.sectionId = sectionId; t.priority = priority; t.task = taskText; t.context = context; t.repeat = repeat; }
  } else {
    state.tasks.push({ id: newId(), sectionId, priority, task: taskText, context, repeat });
  }
  saveState(state); closeModal(); renderAll();
}
function deleteTaskFromModal() {
  if (!editingId) return; if (!confirm('Excluir esta tarefa?')) return;
  state.tasks = state.tasks.filter(t => t.id !== editingId);
  delete state.checked[editingId];
  saveState(state); closeModal(); renderAll();
}
function promptNewSection() {
  const name = prompt('Nome da nova categoria:'); if (!name || !name.trim()) return;
  const subtitle = prompt('Subtítulo (opcional, contexto curto):') || '';
  const sec = { id: 'cat-' + newId(), name: name.trim(), subtitle: subtitle.trim() };
  state.sections.push(sec); saveState(state);
  fillSectionsSelect(); document.getElementById('m_section').value = sec.id;
}

// ===== COLLECTION =====
function openCollection() { activeCollectionTab = 'cor'; renderCollectionTabs(); renderCollectionGrid(); renderCollectionStats(); updateRouletteBtn(); document.getElementById('collectionOverlay').classList.add('open'); }
function closeCollection() { document.getElementById('collectionOverlay').classList.remove('open'); }
function renderCollectionTabs() { document.getElementById('collectionTabs').innerHTML = Object.entries(SLOT_INFO).map(([slot, info]) => `<button class="col-tab ${activeCollectionTab === slot ? 'active' : ''}" onclick="switchCollectionTab('${slot}')">${info.icon} ${info.label}</button>`).join(''); }
function switchCollectionTab(slot) { activeCollectionTab = slot; renderCollectionTabs(); renderCollectionGrid(); }
function renderCollectionGrid() {
  const slot = activeCollectionTab;
  const items = Object.entries(ITEMS).filter(([_, item]) => item.slot === slot);
  document.getElementById('collectionGrid').innerHTML = items.map(([id, item]) => {
    const owned = !!state.owned[id], eq = state.equipped[slot] === id;
    const click = owned ? `equipItem('${id}')` : '';
    return `<div class="item-card ${owned?'':'locked'} ${eq?'equipped':''}" onclick="${click}"><div class="item-preview">${renderItemPreview(id)}</div><div class="item-name">${escapeHtml(item.name)}</div><div class="item-rarity rarity-${item.rarity}">${item.rarity}</div></div>`;
  }).join('');
}
function renderCollectionStats() {
  const total = Object.keys(ITEMS).filter(id => !ITEMS[id].isDefault).length;
  const owned = Object.keys(state.owned).filter(id => state.owned[id] && !ITEMS[id]?.isDefault).length;
  document.getElementById('collectionStats').innerHTML = `<div class="col-stat">💎 <strong>${state.gems}</strong> gemas</div><div class="col-stat">🔥 <strong>${state.streak}</strong> dias</div><div class="col-stat">🎒 <strong>${owned}/${total}</strong> itens</div>`;
}
function updateRouletteBtn() {
  const btn = document.getElementById('rouletteBtn');
  const canSpin = canSpinNow(), hasGems = state.gems >= SPIN_COST;
  btn.disabled = !canSpin || !hasGems;
  btn.textContent = !hasGems ? `🎰 Faltam ${SPIN_COST - state.gems} 💎` : (!canSpin ? `🎰 Volta em ${formatCooldown()}` : `🎰 Girar (-10 💎)`);
}
function equipItem(itemId) { const item = ITEMS[itemId]; if (!item || !state.owned[itemId]) return; state.equipped[item.slot] = itemId; saveState(state); renderCollectionGrid(); renderAvatar(); }

// ===== ROULETTE =====
function weightForRarity(r) { return r === 'comum' ? 100 : r === 'raro' ? 35 : r === 'lendario' ? 7 : 50; }
function pickRouletteItem() {
  const locked = Object.entries(ITEMS).filter(([id, item]) => !state.owned[id] && !item.isDefault && !item.earned);
  const total = Object.entries(ITEMS).filter(([id, item]) => !item.isDefault && !item.earned).length;
  const ownedFraction = (total - locked.length) / total;
  let pool;
  if (locked.length > 0 && ownedFraction < 0.8) {
    pool = locked.map(([id, item]) => [id, item, weightForRarity(item.rarity)]);
  } else if (locked.length > 0) {
    pool = locked.map(([id, item]) => [id, item, weightForRarity(item.rarity) * 3]);
    Object.entries(ITEMS).filter(([id, item]) => state.owned[id] && !item.isDefault).forEach(([id, item]) => pool.push([id, item, weightForRarity(item.rarity) * 0.4]));
  } else {
    pool = Object.entries(ITEMS).filter(([id, item]) => !item.isDefault && !item.earned).map(([id, item]) => [id, item, weightForRarity(item.rarity)]);
  }
  const tw = pool.reduce((s, p) => s + p[2], 0);
  let r = Math.random() * tw;
  for (const [id, item, w] of pool) { r -= w; if (r <= 0) return [id, item]; }
  return pool[0];
}
function openRoulette() {
  const canSpin = canSpinNow(), hasGems = state.gems >= SPIN_COST;
  document.getElementById('rouletteResult').innerHTML = '';
  document.getElementById('rouletteSpinBtn').disabled = !canSpin || !hasGems;
  document.getElementById('rouletteSpinBtn').textContent = !hasGems ? `Faltam ${SPIN_COST - state.gems} 💎` : (!canSpin ? `Volta em ${formatCooldown()}` : `Girar! (-10 💎)`);
  document.getElementById('rouletteSubtitle').textContent = !canSpin ? `Você já girou hoje. Próximo giro em ${formatCooldown()}.` : (hasGems ? `Custa 10 gemas. 1 giro por dia.` : `Junte mais ${SPIN_COST - state.gems} 💎 e volte aqui.`);
  const track = document.getElementById('rouletteTrack');
  track.style.transition = 'none'; track.style.transform = 'translateX(0)';
  const all = Object.entries(ITEMS).filter(([id, item]) => !item.isDefault);
  const preview = [];
  for (let i = 0; i < 12; i++) preview.push(all[Math.floor(Math.random()*all.length)]);
  track.innerHTML = preview.map(([id]) => `<div class="roulette-item">${renderItemPreview(id)}</div>`).join('');
  document.getElementById('rouletteOverlay').classList.add('open');
}
function closeRoulette() { document.getElementById('rouletteOverlay').classList.remove('open'); }
function spinRoulette() {
  if (!canSpinNow() || state.gems < SPIN_COST) return;
  state.gems -= SPIN_COST; state.lastSpinAt = Date.now();
  const [winId, winItem] = pickRouletteItem();
  const dupe = !!state.owned[winId];
  let bonus = 0;
  if (dupe) { bonus = 5; state.gems += bonus; } else { state.owned[winId] = true; }
  saveState(state);
  const track = document.getElementById('rouletteTrack');
  const all = Object.entries(ITEMS).filter(([id, item]) => !item.isDefault);
  const trail = [];
  for (let i = 0; i < 35; i++) trail.push(all[Math.floor(Math.random()*all.length)]);
  trail.push([winId, winItem]);
  for (let i = 0; i < 6; i++) trail.push(all[Math.floor(Math.random()*all.length)]);
  track.innerHTML = trail.map(([id]) => `<div class="roulette-item">${renderItemPreview(id)}</div>`).join('');
  const ITEM_W = 112, winnerIndex = 35;
  const sw = document.getElementById('rouletteStage').offsetWidth;
  const offset = winnerIndex * ITEM_W - (sw/2) + (ITEM_W/2) - 6;
  requestAnimationFrame(() => { track.style.transition = 'transform 4s cubic-bezier(0.18,0.6,0.18,1)'; track.style.transform = `translateX(-${offset}px)`; });
  document.getElementById('rouletteSpinBtn').disabled = true;
  setTimeout(() => {
    const headline = dupe ? `🔁 Repetido! +${bonus} 💎 de compensação` : `🎉 Você ganhou: ${winItem.name}!`;
    document.getElementById('rouletteResult').innerHTML = `<div class="roulette-result"><div class="result-rarity rarity-${winItem.rarity}">${winItem.rarity.toUpperCase()}</div><div class="result-name">${headline}</div><div class="result-meta">${SLOT_INFO[winItem.slot].icon} ${SLOT_INFO[winItem.slot].label}: ${escapeHtml(winItem.name)}</div>${!dupe ? '<div class="result-meta" style="margin-top:8px;color:var(--green-bright)">Equipe pelo botão 🎒.</div>' : ''}</div>`;
    if (winItem.rarity === 'lendario') launchConfetti();
    renderHeaderStats(); renderRewardsBar();
  }, 4100);
}

function showStreakInfo() {
  const ms = [{ d:3, m:'+1 💎' }, { d:7, m:'+5 💎' }, { d:14, m:'+10 💎' }, { d:21, m:'Faixa Habit Master' }];
  const next = ms.find(x => x.d > state.streak);
  let msg = '🔥 Streak atual: ' + state.streak + ' dias\n\n';
  msg += next ? 'Próximo marco: ' + next.d + ' dias → ' + next.m + '\nFaltam: ' + (next.d - state.streak) + ' dia(s)' : 'Você passou de todos os marcos! Continue mantendo seu hábito.';
  msg += '\n\nMarcos:\n• 3 dias: +1 💎\n• 7 dias: +5 💎\n• 14 dias: +10 💎\n• 21 dias: Faixa Habit Master + 21 💎';
  alert(msg);
}

// ===== HISTORY =====
let historyRange = 1;
function openHistory() { historyRange = 1; switchHistory(1); document.getElementById('historyOverlay').classList.add('open'); }
function closeHistory() { document.getElementById('historyOverlay').classList.remove('open'); }
function switchHistory(range) {
  historyRange = range;
  document.querySelectorAll('#historyOverlay .col-tab').forEach(b => b.classList.toggle('active', parseInt(b.dataset.range) === range));
  renderHistory();
}
function renderHistory() {
  const el = document.getElementById('historyContent');
  const days = (state.history || []).slice(0, historyRange);
  if (days.length === 0) {
    el.innerHTML = '<div class="history-empty">📭 Sem histórico ainda.<br><br>Os snapshots começam a aparecer aqui amanhã, depois do reset diário.</div>';
    return;
  }
  el.innerHTML = days.map(d => {
    const tasksHtml = d.tasks.slice(0, 8).map(t => `<div class="history-task ${t.done?'done':'undone'}">${escapeHtml(t.task)}</div>`).join('');
    const moreCount = d.tasks.length > 8 ? `<div class="history-task" style="color:var(--text-faint)">+ ${d.tasks.length - 8} outras...</div>` : '';
    return `<div class="history-day"><div class="history-day-header"><div class="history-date">${formatHistoryDate(d.date)}</div><div class="history-stats-row"><strong>${d.done}/${d.total}</strong> · ${d.pct}%</div></div><div class="history-tasks">${tasksHtml}${moreCount}</div></div>`;
  }).join('');
}
function formatHistoryDate(dateStr) {
  const d = new Date(dateStr);
  const days = ['dom','seg','ter','qua','qui','sex','sáb'];
  const months = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  return `${days[d.getDay()]}, ${d.getDate()} de ${months[d.getMonth()]}`;
}

// ===== CALENDAR ICS IMPORT =====
let importedEvents = [];
function openCalendarImport() {
  importedEvents = [];
  document.getElementById('calEvents').innerHTML = '';
  document.getElementById('calendarOverlay').classList.add('open');
}
function closeCalendarImport() { document.getElementById('calendarOverlay').classList.remove('open'); }
function handleIcsFile(evt) {
  const file = evt.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => parseIcs(e.target.result);
  reader.readAsText(file);
}
function parseIcs(content) {
  const lines = content.replace(/\r\n/g, '\n').replace(/\n /g, '').split('\n');
  const events = []; let current = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') current = {};
    else if (line === 'END:VEVENT') { if (current) events.push(current); current = null; }
    else if (current) {
      const m = line.match(/^([^:;]+)(;[^:]*)?:(.*)$/);
      if (!m) continue;
      const key = m[1], val = m[3];
      if (key === 'SUMMARY') current.title = val;
      else if (key === 'DTSTART') current.start = parseIcsDate(val);
      else if (key === 'DTEND') current.end = parseIcsDate(val);
      else if (key === 'DESCRIPTION') current.description = val.replace(/\\n/g, '\n').replace(/\\,/g, ',');
    }
  }
  // Filter to today
  const today = new Date(); today.setHours(0,0,0,0);
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate()+1);
  importedEvents = events.filter(e => e.start && e.start >= today && e.start < tomorrow).sort((a,b) => a.start - b.start);
  renderCalEvents();
}
function parseIcsDate(s) {
  // Format: YYYYMMDD or YYYYMMDDTHHMMSS or YYYYMMDDTHHMMSSZ
  if (!s) return null;
  const m = s.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?Z?$/);
  if (!m) return null;
  const d = new Date(parseInt(m[1]), parseInt(m[2])-1, parseInt(m[3]), parseInt(m[4]||'0'), parseInt(m[5]||'0'), parseInt(m[6]||'0'));
  return d;
}
function renderCalEvents() {
  const el = document.getElementById('calEvents');
  if (importedEvents.length === 0) {
    el.innerHTML = '<div style="text-align:center;color:var(--text-muted);font-size:13px;padding:16px">Nenhum compromisso encontrado pra hoje neste arquivo.</div>';
    return;
  }
  el.innerHTML = '<div class="label" style="margin-bottom:8px">📋 ' + importedEvents.length + ' compromisso(s) hoje:</div>' + importedEvents.map((e,i) => {
    const time = e.start ? e.start.toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' }) : '';
    return `<div class="cal-event"><div class="cal-event-info"><div class="cal-event-title">${escapeHtml(e.title || '(sem título)')}</div><div class="cal-event-time">${time}</div></div><button class="cal-import-btn" onclick="importEvent(${i})">+ Adicionar como tarefa</button></div>`;
  }).join('');
}
function importEvent(idx) {
  const e = importedEvents[idx]; if (!e) return;
  const time = e.start ? e.start.toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' }) : '';
  closeCalendarImport();
  openAddTask({ task: e.title || '(sem título)', context: time + (e.description ? ' — ' + e.description.slice(0, 200) : ''), priority: 'A-2' });
}

// ===== EVENTS + DATE + INIT =====
document.getElementById('modalOverlay').addEventListener('click', e => { if (e.target.id === 'modalOverlay') closeModal(); });
document.getElementById('collectionOverlay').addEventListener('click', e => { if (e.target.id === 'collectionOverlay') closeCollection(); });
document.getElementById('rouletteOverlay').addEventListener('click', e => { if (e.target.id === 'rouletteOverlay') closeRoulette(); });
document.getElementById('historyOverlay').addEventListener('click', e => { if (e.target.id === 'historyOverlay') closeHistory(); });
document.getElementById('calendarOverlay').addEventListener('click', e => { if (e.target.id === 'calendarOverlay') closeCalendarImport(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeModal(); closeCollection(); closeRoulette(); closeHistory(); closeCalendarImport(); }
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && document.getElementById('modalOverlay').classList.contains('open')) saveTask();
});

// Drag & drop ICS
const dz = document.getElementById('calDropZone');
if (dz) {
  ['dragenter','dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave','drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', e => {
    const file = e.dataTransfer.files[0];
    if (file) { const r = new FileReader(); r.onload = ev => parseIcs(ev.target.result); r.readAsText(file); }
  });
}

function updateDate() {
  const d = new Date();
  const days = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
  const months = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  document.getElementById('dateDisplay').textContent = days[d.getDay()] + ', ' + d.getDate() + ' de ' + months[d.getMonth()] + ' de ' + d.getFullYear();
}

spawnFireflies(); initHelp(); updateDate(); renderAll();

// PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredInstallPrompt = e;
  const btn = document.getElementById('installBtn'); if (btn) btn.style.display = '';
});
function installApp() {
  if (!deferredInstallPrompt) {
    alert('Pra instalar:\n\n• iPhone (Safari): Compartilhar (□↑) → "Adicionar à Tela de Início"\n• Android (Chrome): menu ⋮ → "Instalar aplicativo"\n• Desktop: ícone na barra de endereço, ou menu → Instalar.');
    return;
  }
  deferredInstallPrompt.prompt();
  deferredInstallPrompt.userChoice.finally(() => { deferredInstallPrompt = null; const btn = document.getElementById('installBtn'); if (btn) btn.style.display = 'none'; });
}
window.addEventListener('appinstalled', () => { const btn = document.getElementById('installBtn'); if (btn) btn.style.display = 'none'; });
(function() {
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  if (isIOS && !isStandalone) { const btn = document.getElementById('installBtn'); if (btn) btn.style.display = ''; }
})();
