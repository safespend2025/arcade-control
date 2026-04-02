const STORAGE_KEY = 'arcade-control-machines-v2';
const POSITIONS = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3'];

const seedData = [
  {
    id: crypto.randomUUID(),
    name: 'Claw Machine 2',
    code: 'CLAW-002',
    type: 'Claw',
    area: 'Zona central',
    mapPosition: 'B2',
    reviewedBy: 'Rafa',
    operationalStatus: 'operativa',
    poweredOn: true,
    cleaningStatus: 'pendiente',
    stockLevel: 'bajo',
    priority: 'revisar-hoy',
    image: '',
    notes: 'Revisar agarre del brazo. Pendiente limpiar cristal frontal.',
    updatedAt: new Date().toISOString()
  },
  {
    id: crypto.randomUUID(),
    name: 'Racing Pro 1',
    code: 'RACE-001',
    type: 'Racing',
    area: 'Lado derecho',
    mapPosition: 'A3',
    reviewedBy: 'Luis',
    operationalStatus: 'fallo',
    poweredOn: false,
    cleaningStatus: 'pendiente',
    stockLevel: 'medio',
    priority: 'urgente',
    image: '',
    notes: 'No está encendiendo. Verificar cableado o fuente.',
    updatedAt: new Date(Date.now() - 1000 * 60 * 90).toISOString()
  },
  {
    id: crypto.randomUUID(),
    name: 'Air Hockey 1',
    code: 'AIR-001',
    type: 'Air Hockey',
    area: 'Entrada',
    mapPosition: 'C1',
    reviewedBy: 'María',
    operationalStatus: 'operativa',
    poweredOn: true,
    cleaningStatus: 'limpia',
    stockLevel: 'medio',
    priority: 'normal',
    image: '',
    notes: 'Sin novedades.',
    updatedAt: new Date(Date.now() - 1000 * 60 * 25).toISOString()
  }
];

let machines = loadMachines();
let activeView = 'resumen';
let activeFilter = 'todas';
let editingId = null;
let pendingUploadedImage = '';
let showFreeSpaces = false;

const refs = {
  navBtns: document.querySelectorAll('.nav-btn'),
  views: document.querySelectorAll('.view'),
  filterBtns: document.querySelectorAll('.chip'),
  searchInput: document.getElementById('searchInput'),
  machinesList: document.getElementById('machinesList'),
  mapGrid: document.getElementById('mapGrid'),
  alertsList: document.getElementById('alertsList'),
  updatesList: document.getElementById('updatesList'),
  stats: {
    total: document.getElementById('stat-total'),
    operativas: document.getElementById('stat-operativas'),
    atencion: document.getElementById('stat-atencion'),
    fuera: document.getElementById('stat-fuera')
  },
  machineDialog: document.getElementById('machineDialog'),
  detailDialog: document.getElementById('detailDialog'),
  detailContent: document.getElementById('detailContent'),
  machineForm: document.getElementById('machineForm'),
  formTitle: document.getElementById('formTitle'),
  deleteBtn: document.getElementById('deleteBtn'),
  openAddBtn: document.getElementById('openAddBtn'),
  closeDialogBtn: document.getElementById('closeDialogBtn'),
  cancelBtn: document.getElementById('cancelBtn'),
  imageUpload: document.getElementById('imageUpload'),
  imagePreview: document.getElementById('imagePreview'),
  exportBtn: document.getElementById('exportBtn'),
  importInput: document.getElementById('importInput'),
  highlightBtn: document.getElementById('highlightBtn')
};

init();

function init() {
  populateMapSelect();
  bindEvents();
  renderAll();
}

