
(() => {
  const STORAGE_KEY = 'calorieHistory';

  const TIPS = {
    deficit: {
      short: [
        "Proteína 1.6–2.2 g/kg",
        "Déficit moderado: -300 a -500 kcal",
        "Prioriza vegetales y control de azúcares"
      ],
      full: [
        "ALIMENTACIÓN: Mantén 1.6–2.2 g/kg proteína, prioriza carbohidratos complejos y verduras. Evita azúcares líquidos.",
        "ENTRENAMIENTO: Entrena fuerza 3x/sem mínimo con progresión. Añade cardio moderado 2x/sem.",
        "MENTALIDAD: Sé paciente; objetivo sostenible > resultado rápido. Monitorea fuerza y energía."
      ]
    },
    maintenance: {
      short: [
        "Calorías para mantener peso",
        "Pequeñas variaciones +/- 100 kcal",
        "Varía entrenamiento para evitar estancamiento"
      ],
      full: [
        "ALIMENTACIÓN: Balance de macros, escucha cómo respondes en energía y sueño.",
        "ENTRENAMIENTO: Mezcla fuerza + cardio y prioriza recuperación.",
        "MENTALIDAD: Usa mantenimiento para consolidar hábitos antes de cambiar objetivo."
      ]
    },
    surplus: {
      short: [
        "+250–500 kcal enfocados en proteína",
        "Entrena fuerza progresiva",
        "Aumenta carbohidratos alrededor del entrenamiento"
      ],
      full: [
        "ALIMENTACIÓN: Añade calorías de calidad (+250–500 kcal), proteína en cada comida para síntesis muscular.",
        "ENTRENAMIENTO: Foco en fuerza (6–12 repeticiones, progresión semanal), prioriza días pesados.",
        "MENTALIDAD: Espera ganancias lentas y constantes; usa fotos y fuerza como métrica."
      ]
    }
  };

  const MOTIV_MSG = [
    "Hoy es un buen día para avanzar un 1% más 🌱",
    "El cambio es hoy y depende de vos",
    "Tu constancia define tu progreso — sigue así 💪",
    "Un día a la vez; estás construyendo hábitos."
  ];

  //hisorial
  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error("Error leyendo historial:", e);
      return [];
    }
  }
  function saveHistory(arr) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(arr || []));
  }

  function formatDate(ts) {
    const d = new Date(ts);
    return d.toLocaleString();
  }

  function calcBMR({ sex, weight, height, age }) {
    const base = (10 * weight) + (6.25 * height) - (5 * age);
    return (sex === 'male') ? base + 5 : base - 161;
  }
  function calcTDEE({ sex, weight, height, age, activity }) {
    const bmr = calcBMR({ sex, weight, height, age });
    return Math.round(bmr * activity);
  }

  // Rango por objetivo
  function rangeFor(tdee, goal) {
    if (goal === 'deficit') {
      const low = Math.round(tdee - 500);
      const high = Math.round(tdee - 250);
      return [
        {name: 'Déficit ligero', kcal: Math.round((tdee - 250)), note: 'Pequeño déficit, adecuado para principiantes.'},
        {name: 'Déficit moderado', kcal: Math.round((tdee - 350)), note: 'Buen balance entre pérdida y mantenimiento de fuerza.'},
        {name: 'Déficit agresivo', kcal: Math.round((tdee - 500)), note: 'Rápido, requiere seguimiento y energía.'},
        {name: 'Déficit extremo', kcal: Math.round((tdee - 700)), note: 'Solo para casos específicos y supervisión.'}
      ];
    }
    if (goal === 'surplus') {
      return [
        {name: 'Volumen ligero', kcal: Math.round((tdee + 150)), note: 'Aumenta calorías de forma controlada.'},
        {name: 'Volumen moderado', kcal: Math.round((tdee + 300)), note: 'Buena para ganancia de músculo con menos grasa.'},
        {name: 'Volumen agresivo', kcal: Math.round((tdee + 450)), note: 'Mayor ganancia, más grasa acompañante.'},
        {name: 'Volumen extremo', kcal: Math.round((tdee + 650)), note: 'Solo si tu meta es máxima ganancia rápida.'}
      ];
    }
    // maintenance
    return [
      {name: 'Mantenimiento bajo', kcal: Math.round((tdee - 100)), note: 'Ligera variación si quieres ajustar lentamente.'},
      {name: 'Mantenimiento exacto', kcal: Math.round(tdee), note: 'Mantén si estás contento con fuerza y composición.'},
      {name: 'Mantenimiento alto', kcal: Math.round((tdee + 100)), note: 'Más energía para entrenamientos intensos.'},
      {name: 'Mantenimiento activo', kcal: Math.round((tdee + 200)), note: 'Si aumentas volumen de entrenamiento.'}
    ];
  }

  /* ---------- INDEX  LOGIC ---------- */
  if (document.getElementById('index-page')) {
    const ageEl = document.getElementById('age');
    const sexEl = document.getElementById('sex');
    const weightEl = document.getElementById('weight');
    const heightEl = document.getElementById('height');
    const activityEl = document.getElementById('activity');
    const goalEl = document.getElementById('goal');
    const calcBtn = document.getElementById('calculateBtn');

    const resultSection = document.getElementById('resultSection');
    const tdeeEl = document.getElementById('tdee');
    const rangeEl = document.getElementById('range');
    const goalLabel = document.getElementById('goalLabel');
    const tipsContainer = document.getElementById('tipsContainer');
    const motivMsg = document.getElementById('motivMsg');
    const levels = document.getElementById('levels');

    const viewHistoryBtn = document.getElementById('viewHistoryBtn');
    const historySection = document.getElementById('historySection');
    const historyContainer = document.getElementById('historyContainer');
    const closeHistory = document.getElementById('closeHistory');
    const clearHistory = document.getElementById('clearHistory');

    function showResult({ tdee, goal, data }) {
      resultSection.setAttribute('aria-hidden', 'false');
      tdeeEl.textContent = `${tdee} kcal`;
      goalLabel.textContent = goal === 'deficit' ? 'Déficit' : goal === 'surplus' ? 'Volumen' : 'Mantenimiento';
      goalLabel.className = 'goal-pill';

      // Niveles tarjetas
      levels.innerHTML = '';
      const arr = rangeFor(tdee, goal);
      arr.forEach((lvl, i) => {
        const card = document.createElement('div');
        card.className = 'level-card ' + (goal === 'surplus' ? 'level-surplus' : goal === 'deficit' ? 'level-deficit' : 'level-maint');
        card.innerHTML = `
          <div class="lvl-name">${lvl.name}</div>
          <div class="kcal">${lvl.kcal} kcal</div>
          <div class="lvl-desc">${lvl.note}</div>
        `;
        levels.appendChild(card);
      });

      // Tips completos (alimentación + entrenamiento + mentalidad)
      tipsContainer.innerHTML = '';
      const goalKey = goal === 'deficit' ? 'deficit' : goal === 'surplus' ? 'surplus' : 'maintenance';
      const tipsBlock = document.createElement('div');

    
      const sTitle = document.createElement('strong'); sTitle.textContent = 'Resumen rápido';
      const sUl = document.createElement('ul');
      (TIPS[goalKey]?.short || []).forEach(t => {
        const li = document.createElement('li'); li.textContent = t; sUl.appendChild(li);
      });

      // tips
      const fTitle = document.createElement('strong'); fTitle.textContent = 'Consejos completos';
      const fUl = document.createElement('ul');
      (TIPS[goalKey]?.full || []).forEach(t => {
        const li = document.createElement('li'); li.textContent = t; fUl.appendChild(li);
      });

      tipsBlock.appendChild(sTitle); tipsBlock.appendChild(sUl);
      tipsBlock.appendChild(fTitle); tipsBlock.appendChild(fUl);
      tipsContainer.appendChild(tipsBlock);

      // Mensaje motivador aleatorio
      motivMsg.textContent = MOTIV_MSG[Math.floor(Math.random() * MOTIV_MSG.length)];
    }

    calcBtn.addEventListener('click', () => {
      const data = {
        age: Number(ageEl.value) || 25,
        sex: sexEl.value || 'female',
        weight: Number(weightEl.value) || 65,
        height: Number(heightEl.value) || 170,
        activity: Number(activityEl.value) || 1.55,
        goal: goalEl.value || 'maintenance'
      };

      const tdee = calcTDEE(data);
      showResult({ tdee, goal: data.goal, data });

      // guardar en historial
      const history = loadHistory();
      history.unshift({ ts: Date.now(), ...data, tdee });
      // Mantener máximo 50 registros
      if (history.length > 50) history.splice(50);
      saveHistory(history);
      renderHistory();
    });

    // Historial funciones
    function renderHistory() {
      const history = loadHistory();
      historyContainer.innerHTML = '';
      if (!history.length) {
        historyContainer.innerHTML = '<p class="muted">No hay registros aún.</p>';
        return;
      }
      const frag = document.createDocumentFragment();
      history.forEach(item => {
        const el = document.createElement('div');
        el.className = 'level-card'; // reuso estilo card para lista
        el.style.marginBottom = '10px';
        el.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div><strong>${formatDate(item.ts)}</strong><div style="font-size:13px;color:var(--muted)">${item.weight}kg • ${item.height}cm • ${item.goal}</div></div>
            <div style="text-align:right"><div style="font-weight:800">${item.tdee} kcal</div><small style="color:var(--muted)">${item.age} años</small></div>
          </div>
        `;
        frag.appendChild(el);
      });
      historyContainer.appendChild(frag);
    }

    viewHistoryBtn.addEventListener('click', () => {
      historySection.setAttribute('aria-hidden', 'false');
      renderHistory();
      historySection.scrollIntoView({behavior:'smooth'});
    });
    closeHistory.addEventListener('click', () => {
      historySection.setAttribute('aria-hidden', 'true');
    });

    clearHistory.addEventListener('click', () => {
      if (confirm('¿Eliminar historial?')) {
        saveHistory([]);
        renderHistory();
      }
    });

    // limpiar inputs
    document.getElementById('clearInputs').addEventListener('click', () => {
      ageEl.value = ''; weightEl.value = ''; heightEl.value = ''; activityEl.value = '1.55'; goalEl.value = 'deficit';
      resultSection.setAttribute('aria-hidden','true');
    });

    // inicial render de historial si existe
    renderHistory();
  }

})();