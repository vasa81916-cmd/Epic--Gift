(() => {
  const STORAGE_KEY = 'epic_gift_full_v1';
  const ADMIN_CODE = 'burmalbba';

  const makeSvg = (emoji, c1, c2) =>
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="120" height="120" rx="24" fill="url(#g)"/><text x="50%" y="58%" font-size="52" text-anchor="middle" dominant-baseline="middle">${emoji}</text></svg>`
    );

  const defaultState = {
    balance: 1000,
    name: 'Player',
    avatar: '',
    isAdmin: false,
    cases: [
      { id: 1, name: 'Neon Box', price: 100, img: makeSvg('📦', '#0284c7', '#4f46e5') },
      { id: 2, name: 'Royal Vault', price: 250, img: makeSvg('👑', '#7c3aed', '#db2777') }
    ],
    gifts: [
      { id: 101, name: 'Cyber Star', price: 90, img: makeSvg('⭐', '#0ea5e9', '#2563eb') },
      { id: 102, name: 'Diamond Gem', price: 220, img: makeSvg('💎', '#06b6d4', '#8b5cf6') },
      { id: 103, name: 'Golden Crown', price: 450, img: makeSvg('👑', '#f59e0b', '#ea580c') }
    ],
    inventory: []
  };

  let state = loadState();
  let tempCaseImg = makeSvg('🎁', '#2563eb', '#7c3aed');
  let tempGiftImg = makeSvg('✨', '#06b6d4', '#3b82f6');
  let tapCount = 0;
  let tapTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      return { ...structuredClone(defaultState), ...JSON.parse(raw) };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      alert('Память браузера заполнена — попробуй выбрать картинку меньшего размера.');
    }
    renderAll();
  }

  function formatStars(n) {
    return `${Number(n).toLocaleString('ru-RU')} ⭐`;
  }

  function renderHeader() {
    document.getElementById('balanceDisplay').textContent = formatStars(state.balance);
    document.getElementById('userName').textContent = state.name || 'Player';
    document.getElementById('nameInput').value = state.name || '';

    const imgEl = document.getElementById('avatarImg');
    const fbEl = document.getElementById('avatarFallback');
    if (state.avatar) {
      imgEl.src = state.avatar;
      imgEl.classList.remove('hidden');
      fbEl.classList.add('hidden');
    } else {
      imgEl.classList.add('hidden');
      fbEl.classList.remove('hidden');
      fbEl.textContent = (state.name || 'EG').slice(0, 2).toUpperCase();
    }

    document.getElementById('adminCard').classList.toggle('hidden', !state.isAdmin);
  }

  function renderCases() {
    const grid = document.getElementById('casesGrid');
    grid.innerHTML = state.cases
      .map(
        (c) => `
        <div class="tile">
          <img src="${c.img}" alt="${c.name}" />
          <div class="tile-name">${c.name}</div>
          <div class="tile-price">${formatStars(c.price)}</div>
          <button class="btn-primary" data-open-case="${c.id}">Открыть</button>
        </div>
      `
      )
      .join('');

    grid.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-open-case'));
        const box = state.cases.find((x) => x.id === id);
        if (!box) return;
        if (state.balance < box.price) {
          alert('Недостаточно звёзд для открытия этого кейса!');
          return;
        }
        if (!state.gifts.length) {
          alert('В дропе пока нет предметов!');
          return;
        }
        state.balance -= box.price;
        const winner = state.gifts[Math.floor(Math.random() * state.gifts.length)];
        renderHeader();

        window.EpicGames.runCaseRoulette({
          gifts: state.gifts,
          winner,
          onFinish: (item) => {
            state.inventory.unshift({ ...item, uid: Date.now() + Math.random() });
            saveState();
          }
        });
      });
    });
  }

  function renderInventory() {
    const grid = document.getElementById('inventoryGrid');
    const count = document.getElementById('invCount');
    count.textContent = `${state.inventory.length} шт.`;

    if (!state.inventory.length) {
      grid.innerHTML = '<div class="muted" style="grid-column:1/-1;">Инвентарь пока пуст — открой кейс!</div>';
      return;
    }

    grid.innerHTML = state.inventory
      .map(
        (item, idx) => `
        <div class="tile">
          <img src="${item.img}" alt="${item.name}" />
          <div class="tile-name">${item.name}</div>
          <div class="tile-price">${formatStars(item.price)}</div>
          <button class="btn-secondary" data-sell-idx="${idx}">Продать</button>
        </div>
      `
      )
      .join('');

    grid.querySelectorAll('[data-sell-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-sell-idx'));
        const item = state.inventory[idx];
        if (!item) return;
        state.balance += Number(item.price) || 0;
        state.inventory.splice(idx, 1);
        saveState();
      });
    });
  }

  function renderAll() {
    renderHeader();
    renderCases();
    renderInventory();
  }

  function readFileAsDataUrl(file, cb) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(reader.result);
    reader.readAsDataURL(file);
  }

  // Навигация между вкладками
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${target}`).classList.add('active');
    });
  });

  // Скрытый вход в админку: 10 тапов по аватарке -> код burmalbba
  document.getElementById('avatarTap').addEventListener('click', () => {
    tapCount += 1;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => {
      tapCount = 0;
    }, 2200);

    if (tapCount >= 10) {
      tapCount = 0;
      const code = prompt('Введите код доступа:');
      if (code === ADMIN_CODE) {
        state.isAdmin = true;
        saveState();
        document.querySelector('[data-tab="profile"]').click();
        alert('Режим администратора активирован!');
      } else if (code !== null) {
        alert('Неверный код.');
      }
    }
  });

  // Профиль и загрузка фото
  document.getElementById('avatarFileInput').addEventListener('change', (e) => {
    readFileAsDataUrl(e.target.files[0], (dataUrl) => {
      state.avatar = dataUrl;
      saveState();
    });
  });

  document.getElementById('saveProfileBtn').addEventListener('click', () => {
    const nextName = document.getElementById('nameInput').value.trim();
    if (nextName) state.name = nextName;
    saveState();
    alert('Профиль сохранён!');
  });

  document.getElementById('claimBonusBtn').addEventListener('click', () => {
    state.balance += 500;
    saveState();
  });

  // Админка: создание кейсов, предметов и выдача звёзд
  document.getElementById('caseImgInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    document.getElementById('caseImgLabel').textContent = `Выбрано: ${file.name}`;
    readFileAsDataUrl(file, (url) => {
      tempCaseImg = url;
    });
  });

  document.getElementById('giftImgInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    document.getElementById('giftImgLabel').textContent = `Выбрано: ${file.name}`;
    readFileAsDataUrl(file, (url) => {
      tempGiftImg = url;
    });
  });

  document.getElementById('addCaseBtn').addEventListener('click', () => {
    const name = document.getElementById('caseNameInput').value.trim();
    const price = Number(document.getElementById('casePriceInput').value);
    if (!name || price <= 0) {
      alert('Укажи название и цену кейса больше 0!');
      return;
    }
    state.cases.push({ id: Date.now(), name, price, img: tempCaseImg });
    document.getElementById('caseNameInput').value = '';
    document.getElementById('casePriceInput').value = '';
    document.getElementById('caseImgLabel').textContent = 'Фото кейса из галереи';
    saveState();
    alert('Новый кейс добавлен!');
  });

  document.getElementById('addGiftBtn').addEventListener('click', () => {
    const name = document.getElementById('giftNameInput').value.trim();
    const price = Number(document.getElementById('giftPriceInput').value);
    if (!name || price <= 0) {
      alert('Укажи название и цену предмета больше 0!');
      return;
    }
    state.gifts.push({ id: Date.now(), name, price, img: tempGiftImg });
    document.getElementById('giftNameInput').value = '';
    document.getElementById('giftPriceInput').value = '';
    document.getElementById('giftImgLabel').textContent = 'Фото подарка из галереи';
    saveState();
    alert('Новый предмет добавлен в дроп!');
  });

  document.getElementById('giveStarsBtn').addEventListener('click', () => {
    const amount = Number(document.getElementById('adminStarsInput').value);
    if (!amount) return;
    state.balance += amount;
    document.getElementById('adminStarsInput').value = '';
    saveState();
  });

  // Подключаем игры с физикой к балансу сайта
  window.EpicGames.initPhysicsGames({
    getBalance: () => state.balance,
    spendBalance: (cost) => {
      state.balance = Math.max(0, state.balance - cost);
      renderHeader();
    },
    rewardStars: (stars) => {
      state.balance += stars;
      saveState();
    }
  });

  renderAll();
})();