function bindEvents() {
  refs.navBtns.forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.view)));

  refs.filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      refs.filterBtns.forEach(b => b.classList.toggle('active', b === btn));
      renderMachines();
    });
  });

  refs.searchInput.addEventListener('input', renderMachines);
  refs.openAddBtn.addEventListener('click', () => openForm());
  refs.closeDialogBtn.addEventListener('click', () => refs.machineDialog.close());
  refs.cancelBtn.addEventListener('click', () => refs.machineDialog.close());
  refs.deleteBtn.addEventListener('click', deleteCurrentMachine);
  refs.machineForm.addEventListener('submit', handleSubmit);
  refs.imageUpload.addEventListener('change', handleImageUpload);
  refs.exportBtn.addEventListener('click', exportData);
  refs.importInput.addEventListener('change', importData);
  refs.highlightBtn.addEventListener('click', () => {
    showFreeSpaces = !showFreeSpaces;
    refs.highlightBtn.textContent = showFreeSpaces ? 'Ocultar libres' : 'Ver libres';
    renderMap();
  });

  refs.machineForm.elements.image.addEventListener('input', () => {
    if (refs.machineForm.elements.image.value.trim()) {
      pendingUploadedImage = '';
    }
    updatePreview(refs.machineForm.elements.image.value.trim() || pendingUploadedImage);
  });
}

function populateMapSelect() {
  refs.machineForm.elements.mapPosition.innerHTML = POSITIONS.map(pos => `<option value="${pos}">${pos}</option>`).join('');
}

function switchView(view) {
  activeView = view;
  refs.navBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.view === view));
  refs.views.forEach(section => section.classList.toggle('active', section.id === `view-${view}`));
}

function renderAll() {
  renderStats();
  renderResumen();
  renderMachines();
  renderMap();
}

function renderStats() {
  refs.stats.total.textContent = machines.length;
  refs.stats.operativas.textContent = machines.filter(m => m.operationalStatus === 'operativa').length;
  refs.stats.atencion.textContent = machines.filter(needsAttention).length;
  refs.stats.fuera.textContent = machines.filter(m => m.operationalStatus === 'fallo').length;
}

function renderResumen() {
  const alerts = machines.filter(needsAttention).sort((a, b) => priorityWeight(b.priority) - priorityWeight(a.priority));
  refs.alertsList.innerHTML = alerts.length
    ? alerts.map(machine => `
      <button class="stack-item stack-button" onclick="openDetail('${machine.id}')">
        <strong>${machine.name}</strong>
        <span>${buildAlertText(machine)}</span>
      </button>
    `).join('')
    : `<div class="empty-state">No hay alertas por ahora.</div>`;

  const updates = [...machines].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 6);
  refs.updatesList.innerHTML = updates.map(machine => `
    <div class="stack-item">
      <strong>${machine.name}</strong>
      <span>Actualizada por ${escapeHtml(machine.reviewedBy || 'sin nombre')} · ${formatDate(machine.updatedAt)}</span>
    </div>
  `).join('') || `<div class="empty-state">Todavía no hay actualizaciones.</div>`;
}

function renderMachines() {
  const query = refs.searchInput.value.trim().toLowerCase();
  const filtered = machines.filter(machine => {
    const haystack = [machine.name, machine.code, machine.area, machine.type].join(' ').toLowerCase();
    return (!query || haystack.includes(query)) && matchesFilter(machine);
  });

  refs.machinesList.innerHTML = filtered.length
    ? filtered.map(machine => `
      <article class="machine-card">
        ${renderImage(machine)}
        <div class="machine-meta">
          <div class="machine-headline">
            <h3>${escapeHtml(machine.name)}</h3>
            <span class="tiny-label">${escapeHtml(machine.mapPosition)}</span>
          </div>
          <p>ID: ${escapeHtml(machine.code)}</p>
          <p>Área: ${escapeHtml(machine.area)}</p>
          <div class="tag-row">${renderTags(machine)}</div>
        </div>
        <button class="primary-btn" onclick="openDetail('${machine.id}')">Ver detalle</button>
      </article>
    `).join('')
    : `<div class="empty-state">No se encontraron máquinas con ese filtro.</div>`;
}

