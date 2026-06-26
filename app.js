/**
 * RichGoals - Premium Personal Finance Tracker
 * App Logic File
 */

// --- CONSTANTS & DEFAULT STATE ---
const DEFAULT_CATEGORIES = ['makanan', 'minuman', 'baju', 'kesehatan', 'transportasi', 'tagihan'];
const DEFAULT_TYPES = [
  { id: 'pemasukan', name: '📈 Pemasukan', behavior: 'inflow' },
  { id: 'pengeluaran', name: '📉 Pengeluaran', behavior: 'outflow' },
  { id: 'tabungan', name: '🐷 Tabungan', behavior: 'outflow' },
  { id: 'dana darurat', name: '🚨 Dana Darurat', behavior: 'outflow' }
];
const DEFAULT_PAYMENTS = ['cash', 'qris', 'bank'];

const FINANCE_QUOTES = [
  { text: "Mengatur keuangan bukanlah tentang membatasi diri Anda, melainkan tentang membebaskan masa depan Anda.", author: "Warren Buffett" },
  { text: "Jangan menabung apa yang tersisa setelah dibelanjakan, tetapi belanjakan apa yang tersisa setelah ditabung.", author: "Warren Buffett" },
  { text: "Bukan berapa banyak uang yang Anda hasilkan, melainkan berapa banyak uang yang Anda simpan.", author: "Robert Kiyosaki" },
  { text: "Aturan No. 1: Jangan pernah kehilangan uang. Aturan No. 2: Jangan pernah melupakan Aturan No. 1.", author: "Warren Buffett" },
  { text: "Orang kaya membeli aset, sedangkan orang miskin dan kelas menengah membeli liabilitas yang mereka pikir adalah aset.", author: "Robert Kiyosaki" },
  { text: "Sebelum membelanjakan uang Anda, berpikirlah sejenak: apakah ini kebutuhan atau sekadar keinginan?", author: "Dave Ramsey" },
  { text: "Waktu adalah aset terbaik Anda. Semakin cepat Anda mulai mengelola keuangan, semakin besar keuntungan Anda di masa depan.", author: "Anonim" },
  { text: "Jangan menaruh semua telur Anda dalam satu keranjang.", author: "Pepatah Keuangan" },
  { text: "Kekayaan tidak diukur dari barang mewah yang Anda miliki, tetapi dari kebebasan waktu yang Anda rasakan.", author: "Anonim" },
  { text: "Investasi dalam pengetahuan selalu memberikan bunga terbaik.", author: "Benjamin Franklin" }
];

// --- APP STATE ---
let transactions = [];
let categories = [];
let txTypes = [];
let paymentMethods = [];
let activeChartTab = 'category'; // 'category', 'type', or 'payment'
let currentQuoteIndex = 0;
let quoteTimer = null;
let financeChartInstance = null;

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

function initApp() {
  // Load data from LocalStorage
  loadData();
  
  // Initialize Lucide Icons
  lucide.createIcons();
  
  // Set default date to today
  document.getElementById('tx-date').valueAsDate = new Date();
  
  // Build dynamic Select fields
  populateDropdowns();
  
  // Initialize Chart.js
  initChart();
  
  // Setup clock & updates
  startClock();
  updateDashboard();
  renderHistoryTable();
  setupQuotesSlider();
  
  // Event listeners
  registerEventListeners();
}

// --- LOAD & SAVE LOCALSTORAGE ---
function loadData() {
  // Transactions
  const storedTx = localStorage.getItem('richgoals_transactions');
  transactions = storedTx ? JSON.parse(storedTx) : [];

  // Migration: Ensure payment property exists
  transactions.forEach(t => {
    if (!t.payment) t.payment = 'cash';
  });

  // Categories
  const storedCats = localStorage.getItem('richgoals_categories');
  categories = storedCats ? JSON.parse(storedCats) : [...DEFAULT_CATEGORIES];

  // Transaction Types
  const storedTypes = localStorage.getItem('richgoals_types');
  txTypes = storedTypes ? JSON.parse(storedTypes) : [...DEFAULT_TYPES];

  // Payment Methods
  const storedPayments = localStorage.getItem('richgoals_payments');
  paymentMethods = storedPayments ? JSON.parse(storedPayments) : [...DEFAULT_PAYMENTS];
}

function saveData() {
  localStorage.setItem('richgoals_transactions', JSON.stringify(transactions));
  localStorage.setItem('richgoals_categories', JSON.stringify(categories));
  localStorage.setItem('richgoals_types', JSON.stringify(txTypes));
  localStorage.setItem('richgoals_payments', JSON.stringify(paymentMethods));
}

