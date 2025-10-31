// DaFit - app.js
// Integraciones: Open-Meteo (clima), Wger (ejercicios), TheMealDB (recetas)

const $ = id => document.getElementById(id); // Atajo para getElementById

// --- Utilidad fetch con manejo de errores ---

async function fetchJSON(url){
  const res = await fetch(url);
  if(!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

// --- Weather Open-Meteo ---
async function getWeatherByCoords(lat, lon){
  try{ 
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&temperature_unit=celsius`; //url de open-meteo
    const data = await fetchJSON(url); //obtener datos
    const cur = data.current_weather;  //datos del clima actual
    $('temp').textContent = `${cur.temperature}°C`; //mostrar temperatura
    $('weatherDesc').textContent = `Viento ${cur.windspeed} km/h — código ${cur.weathercode}`; //mostrar descripción
  }catch(e){ //manejo de errores
    $('weatherDesc').textContent = 'No se pudo obtener el clima';
    console.error(e);
  }
}

// Geolocalización del navegador

async function geolocateAndFetch(){
  if(!navigator.geolocation){  
    $('weatherDesc').textContent = 'Geolocalización no soportada'; //verificar soporte
    return;
  }
  navigator.geolocation.getCurrentPosition(p=>{
    getWeatherByCoords(p.coords.latitude,p.coords.longitude);
  }, e=>{
    $('weatherDesc').textContent = 'Permiso denegado o error de ubicación';
  });
}

// Very small geocoding fallback using open APIs (nominatim)
async function geocodeCity(city){
  const q = encodeURIComponent(city);
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${q}&limit=1`;
  const data = await fetchJSON(url);
  if(data && data.length) return {lat: data[0].lat, lon: data[0].lon};
  throw new Error('No encontrado');
}

// --- Calorie & BMI calculators (client-side) ---

function parseNumber(val){
  const n = parseFloat(val);
  return Number.isFinite(n)? n : null;
}

function calculateBMR({sex, weightKg, heightCm, age}){
  // Mifflin-St Jeor
  if(sex==='male'){
    return 10*weightKg + 6.25*heightCm - 5*age + 5;
  }else{
    return 10*weightKg + 6.25*heightCm - 5*age - 161;
  }
}

function formatCalories(n){
  return Math.round(n) + ' kcal/día';
}

function calculateBMI(weightKg, heightCm){
  const h = heightCm/100;
  if(h<=0) return null;
  return weightKg / (h*h);
}

function bmiCategory(bmi){
  if(bmi<18.5) return 'Bajo peso';
  if(bmi<25) return 'Normal';
  if(bmi<30) return 'Sobrepeso';
  return 'Obesidad';
}

// --- Wire UI ---
window.addEventListener('load', ()=>{
  $('geoBtn').addEventListener('click', geolocateAndFetch);
  $('cityBtn').addEventListener('click', async ()=>{
    const city = $('cityInput').value.trim();
    if(!city) return; $('weatherDesc').textContent='Buscando...';
    try{ const loc = await geocodeCity(city); getWeatherByCoords(loc.lat, loc.lon); }catch(e){ $('weatherDesc').textContent='Ciudad no encontrada'; }
  });

  // Calculators wiring
  const calcBtn = $('calcCalories');
  if(calcBtn){
    $('calcCalories').addEventListener('click', ()=>{
      const sex = $('sexSelect').value;
      const age = parseNumber($('ageInput').value);
      const height = parseNumber($('heightInput').value);
      const weightRaw = parseNumber($('weightInput').value);
      const unit = $('weightUnit').value;
      const activity = parseNumber($('activitySelect').value);
      const out = $('calorieResult');
      const explain = $('bmrExplain');
      if(!age || !height || !weightRaw || !activity){ out.textContent='Por favor completa todos los campos con valores válidos.'; explain.textContent=''; return; }
      // Conversión lb a kg si es necesario
      let weightKg = unit==='kg' ? weightRaw : weightRaw*0.453592;
      let weightLb = unit==='lb' ? weightRaw : weightRaw/0.453592;
      const bmr = calculateBMR({sex, weightKg, heightCm:height, age});
      const tdee = bmr * activity;
      out.innerHTML = `<strong>BMR:</strong> ${Math.round(bmr)} kcal/día — <strong>TDEE:</strong> ${formatCalories(tdee)}<br><span class="small">Peso usado: ${weightKg.toFixed(1)} kg / ${weightLb.toFixed(1)} lb</span>`;
      explain.innerHTML = `<strong>BMR</strong> (Tasa Metabólica Basal): calorías mínimas para mantener funciones vitales en reposo.<br><strong>TDEE</strong> (Gasto Energético Total): calorías estimadas según tu actividad física.`;
    });
  }

  const bmiBtn = $('calcBMI');
  if(bmiBtn){
    bmiBtn.addEventListener('click', ()=>{
      const h = parseNumber($('heightBMIInput').value);
      const wRaw = parseNumber($('weightBMIInput').value);
      const unit = $('weightBMIUnit').value;
      const out = $('bmiResult');
      const explain = $('bmiExplain');
      if(!h || !wRaw){ out.textContent='Introduce altura y peso válidos.'; explain.textContent=''; return; }
      // Conversión lb a kg si es necesario
      let weightKg = unit==='kg' ? wRaw : wRaw * 0.453592;
      const bmi = calculateBMI(weightKg,h);
      // Rango saludable en kg
      const minKg = 18.5*(h/100)*(h/100);
      const maxKg = 24.9*(h/100)*(h/100);
      // Conversión a libras
      const minLb = minKg/0.453592;
      const maxLb = maxKg/0.453592;
      out.innerHTML = `<strong>IMC:</strong> ${bmi.toFixed(1)} — ${bmiCategory(bmi)}<br>
        <span class="small">
          Peso saludable: <strong>${minKg.toFixed(1)} kg</strong> - <strong>${maxKg.toFixed(1)} kg</strong><br>
          Peso saludable: <strong>${minLb.toFixed(1)} lb</strong> - <strong>${maxLb.toFixed(1)} lb</strong>
        </span>`;
      explain.innerHTML = `<strong>IMC</strong> (Índice de Masa Corporal): Relación entre peso y altura. Rango saludable: 18.5 a 24.9.`;
    });
  }

  // attempt geolocation
  geolocateAndFetch();
});