function renderMap() {
  refs.mapGrid.innerHTML = POSITIONS.map(pos => {
    const machine = machines.find(m => m.mapPosition === pos);
    if (!machine) {
      return `
        <div class="map-cell ${showFreeSpaces ? 'free-visible' : ''}">
          <strong>${pos}</strong>
          <div class="small">Libre</div>
        </div>`;
    }
    const statusClass = getStatusClass(machine);
    return `
      <button class="map-cell" onclick="openDetail('${machine.id}')">
        <div class="map-topline">
          <strong>${pos}</strong>
          <span class="mini-status ${statusClass}"></span>
        </div>
        <div>${escapeHtml(machine.name)}</div>
        <div class="small">${escapeHtml(machine.area)}</div>
        <div class="tag-row"><span class="tag ${statusClass}">${statusLabel(machine)}</span></div>
      </button>
    `;
  }).join('');
}

function renderImage(machine) {
  return machine.image
    ? `<img class="machine-image" src="${machine.image}" alt="${escapeHtml(machine.name)}" />`
    : `<div class="machine-image placeholder">Sin imagen</div>`;
}

function renderTags(machine) {
  return [
    tag(machine.poweredOn ? 'Encendida' : 'Apagada', machine.poweredOn ? 'good' : 'off'),
    tag(capitalize(machine.cleaningStatus), machine.cleaningStatus === 'limpia' ? 'good' : 'warn'),
    tag(capitalize(machine.stockLevel), ['alto', 'medio'].includes(machine.stockLevel) ? 'good' : 'warn'),
    tag(capitalize(machine.operationalStatus), getStatusClass(machine)),
    tag(priorityLabel(machine.priority), machine.priority === 'urgente' ? 'bad' : machine.priority === 'revisar-hoy' ? 'warn' : 'off')
  ].join('');
}

function tag(text, className) {
  return `<span class="tag ${className}">${escapeHtml(text)}</span>`;
}

function matchesFilter(machine) {
  switch (activeFilter) {
    case 'encendidas': return machine.poweredOn;
    case 'fallo': return machine.operationalStatus === 'fallo';
    case 'limpieza': return machine.cleaningStatus === 'pendiente';
    case 'bajo': return ['bajo', 'vacio'].includes(machine.stockLevel);
    default: return true;
  }
}

function needsAttention(machine) {
  return !machine.poweredOn || machine.operationalStatus !== 'operativa' || machine.cleaningStatus === 'pendiente' || ['bajo', 'vacio'].includes(machine.stockLevel) || machine.priority !== 'normal';
}

function buildAlertText(machine) {
  const issues = [];
  if (!machine.poweredOn) issues.push('apagada');
  if (machine.operationalStatus === 'fallo') issues.push('fuera de servicio');
  if (machine.operationalStatus === 'mantenimiento') issues.push('en mantenimiento');
  if (machine.cleaningStatus === 'pendiente') issues.push('pendiente limpieza');
  if (machine.stockLevel === 'bajo') issues.push('abastecimiento bajo');
  if (machine.stockLevel === 'vacio') issues.push('abastecimiento vacío');
  if (machine.priority === 'urgente') issues.push('urgente');
  if (machine.priority === 'revisar-hoy') issues.push('revisar hoy');
  return issues.join(' · ') || 'Todo al día';
}