// --- CLOCK WORK ---
function startClock() {
  const clockElement = document.getElementById('live-clock');
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  
  function updateTime() {
    const now = new Date();
    const dateStr = now.toLocaleDateString('id-ID', options);
    const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    clockElement.textContent = `${dateStr} | ${timeStr}`;
  }
  
  updateTime();
  setInterval(updateTime, 1000);
}

// --- EMOJI HELPERS ---
function hasEmojiAtStart(str) {
  if (!str) return false;
  const charCode = str.charCodeAt(0);
  return charCode > 127;
}

function getTypeLabel(typeId) {
  const defaults = {
    'pemasukan': '📈 Pemasukan',
    'pengeluaran': '📉 Pengeluaran',
    'tabungan': '🐷 Tabungan',
    'dana darurat': '🚨 Dana Darurat'
  };
  
  const lowercase = typeId.toLowerCase();
  if (defaults[lowercase]) return defaults[lowercase];

  const typeObj = txTypes.find(t => t.id === lowercase);
  const name = typeObj ? typeObj.name : typeId;
  if (hasEmojiAtStart(name)) return name;

  const behavior = typeObj ? typeObj.behavior : 'outflow';
  const defaultEmoji = behavior === 'inflow' ? '📥 ' : '📤 ';
  return defaultEmoji + name;
}

function getCategoryLabel(cat) {
  const defaults = {
    'makanan': '🍔 Makanan',
    'minuman': '🥤 Minuman',
    'baju': '👕 Baju',
    'kesehatan': '🏥 Kesehatan',
    'transportasi': '🚗 Transportasi',
    'tagihan': '💵 Tagihan'
  };

  const lowercase = cat.toLowerCase();
  if (defaults[lowercase]) return defaults[lowercase];
  if (hasEmojiAtStart(cat)) return capitalizeFirstLetter(cat);
  return '🏷️ ' + capitalizeFirstLetter(cat);
}

function getPaymentLabel(pm) {
  const defaults = {
    'cash': '💵 Cash',
    'qris': '📱 QRIS',
    'bank': '🏦 Bank'
  };

  const lowercase = pm.toLowerCase();
  if (defaults[lowercase]) return defaults[lowercase];
  if (hasEmojiAtStart(pm)) return capitalizeFirstLetter(pm);
  return '💳 ' + capitalizeFirstLetter(pm);
}

// --- POPULATE DROPDOWNS ---
function populateDropdowns() {
  const selectType = document.getElementById('tx-type');
  const selectCategory = document.getElementById('tx-category');
  const selectPayment = document.getElementById('tx-payment');
  
  const filterType = document.getElementById('filter-type');
  const filterCategory = document.getElementById('filter-category');
  const filterPayment = document.getElementById('filter-payment');
  
  const editType = document.getElementById('edit-tx-type');
  const editCategory = document.getElementById('edit-tx-category');
  const editPayment = document.getElementById('edit-tx-payment');

  // Helper to clear and populate
  const populate = (selectEl, dataList, labelHelper, valueExtractor, includeEmpty = false, emptyText = '') => {
    selectEl.innerHTML = '';
    
    if (includeEmpty) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = emptyText;
      selectEl.appendChild(opt);
    }
    
    dataList.forEach(item => {
      const opt = document.createElement('option');
      const val = valueExtractor(item);
      opt.value = val;
      opt.textContent = labelHelper(val, item);
      selectEl.appendChild(opt);
    });
  };

  // Populate Add form options
  populate(selectType, txTypes, (val, item) => item.name, item => item.id);
  populate(selectCategory, categories, val => getCategoryLabel(val), val => val);
  populate(selectPayment, paymentMethods, val => getPaymentLabel(val), val => val);
  
  // Populate Edit form options
  populate(editType, txTypes, (val, item) => item.name, item => item.id);
  populate(editCategory, categories, val => getCategoryLabel(val), val => val);
  populate(editPayment, paymentMethods, val => getPaymentLabel(val), val => val);

  // Populate Filter options (with "All" / Empty first)
  populate(filterType, txTypes, val => getTypeLabel(val), item => item.id, true, 'Semua Tipe');
  populate(filterCategory, categories, val => getCategoryLabel(val), val => val, true, 'Semua Kategori');
  populate(filterPayment, paymentMethods, val => getPaymentLabel(val), val => val, true, 'Semua Pembayaran');
}

// --- CURRENCY FORMATTER (RUPIAH) ---
function formatRupiah(value) {
  if (!value) return '';
  let numberString = value.toString().replace(/[^0-9]/g, '');
  
  let split = numberString.split(',');
  let sisa = split[0].length % 3;
  let rupiah = split[0].substr(0, sisa);
  let ribuan = split[0].substr(sisa).match(/\d{3}/gi);

  if (ribuan) {
    let separator = sisa ? '.' : '';
    rupiah += separator + ribuan.join('.');
  }

  rupiah = split[1] !== undefined ? rupiah + ',' + split[1] : rupiah;
  return rupiah;
}

