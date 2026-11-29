window.EpicGames = (() => {
  let dropTimer = null;
  let dropFrame = null;
  let drops = [];
  let dropScore = 0;
  let catcherX = 120;

  function runCaseRoulette({ gifts, winner, onFinish }) {
    const stage = document.getElementById('rouletteStage');
    const track = document.getElementById('rouletteTrack');
    const status = document.getElementById('rouletteStatus');
    const banner = document.getElementById('winBanner');

    stage.classList.remove('hidden');
    banner.classList.add('hidden');
    status.textContent = 'Крутим...';

    const pool = gifts.length ? gifts : [winner];
    const items = [];
    const targetIndex = 24;

    for (let i = 0; i < 32; i++) {
      items.push(i === targetIndex ? winner : pool[i % pool.length]);
    }

    track.innerHTML = items.map((item, idx) => `
      <div class="r-slot" data-idx="${idx}">
        <img src="${item.img}" alt="${item.name}" />
        <div class="r-title">${item.name}</div>
      </div>
    `).join('');

    track.scrollLeft = 0;

    const slotWidth = 106;
    const centerOffset = Math.max(0, (track.clientWidth - 96) / 2);
    const finalScroll = Math.max(0, targetIndex * slotWidth - centerOffset);

    const startTime = performance.now();
    const duration = 2400;

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      // Плавное замедление (easeOutQuart) с физикой инерции
      const eased = 1 - Math.pow(1 - progress, 4);
      track.scrollLeft = finalScroll * eased;

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        const winEl = track.querySelector(`[data-idx="${targetIndex}"]`);
        if (winEl) winEl.classList.add('winner');
        status.textContent = 'Готово';
        banner.classList.remove('hidden');
        banner.textContent = `Выпало: ${winner.name} (${winner.price} ⭐)`;
        if (typeof onFinish === 'function') onFinish(winner);
      }
    }

    requestAnimationFrame(step);
  }

  function initPhysicsGames({ getBalance, spendBalance, rewardStars }) {
    const arena = document.getElementById('physicsArena');
    const catcher = document.getElementById('catcher');
    const hud = document.getElementById('arenaScore');
    const startBtn = document.getElementById('startDropBtn');

    function moveCatcher(clientX) {
      const rect = arena.getBoundingClientRect();
      const half = catcher.offsetWidth / 2;
      let nextX = clientX - rect.left - half;
      nextX = Math.max(6, Math.min(rect.width - catcher.offsetWidth - 6, nextX));
      catcherX = nextX;
      catcher.style.left = `${catcherX}px`;
      catcher.style.transform = 'none';
    }

    arena.addEventListener('pointermove', (e) => {
      if (e.buttons || e.pointerType === 'touch') moveCatcher(e.clientX);
    });
    arena.addEventListener('pointerdown', (e) => moveCatcher(e.clientX));

    startBtn.addEventListener('click', () => {
      if (dropFrame) return;
      if (getBalance() < 50) {
        alert('Нужно минимум 50 ⭐ для запуска игры!');
        return;
      }
      spendBalance(50);
      dropScore = 0;
      drops = [];
      arena.querySelectorAll('.falling-star').forEach((el) => el.remove());

      catcherX = Math.max(6, (arena.clientWidth - catcher.offsetWidth) / 2);
      catcher.style.left = `${catcherX}px`;
      catcher.style.transform = 'none';

      let secondsLeft = 15;
      hud.textContent = `Счёт: 0 | Время: ${secondsLeft}с`;

      let lastSpawn = 0;
      let lastTime = performance.now();

      dropTimer = setInterval(() => {
        secondsLeft -= 1;
        hud.textContent = `Счёт: ${dropScore} | Время: ${Math.max(0, secondsLeft)}с`;
        if (secondsLeft <= 0) {
          clearInterval(dropTimer);
          cancelAnimationFrame(dropFrame);
          dropFrame = null;
          drops.forEach((d) => d.el.remove());
          drops = [];
          const earned = dropScore * 15;
          rewardStars(earned);
          hud.textContent = `Финиш! +${earned} ⭐`;
        }
      }, 1000);

      function loop(now) {
        const dt = Math.min(0.032, (now - lastTime) / 1000);
        lastTime = now;

        if (now - lastSpawn > 520) {
          lastSpawn = now;
          const el = document.createElement('div');
          el.className = 'falling-star';
          const isGift = Math.random() > 0.72;
          el.textContent = isGift ? '🎁' : '⭐';
          const x = Math.random() * Math.max(20, arena.clientWidth - 36);
          el.style.left = `${x}px`;
          el.style.top = '-24px';
          arena.appendChild(el);
          drops.push({
            el,
            x,
            y: -24,
            vy: 95 + Math.random() * 65,
            gravity: 260,
            bounced: false,
            value: isGift ? 3 : 1
          });
        }

        const floorY = arena.clientHeight - 44;
        const cRect = {
          left: catcherX,
          right: catcherX + catcher.offsetWidth,
          top: arena.clientHeight - 46,
          bottom: arena.clientHeight - 8
        };

        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.vy += d.gravity * dt;
          d.y += d.vy * dt;

          // Лёгкий отскок от пола с потерей энергии
          if (d.y >= floorY && !d.bounced) {
            d.y = floorY;
            d.vy = -d.vy * 0.42;
            d.bounced = true;
          }

          d.el.style.top = `${d.y}px`;

          const hitX = d.x + 20 >= cRect.left && d.x <= cRect.right;
          const hitY = d.y + 22 >= cRect.top && d.y <= cRect.bottom;

          if (hitX && hitY) {
            dropScore += d.value;
            hud.textContent = `Счёт: ${dropScore} | Время: ${Math.max(0, secondsLeft)}с`;
            d.el.remove();
            drops.splice(i, 1);
            continue;
          }

          if (d.y > arena.clientHeight + 20) {
            d.el.remove();
            drops.splice(i, 1);
          }
        }

        if (secondsLeft > 0) {
          dropFrame = requestAnimationFrame(loop);
        }
      }

      dropFrame = requestAnimationFrame(loop);
    });

    // Вторая игра: кубик с физикой отскока от стенок
    const diceArena = document.getElementById('diceArena');
    const die = document.getElementById('bouncingDie');
    const rollBtn = document.getElementById('rollDiceBtn');
    const diceRes = document.getElementById('diceResult');
    let diceBusy = false;

    rollBtn.addEventListener('click', () => {
      if (diceBusy) return;
      if (getBalance() < 100) {
        alert('Нужно минимум 100 ⭐ для броска!');
        return;
      }
      spendBalance(100);
      diceBusy = true;

      const faces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
      let x = 20;
      let y = 20;
      let vx = (Math.random() > 0.5 ? 1 : -1) * (240 + Math.random() * 140);
      let vy = 120 + Math.random() * 120;
      const gravity = 520;
      const maxX = Math.max(10, diceArena.clientWidth - 48);
      const maxY = Math.max(10, diceArena.clientHeight - 48);

      let last = performance.now();
      const start = last;

      function stepDie(now) {
        const dt = Math.min(0.03, (now - last) / 1000);
        last = now;

        vy += gravity * dt;
        x += vx * dt;
        y += vy * dt;

        if (x <= 4) { x = 4; vx = Math.abs(vx) * 0.85; }
        if (x >= maxX) { x = maxX; vx = -Math.abs(vx) * 0.85; }
        if (y <= 4) { y = 4; vy = Math.abs(vy) * 0.85; }
        if (y >= maxY) { y = maxY; vy = -Math.abs(vy) * 0.72; }

        die.style.left = `${x}px`;
        die.style.top = `${y}px`;
        die.textContent = faces[Math.floor(Math.random() * faces.length)];

        if (now - start < 1500) {
          requestAnimationFrame(stepDie);
        } else {
          const roll = Math.floor(Math.random() * 6) + 1;
          die.textContent = faces[roll - 1];
          const winMap = [0, 40, 80, 120, 180, 300];
          const prize = winMap[roll - 1];
          if (prize > 0) rewardStars(prize);
          diceRes.textContent = prize > 0
            ? `Выпало ${roll}! Награда: +${prize} ⭐`
            : `Выпало ${roll} — без выигрыша, попробуй ещё раз!`;
          diceBusy = false;
        }
      }

      requestAnimationFrame(stepDie);
    });
  }

  return { runCaseRoulette, initPhysicsGames };
})();