function openForm(machineId = null) {
  editingId = machineId;
  pendingUploadedImage = '';
  refs.machineForm.reset();
  refs.imageUpload.value = '';
  refs.deleteBtn.classList.toggle('hidden', !machineId);

  if (!machineId) {
    refs.formTitle.textContent = 'Nueva máquina';
    refs.machineForm.elements.mapPosition.value = nextAvailablePosition();
    updatePreview('');
    refs.machineDialog.showModal();
    return;
  }

  const machine = machines.find(m => m.id === machineId);
  if (!machine) return;
  refs.formTitle.textContent = `Editar: ${machine.name}`;
  refs.machineForm.elements.name.value = machine.name;
  refs.machineForm.elements.code.value = machine.code;
  refs.machineForm.elements.type.value = machine.type;
  refs.machineForm.elements.area.value = machine.area;
  refs.machineForm.elements.mapPosition.value = machine.mapPosition;
  refs.machineForm.elements.reviewedBy.value = machine.reviewedBy || '';
  refs.machineForm.elements.operationalStatus.value = machine.operationalStatus;
  refs.machineForm.elements.poweredOn.value = String(machine.poweredOn);
  refs.machineForm.elements.cleaningStatus.value = machine.cleaningStatus;
  refs.machineForm.elements.stockLevel.value = machine.stockLevel;
  refs.machineForm.elements.priority.value = machine.priority;
  refs.machineForm.elements.image.value = machine.image || '';
  refs.machineForm.elements.notes.value = machine.notes || '';
  updatePreview(machine.image || '');
  refs.machineDialog.showModal();
}

function handleSubmit(event) {
  event.preventDefault();
  const form = new FormData(refs.machineForm);
  const payload = {
    id: editingId || crypto.randomUUID(),
    name: form.get('name').trim(),
    code: form.get('code').trim(),
    type: form.get('type'),
    area: form.get('area').trim(),
    mapPosition: form.get('mapPosition'),
    reviewedBy: form.get('reviewedBy').trim(),
    operationalStatus: form.get('operationalStatus'),
    poweredOn: form.get('poweredOn') === 'true',
    cleaningStatus: form.get('cleaningStatus'),
    stockLevel: form.get('stockLevel'),
    priority: form.get('priority'),
    image: pendingUploadedImage || form.get('image').trim(),
    notes: form.get('notes').trim(),
    updatedAt: new Date().toISOString()
  };

  const duplicateCode = machines.some(m => m.code.toLowerCase() === payload.code.toLowerCase() && m.id !== payload.id);
  if (duplicateCode) {
    alert('Ese ID ya existe. Usa un código único para la máquina.');
    return;
  }

  const positionInUse = machines.some(m => m.mapPosition === payload.mapPosition && m.id !== payload.id);
  if (positionInUse) {
    alert('Esa ubicación del mapa ya está ocupada por otra máquina.');
    return;
  }

  if (editingId) {
    machines = machines.map(machine => machine.id === editingId ? payload : machine);
  } else {
    machines.unshift(payload);
  }

  persist();
  refs.machineDialog.close();
  renderAll();
}

async function handleImageUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const base64 = await readFileAsDataUrl(file);
  pendingUploadedImage = base64;
  refs.machineForm.elements.image.value = '';
  updatePreview(base64);
}

function updatePreview(src) {
  refs.imagePreview.innerHTML = src ? `<img src="${src}" alt="Vista previa" />` : 'Sin imagen';
}