function parseRupiah(rupiahString) {
  if (!rupiahString) return 0;
  return parseInt(rupiahString.replace(/[^0-9]/g, ''), 10) || 0;
}

// --- DASHBOARD UPDATES ---
function updateDashboard() {
  let totalBalance = 0;
  let totalIncome = 0;
  let totalExpense = 0;
  let totalSavings = 0;
  let totalEmergency = 0;

  // Track behavior of all types
  const typeBehaviors = {};
  txTypes.forEach(t => {
    typeBehaviors[t.id] = t.behavior;
  });

  transactions.forEach(t => {
    const amount = t.amount;
    const typeId = t.type;
    const behavior = typeBehaviors[typeId] || 'outflow';

    // Sum details
    if (typeId === 'pemasukan') {
      totalIncome += amount;
    } else if (typeId === 'pengeluaran') {
      totalExpense += amount;
    } else if (typeId === 'tabungan') {
      totalSavings += amount;
    } else if (typeId === 'dana darurat') {
      totalEmergency += amount;
    }

    // Net Balance Calc
    if (behavior === 'inflow') {
      totalBalance += amount;
    } else {
      totalBalance -= amount;
    }
  });

  // Render to DOM
  document.getElementById('val-total-balance').textContent = `Rp ${formatRupiah(totalBalance)}`;
  document.getElementById('val-total-income').textContent = `Rp ${formatRupiah(totalIncome)}`;
  document.getElementById('val-total-expense').textContent = `Rp ${formatRupiah(totalExpense)}`;
  document.getElementById('val-total-savings').textContent = `Rp ${formatRupiah(totalSavings)}`;
  document.getElementById('val-total-emergency').textContent = `Rp ${formatRupiah(totalEmergency)}`;

  // Display conditions
  const pctBalance = document.getElementById('pct-total-balance');
  const pctIncome = document.getElementById('pct-total-income');
  const pctExpense = document.getElementById('pct-total-expense');

  // Balance status message
  if (totalBalance > 0) {
    pctBalance.className = 'card-percentage pct-up';
    pctBalance.innerHTML = '<i data-lucide="check-circle-2"></i> <span>Kondisi keuangan sehat</span>';
  } else if (totalBalance < 0) {
    pctBalance.className = 'card-percentage pct-down';
    pctBalance.innerHTML = '<i data-lucide="alert-triangle"></i> <span>Sisa saldo minus! Periksa pengeluaran</span>';
  } else {
    pctBalance.className = 'card-percentage pct-neutral';
    pctBalance.innerHTML = '<i data-lucide="activity"></i> <span>Saldo kosong</span>';
  }

  // Set counts
  const totalCount = transactions.length;
  if (totalCount > 0) {
    const incPct = Math.round((transactions.filter(t => t.type === 'pemasukan').length / totalCount) * 100) || 0;
    const expPct = Math.round((transactions.filter(t => t.type === 'pengeluaran').length / totalCount) * 100) || 0;

    pctIncome.innerHTML = `<i data-lucide="arrow-up-right"></i> <span>${incPct}% dari total aktivitas</span>`;
    pctExpense.innerHTML = `<i data-lucide="arrow-down-right"></i> <span>${expPct}% dari total aktivitas</span>`;
  } else {
    pctIncome.innerHTML = `<i data-lucide="activity"></i> <span>Belum ada transaksi</span>`;
    pctExpense.innerHTML = `<i data-lucide="activity"></i> <span>Belum ada transaksi</span>`;
  }

  lucide.createIcons();
}