function openDetail(machineId) {
  const machine = machines.find(m => m.id === machineId);
  if (!machine) return;

  refs.detailContent.innerHTML = `
    <div class="sheet-head">
      <div>
        <p class="eyebrow">Detalle de máquina</p>
        <h2>${escapeHtml(machine.name)}</h2>
      </div>
      <button type="button" class="ghost-btn" onclick="document.getElementById('detailDialog').close()">✕</button>
    </div>

    ${machine.image ? `<img src="${machine.image}" alt="${escapeHtml(machine.name)}" />` : `<div class="detail-placeholder">Sin imagen</div>`}

    <div class="detail-grid">
      <div class="detail-block"><strong>ID</strong><p>${escapeHtml(machine.code)}</p></div>
      <div class="detail-block"><strong>Tipo</strong><p>${escapeHtml(machine.type)}</p></div>
      <div class="detail-block"><strong>Área</strong><p>${escapeHtml(machine.area)}</p></div>
      <div class="detail-block"><strong>Mapa</strong><p>${escapeHtml(machine.mapPosition)}</p></div>
      <div class="detail-block"><strong>Encendida</strong><p>${machine.poweredOn ? 'Sí' : 'No'}</p></div>
      <div class="detail-block"><strong>Operación</strong><p>${capitalize(machine.operationalStatus)}</p></div>
      <div class="detail-block"><strong>Limpieza</strong><p>${capitalize(machine.cleaningStatus)}</p></div>
      <div class="detail-block"><strong>Abastecimiento</strong><p>${capitalize(machine.stockLevel)}</p></div>
      <div class="detail-block"><strong>Prioridad</strong><p>${priorityLabel(machine.priority)}</p></div>
      <div class="detail-block"><strong>Revisado por</strong><p>${escapeHtml(machine.reviewedBy || 'Sin nombre')}</p></div>
      <div class="detail-block full"><strong>Última revisión</strong><p>${formatDate(machine.updatedAt)}</p></div>
      <div class="detail-block full"><strong>Notas</strong><p>${escapeHtml(machine.notes || 'Sin notas')}</p></div>
    </div>

    <div class="inline-actions">
      <button class="primary-btn" onclick="openForm('${machine.id}'); document.getElementById('detailDialog').close();">Editar</button>
      <button class="ghost-btn" onclick="switchView('mapa'); document.getElementById('detailDialog').close();">Ver en mapa</button>
    </div>
  `;

  refs.detailDialog.showModal();
}

function deleteCurrentMachine() {
  if (!editingId) return;
  const confirmed = confirm('¿Eliminar esta máquina? Esta acción no se puede deshacer.');
  if (!confirmed) return;
  machines = machines.filter(machine => machine.id !== editingId);
  persist();
  refs.machineDialog.close();
  renderAll();
}

function exportData() {
  const payload = {
    exportedAt: new Date().toISOString(),
    machines
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `arcade-control-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

async function importData(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed.machines)) throw new Error('Formato inválido');
    machines = parsed.machines;
    persist();
    renderAll();
    alert('Datos importados correctamente.');
  } catch (error) {
    alert('No se pudo importar el archivo. Verifica que sea un backup JSON válido.');
  } finally {
    refs.importInput.value = '';
  }
}

function nextAvailablePosition() {
  return POSITIONS.find(pos => !machines.some(machine => machine.mapPosition === pos)) || POSITIONS[0];
}

function priorityWeight(priority) {
  return { urgente: 3, 'revisar-hoy': 2, normal: 1 }[priority] || 1;
}

function priorityLabel(priority) {
  return ({ urgente: 'Urgente', 'revisar-hoy': 'Revisar hoy', normal: 'Normal' })[priority] || 'Normal';
}

function getStatusClass(machine) {
  if (!machine.poweredOn) return 'off';
  if (machine.operationalStatus === 'fallo') return 'bad';
  if (machine.operationalStatus === 'mantenimiento' || machine.cleaningStatus === 'pendiente' || ['bajo', 'vacio'].includes(machine.stockLevel)) return 'warn';
  return 'good';
}

function statusLabel(machine) {
  if (!machine.poweredOn) return 'Apagada';
  if (machine.operationalStatus === 'fallo') return 'Fallo';
  if (machine.operationalStatus === 'mantenimiento') return 'Mantenimiento';
  if (machine.cleaningStatus === 'pendiente') return 'Pendiente';
  if (['bajo', 'vacio'].includes(machine.stockLevel)) return 'Atención';
  return 'Operativa';
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat('es-PR', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(dateString));
}

function capitalize(value) {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1).replace('-', ' ');
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function loadMachines() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedData;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : seedData;
  } catch {
    return seedData;
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(machines));
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

window.openDetail = openDetail;
window.openForm = openForm;
window.switchView = switchView;