// --- RENDER TABLE & SEARCH/FILTER ---
function renderHistoryTable() {
  const tableBody = document.getElementById('transactions-body');
  const emptyState = document.getElementById('table-empty-state');
  const searchVal = document.getElementById('search-tx').value.toLowerCase();
  const filterTypeVal = document.getElementById('filter-type').value;
  const filterCategoryVal = document.getElementById('filter-category').value;
  const filterPaymentVal = document.getElementById('filter-payment').value;
  
  tableBody.innerHTML = '';
  
  const filtered = transactions.filter(t => {
    const matchSearch = t.note.toLowerCase().includes(searchVal);
    const matchType = filterTypeVal === '' || t.type === filterTypeVal;
    const matchCategory = filterCategoryVal === '' || t.category === filterCategoryVal;
    const matchPayment = filterPaymentVal === '' || t.payment === filterPaymentVal;
    return matchSearch && matchType && matchCategory && matchPayment;
  });

  // Sort by date descending
  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

  if (filtered.length === 0) {
    emptyState.style.display = 'flex';
  } else {
    emptyState.style.display = 'none';
    
    filtered.forEach(t => {
      const row = document.createElement('tr');
      row.setAttribute('data-id', t.id);
      
      let badgeClass = 'badge-custom';
      let amountClass = 'amount-custom';
      
      if (t.type === 'pemasukan') {
        badgeClass = 'badge-income';
        amountClass = 'amount-income';
      } else if (t.type === 'pengeluaran') {
        badgeClass = 'badge-expense';
        amountClass = 'amount-expense';
      } else if (t.type === 'tabungan') {
        badgeClass = 'badge-savings';
        amountClass = 'amount-savings';
      } else if (t.type === 'dana darurat') {
        badgeClass = 'badge-emergency';
        amountClass = 'amount-emergency';
      } else {
        const matchingTypeObj = txTypes.find(type => type.id === t.type);
        if (matchingTypeObj) {
          badgeClass = matchingTypeObj.behavior === 'inflow' ? 'badge-income' : 'badge-expense';
          amountClass = matchingTypeObj.behavior === 'inflow' ? 'amount-income' : 'amount-expense';
        }
      }

      const dateFormatted = new Date(t.date).toLocaleDateString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric'
      });

      row.innerHTML = `
        <td>${dateFormatted}</td>
        <td><span class="badge ${badgeClass}">${getTypeLabel(t.type)}</span></td>
        <td>${getCategoryLabel(t.category)}</td>
        <td>${t.note}</td>
        <td><span class="badge badge-payment">${getPaymentLabel(t.payment)}</span></td>
        <td class="amount-cell ${amountClass}">Rp ${formatRupiah(t.amount)}</td>
        <td>
          <div class="action-buttons-cell">
            <button class="btn-action btn-edit" onclick="openEditModal('${t.id}')" title="Edit Transaksi">
              <i data-lucide="pencil"></i>
            </button>
            <button class="btn-action btn-delete" onclick="handleDeleteTransaction('${t.id}')" title="Hapus Transaksi">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </td>
      `;
      tableBody.appendChild(row);
    });
  }
  
  lucide.createIcons();
}

// --- VISUALIZATION (CHART.JS) ---
function initChart() {
  const ctx = document.getElementById('finance-chart').getContext('2d');
  
  // Custom light chart defaults
  Chart.defaults.color = '#475569'; // Slate-600 text
  Chart.defaults.font.family = "'Inter', sans-serif";
  Chart.defaults.font.size = 11;
  
  financeChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: [],
      datasets: [{
        data: [],
        backgroundColor: [
          '#059669', '#dc2626', '#0891b2', '#7c3aed', '#d97706', '#2563eb', '#db2777', '#0d9488', '#65a30d'
        ],
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.7)',
        hoverOffset: 12
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            boxWidth: 12,
            padding: 15,
            usePointStyle: true,
            pointStyle: 'circle'
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return ` Rp ${formatRupiah(context.raw)}`;
            }
          }
        }
      },
      cutout: '65%'
    }
  });
  
  updateChart();
}

function updateChart() {
  const chartCanvas = document.getElementById('finance-chart');
  const chartPlaceholder = document.getElementById('chart-empty-state');
  
  if (transactions.length === 0) {
    chartCanvas.style.display = 'none';
    chartPlaceholder.style.display = 'flex';
    return;
  }
  
  chartCanvas.style.display = 'block';
  chartPlaceholder.style.display = 'none';
  
  let labels = [];
  let dataPoints = [];
  
  const outflowTypes = new Set(txTypes.filter(t => t.behavior === 'outflow').map(t => t.id));
  
  if (activeChartTab === 'category') {
    // Group Outflows by Category
    const categoryTotals = {};
    transactions.forEach(t => {
      if (outflowTypes.has(t.type)) {
        const catLabel = getCategoryLabel(t.category);
        categoryTotals[catLabel] = (categoryTotals[catLabel] || 0) + t.amount;
      }
    });
    
    labels = Object.keys(categoryTotals);
    dataPoints = Object.values(categoryTotals);
    
    financeChartInstance.config.type = 'doughnut';
    financeChartInstance.config.options.cutout = '65%';
    financeChartInstance.config.options.scales = {};
    financeChartInstance.data.datasets[0].backgroundColor = [
      '#dc2626', '#2563eb', '#0891b2', '#7c3aed', '#d97706', '#db2777', '#0d9488', '#65a30d', '#059669'
    ];
  } else if (activeChartTab === 'payment') {
    // Group Outflows by Payment Method
    const paymentTotals = {};
    transactions.forEach(t => {
      if (outflowTypes.has(t.type)) {
        const payLabel = getPaymentLabel(t.payment);
        paymentTotals[payLabel] = (paymentTotals[payLabel] || 0) + t.amount;
      }
    });
    
    labels = Object.keys(paymentTotals);
    dataPoints = Object.values(paymentTotals);
    
    financeChartInstance.config.type = 'doughnut';
    financeChartInstance.config.options.cutout = '65%';
    financeChartInstance.config.options.scales = {};
    financeChartInstance.data.datasets[0].backgroundColor = [
      '#2563eb', '#0d9488', '#d97706', '#7c3aed', '#dc2626', '#65a30d'
    ];
  } else {
    // Group by Type
    const typeTotals = {};
    transactions.forEach(t => {
      const typeLabel = getTypeLabel(t.type);
      typeTotals[typeLabel] = (typeTotals[typeLabel] || 0) + t.amount;
    });
    
    labels = Object.keys(typeTotals);
    dataPoints = Object.values(typeTotals);
    
    financeChartInstance.config.type = 'bar';
    financeChartInstance.config.options.cutout = '0%';
    financeChartInstance.config.options.scales = {
      y: {
        grid: { color: 'rgba(15, 23, 42, 0.06)' },
        ticks: {
          callback: function(value) {
            return value >= 1000000 ? (value/1000000).toFixed(1) + 'jt' : value >= 1000 ? (value/1000).toFixed(0) + 'k' : value;
          }
        }
      },
      x: {
        grid: { display: false }
      }
    };
    
    financeChartInstance.data.datasets[0].backgroundColor = labels.map(label => {
      const cleanLabel = label.toLowerCase();
      if (cleanLabel.includes('pemasukan')) return '#059669';
      if (cleanLabel.includes('pengeluaran')) return '#dc2626';
      if (cleanLabel.includes('tabungan')) return '#0891b2';
      if (cleanLabel.includes('dana darurat')) return '#7c3aed';
      return '#d97706'; // Custom type color
    });
  }

  // Handle empty chart cases (e.g. no outflows yet on category tab)
  if (dataPoints.length === 0) {
    chartCanvas.style.display = 'none';
    chartPlaceholder.style.display = 'flex';
    return;
  }
  
  financeChartInstance.data.labels = labels;
  financeChartInstance.data.datasets[0].data = dataPoints;
  financeChartInstance.update();
}

// --- QUOTES CAROUSEL ---
function setupQuotesSlider() {
  const textEl = document.getElementById('quote-display-text');
  const authorEl = document.getElementById('quote-display-author');
  const dotsContainer = document.getElementById('quote-dots-container');
  
  dotsContainer.innerHTML = '';
  FINANCE_QUOTES.forEach((_, idx) => {
    const dot = document.createElement('span');
    dot.className = `quote-dot ${idx === currentQuoteIndex ? 'active' : ''}`;
    dot.addEventListener('click', () => {
      switchQuote(idx);
    });
    dotsContainer.appendChild(dot);
  });

  function switchQuote(index) {
    clearInterval(quoteTimer);
    
    textEl.style.opacity = 0;
    authorEl.style.opacity = 0;
    
    setTimeout(() => {
      currentQuoteIndex = index;
      textEl.textContent = `"${FINANCE_QUOTES[currentQuoteIndex].text}"`;
      authorEl.textContent = FINANCE_QUOTES[currentQuoteIndex].author;
      
      const dots = dotsContainer.querySelectorAll('.quote-dot');
      dots.forEach((dot, idx) => {
        dot.className = `quote-dot ${idx === currentQuoteIndex ? 'active' : ''}`;
      });
      
      textEl.style.opacity = 1;
      authorEl.style.opacity = 1;
      
      startTimer();
    }, 500);
  }

  function startTimer() {
    quoteTimer = setInterval(() => {
      let nextIdx = (currentQuoteIndex + 1) % FINANCE_QUOTES.length;
      switchQuote(nextIdx);
    }, 10000);
  }
  
  textEl.textContent = `"${FINANCE_QUOTES[currentQuoteIndex].text}"`;
  authorEl.textContent = FINANCE_QUOTES[currentQuoteIndex].author;
  startTimer();
}

// --- NOTIFICATION BUBBLES ---
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let iconName = 'info';
  if (type === 'success') iconName = 'check-circle';
  if (type === 'error') iconName = 'x-circle';
  
  toast.innerHTML = `
    <div class="toast-icon"><i data-lucide="${iconName}"></i></div>
    <div class="toast-message">${message}</div>
  `;
  
  container.appendChild(toast);
  lucide.createIcons();
  
  requestAnimationFrame(() => {
    toast.classList.add('show');
  });
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 4000);
}

// --- EVENT REGISTER WORKFLOW ---
function registerEventListeners() {
  // Input Nominal Masking
  const amountInput = document.getElementById('tx-amount');
  amountInput.addEventListener('input', (e) => {
    e.target.value = formatRupiah(e.target.value);
  });

  const editAmountInput = document.getElementById('edit-tx-amount');
  editAmountInput.addEventListener('input', (e) => {
    e.target.value = formatRupiah(e.target.value);
  });

  // 1. TAMBAH TRANSAKSI SUBMISSION
  const txForm = document.getElementById('transaction-form');
  txForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const type = document.getElementById('tx-type').value;
    const category = document.getElementById('tx-category').value;
    const payment = document.getElementById('tx-payment').value;
    const rawAmount = document.getElementById('tx-amount').value;
    const date = document.getElementById('tx-date').value;
    const note = document.getElementById('tx-note').value;
    
    const amount = parseRupiah(rawAmount);
    if (amount <= 0) {
      showToast('Nominal jumlah harus lebih dari 0', 'error');
      return;
    }

    const newTx = {
      id: 'tx_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      type,
      category,
      payment,
      amount,
      date,
      note
    };

    transactions.push(newTx);
    saveData();
    updateDashboard();
    renderHistoryTable();
    updateChart();
    
    txForm.reset();
    document.getElementById('tx-date').valueAsDate = new Date();
    showToast('Transaksi berhasil ditambahkan!', 'success');
  });

  // 2. MODAL MANAGERS: CUSTOM TYPE
  const btnAddType = document.getElementById('btn-add-type');
  const modalType = document.getElementById('modal-type-overlay');
  const modalTypeClose = document.getElementById('modal-type-close');
  const modalTypeCancel = document.getElementById('modal-type-btn-cancel');
  const modalTypeSave = document.getElementById('modal-type-btn-save');
  const newTypeNameInput = document.getElementById('new-type-name');

  const openTypeModal = () => {
    newTypeNameInput.value = '';
    modalType.classList.add('active');
    newTypeNameInput.focus();
  };
  const closeTypeModal = () => modalType.classList.remove('active');
  
  btnAddType.addEventListener('click', openTypeModal);
  modalTypeClose.addEventListener('click', closeTypeModal);
  modalTypeCancel.addEventListener('click', closeTypeModal);
  
  modalTypeSave.addEventListener('click', () => {
    const typeNameRaw = newTypeNameInput.value.trim();
    if (!typeNameRaw) {
      showToast('Nama tipe tidak boleh kosong', 'error');
      return;
    }
    
    // Auto emoji if not provided
    let typeName = typeNameRaw;
    if (!hasEmojiAtStart(typeName)) {
      const behavior = document.querySelector('input[name="new-type-behavior"]:checked').value;
      const emoji = behavior === 'inflow' ? '📥 ' : '📤 ';
      typeName = emoji + typeName;
    }

    const id = typeNameRaw.toLowerCase().replace(/[^a-z0-9]/g, '_');
    
    if (txTypes.some(t => t.id === id)) {
      showToast('Tipe ini sudah tersedia', 'error');
      return;
    }

    const behavior = document.querySelector('input[name="new-type-behavior"]:checked').value;
    
    txTypes.push({ id, name: typeName, behavior });
    saveData();
    populateDropdowns();
    closeTypeModal();
    showToast(`Tipe "${typeName}" berhasil dibuat!`, 'success');
  });

  // 3. MODAL MANAGERS: CUSTOM CATEGORY
  const btnAddCategory = document.getElementById('btn-add-category');
  const modalCategory = document.getElementById('modal-category-overlay');
  const modalCategoryClose = document.getElementById('modal-category-close');
  const modalCategoryCancel = document.getElementById('modal-category-btn-cancel');
  const modalCategorySave = document.getElementById('modal-category-btn-save');
  const newCategoryNameInput = document.getElementById('new-category-name');

  const openCategoryModal = () => {
    newCategoryNameInput.value = '';
    modalCategory.classList.add('active');
    newCategoryNameInput.focus();
  };
  const closeCategoryModal = () => modalCategory.classList.remove('active');
  
  btnAddCategory.addEventListener('click', openCategoryModal);
  modalCategoryClose.addEventListener('click', closeCategoryModal);
  modalCategoryCancel.addEventListener('click', closeCategoryModal);
  
  modalCategorySave.addEventListener('click', () => {
    let catName = newCategoryNameInput.value.trim();
    if (!catName) {
      showToast('Nama kategori tidak boleh kosong', 'error');
      return;
    }

    // Auto prepend default emoji if missing
    if (!hasEmojiAtStart(catName)) {
      catName = '🏷️ ' + catName;
    }
    
    const id = catName.toLowerCase();
    if (categories.includes(id)) {
      showToast('Kategori ini sudah tersedia', 'error');
      return;
    }
    
    categories.push(id);
    saveData();
    populateDropdowns();
    closeCategoryModal();
    showToast(`Kategori "${catName}" berhasil dibuat!`, 'success');
  });

  // 4. MODAL MANAGERS: CUSTOM PAYMENT METHOD
  const btnAddPayment = document.getElementById('btn-add-payment');
  const modalPayment = document.getElementById('modal-payment-overlay');
  const modalPaymentClose = document.getElementById('modal-payment-close');
  const modalPaymentCancel = document.getElementById('modal-payment-btn-cancel');
  const modalPaymentSave = document.getElementById('modal-payment-btn-save');
  const newPaymentNameInput = document.getElementById('new-payment-name');

  const openPaymentModal = () => {
    newPaymentNameInput.value = '';
    modalPayment.classList.add('active');
    newPaymentNameInput.focus();
  };
  const closePaymentModal = () => modalPayment.classList.remove('active');

  btnAddPayment.addEventListener('click', openPaymentModal);
  modalPaymentClose.addEventListener('click', closePaymentModal);
  modalPaymentCancel.addEventListener('click', closePaymentModal);

  modalPaymentSave.addEventListener('click', () => {
    let payName = newPaymentNameInput.value.trim();
    if (!payName) {
      showToast('Nama metode pembayaran tidak boleh kosong', 'error');
      return;
    }

    if (!hasEmojiAtStart(payName)) {
      payName = '💳 ' + payName;
    }

    const id = payName.toLowerCase();
    if (paymentMethods.includes(id)) {
      showToast('Metode pembayaran ini sudah tersedia', 'error');
      return;
    }

    paymentMethods.push(id);
    saveData();
    populateDropdowns();
    closePaymentModal();
    showToast(`Metode pembayaran "${payName}" berhasil dibuat!`, 'success');
  });

  // 5. CHART TAB NAVIGATION
  const tabCategory = document.getElementById('tab-chart-category');
  const tabType = document.getElementById('tab-chart-type');
  const tabPayment = document.getElementById('tab-chart-payment');
  
  const resetTabs = () => {
    tabCategory.classList.remove('active');
    tabType.classList.remove('active');
    tabPayment.classList.remove('active');
  };

  tabCategory.addEventListener('click', () => {
    resetTabs();
    tabCategory.classList.add('active');
    activeChartTab = 'category';
    updateChart();
  });
  
  tabType.addEventListener('click', () => {
    resetTabs();
    tabType.classList.add('active');
    activeChartTab = 'type';
    updateChart();
  });

  tabPayment.addEventListener('click', () => {
    resetTabs();
    tabPayment.classList.add('active');
    activeChartTab = 'payment';
    updateChart();
  });

  // 6. SEARCH & FILTERS
  document.getElementById('search-tx').addEventListener('input', renderHistoryTable);
  document.getElementById('filter-type').addEventListener('change', renderHistoryTable);
  document.getElementById('filter-category').addEventListener('change', renderHistoryTable);
  document.getElementById('filter-payment').addEventListener('change', renderHistoryTable);

  // 7. EXCEL DOWNLOAD TRIGGER
  document.getElementById('btn-export-excel').addEventListener('click', handleExcelDownload);

  // 8. BACKUP JSON TRIGGER
  const btnBackupJson = document.getElementById('btn-backup-json');
  const modalBackup = document.getElementById('modal-backup-overlay');
  const modalBackupClose = document.getElementById('modal-backup-close');
  const modalBackupBtnClose = document.getElementById('modal-backup-btn-close');
  const btnDownloadJsonFile = document.getElementById('btn-download-json-file');
  const importJsonFile = document.getElementById('import-json-file');

  btnBackupJson.addEventListener('click', () => {
    modalBackup.classList.add('active');
  });
  
  const closeBackupModal = () => modalBackup.classList.remove('active');
  modalBackupClose.addEventListener('click', closeBackupModal);
  modalBackupBtnClose.addEventListener('click', closeBackupModal);
  
  // Download JSON
  btnDownloadJsonFile.addEventListener('click', () => {
    const backupObj = {
      transactions,
      categories,
      txTypes,
      paymentMethods,
      version: '1.1.0',
      timestamp: Date.now()
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObj));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `RichGoals_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('File backup JSON berhasil diunduh!', 'success');
  });
  
  // Import JSON
  importJsonFile.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(evt) {
      try {
        const data = JSON.parse(evt.target.result);
        if (data.transactions && data.categories && data.txTypes) {
          transactions = data.transactions;
          categories = data.categories;
          txTypes = data.txTypes;
          paymentMethods = data.paymentMethods || [...DEFAULT_PAYMENTS];
          
          saveData();
          populateDropdowns();
          updateDashboard();
          renderHistoryTable();
          updateChart();
          
          closeBackupModal();
          showToast('Data berhasil dipulihkan!', 'success');
        } else {
          showToast('Format file JSON tidak valid', 'error');
        }
      } catch (err) {
        showToast('Gagal membaca file JSON', 'error');
      }
    };
    reader.readAsText(file);
  });

  // 9. EDIT TRANSACTION HANDLER SUBMIT
  const modalEdit = document.getElementById('modal-edit-overlay');
  const modalEditClose = document.getElementById('modal-edit-close');
  const modalEditCancel = document.getElementById('modal-edit-btn-cancel');
  const modalEditSave = document.getElementById('modal-edit-btn-save');

  const closeEditModal = () => modalEdit.classList.remove('active');
  modalEditClose.addEventListener('click', closeEditModal);
  modalEditCancel.addEventListener('click', closeEditModal);

  modalEditSave.addEventListener('click', () => {
    const id = document.getElementById('edit-tx-id').value;
    const type = document.getElementById('edit-tx-type').value;
    const category = document.getElementById('edit-tx-category').value;
    const payment = document.getElementById('edit-tx-payment').value;
    const rawAmount = document.getElementById('edit-tx-amount').value;
    const date = document.getElementById('edit-tx-date').value;
    const note = document.getElementById('edit-tx-note').value;

    const amount = parseRupiah(rawAmount);
    if (amount <= 0) {
      showToast('Nominal jumlah harus lebih dari 0', 'error');
      return;
    }

    const txIdx = transactions.findIndex(t => t.id === id);
    if (txIdx !== -1) {
      transactions[txIdx] = {
        ...transactions[txIdx],
        type,
        category,
        payment,
        amount,
        date,
        note
      };
      
      saveData();
      updateDashboard();
      renderHistoryTable();
      updateChart();
      closeEditModal();
      showToast('Transaksi berhasil diperbarui!', 'success');
    } else {
      showToast('Transaksi tidak ditemukan', 'error');
    }
  });
}

// --- OPEN EDIT MODAL GLOBALLY ---
window.openEditModal = function(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) {
    showToast('Transaksi tidak ditemukan', 'error');
    return;
  }

  document.getElementById('edit-tx-id').value = tx.id;
  document.getElementById('edit-tx-type').value = tx.type;
  document.getElementById('edit-tx-category').value = tx.category;
  document.getElementById('edit-tx-payment').value = tx.payment || 'cash';
  document.getElementById('edit-tx-amount').value = formatRupiah(tx.amount);
  document.getElementById('edit-tx-date').value = tx.date;
  document.getElementById('edit-tx-note').value = tx.note;

  document.getElementById('modal-edit-overlay').classList.add('active');
};

// --- DELETE TRANSACTION GLOBALLY ---
window.handleDeleteTransaction = function(id) {
  if (confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
    transactions = transactions.filter(t => t.id !== id);
    saveData();
    updateDashboard();
    renderHistoryTable();
    updateChart();
    showToast('Transaksi berhasil dihapus', 'info');
  }
};

// --- EXCEL SHEET GENERATOR & EXPORT ---
function handleExcelDownload() {
  if (transactions.length === 0) {
    showToast('Tidak ada transaksi untuk diunduh', 'error');
    return;
  }

  const excelRows = transactions.map((t, idx) => {
    return {
      'No': idx + 1,
      'Tanggal': t.date,
      'Tipe Transaksi': getTypeLabel(t.type),
      'Kategori': getCategoryLabel(t.category),
      'Keterangan / Catatan': t.note,
      'Metode Pembayaran': getPaymentLabel(t.payment || 'cash'),
      'Jumlah Nominal': t.amount
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(excelRows);

  worksheet['!cols'] = [
    { wch: 6 },   // No
    { wch: 14 },  // Tanggal
    { wch: 22 },  // Tipe
    { wch: 22 },  // Kategori
    { wch: 35 },  // Catatan
    { wch: 20 },  // Pembayaran
    { wch: 20 }   // Nominal
  ];

  const range = XLSX.utils.decode_range(worksheet['!ref']);
  for (let r = range.s.r + 1; r <= range.e.r; ++r) {
    const cellRef = XLSX.utils.encode_cell({ r: r, c: 6 }); // 7th column (0-indexed 6)
    if (worksheet[cellRef]) {
      worksheet[cellRef].t = 'n';
      worksheet[cellRef].z = '"Rp"#,##0';
    }
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'RichGoals Keuangan');

  const dateSuffix = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `RichGoals_Laporan_Keuangan_${dateSuffix}.xlsx`);
  
  showToast('Laporan Excel berhasil diunduh!', 'success');
}

// --- UTILITY HELPERS ---
function capitalizeFirstLetter(string) {
  if (!string) return '';
  return string.charAt(0).toUpperCase() + string.slice(1);
}
