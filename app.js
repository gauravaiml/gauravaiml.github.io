async function loadCities() {
  const resp = await fetch('cities.json');
  const cities = await resp.json();
  const sel = document.getElementById('city');
  cities.forEach(c => {
    const opt = document.createElement('option');
    opt.value = JSON.stringify(c);
    opt.textContent = c.name;
    sel.appendChild(opt);
  });
}

function calculate() {
  const cityData = JSON.parse(document.getElementById('city').value);
  const dateStr = document.getElementById('date').value;
  const date = dateStr ? new Date(dateStr) : new Date();
  const results = document.getElementById('results');

  const lat = cityData.lat;
  const lon = cityData.lon;

  const sunTimes = calcSunriseSunset(date, lat, lon);
  const muhurta = calcMuhurta(date, sunTimes);
  const choghadiya = calcChoghadiya(date, sunTimes);

  results.innerHTML = '<h2>' + cityData.name + ' - ' + date.toDateString() + '</h2>';
  results.innerHTML += '<p>Sunrise: ' + sunTimes.sunrise.toLocaleTimeString() + '</p>';
  results.innerHTML += '<p>Sunset: ' + sunTimes.sunset.toLocaleTimeString() + '</p>';
  results.innerHTML += '<h3>Muhurta</h3><pre>' + JSON.stringify(muhurta, null, 2) + '</pre>';
  results.innerHTML += '<h3>Choghadiya</h3><pre>' + JSON.stringify(choghadiya, null, 2) + '</pre>';
}

// Simplified sunrise/sunset calculation (NOAA style)
function calcSunriseSunset(date, lat, lon) {
  const rad = Math.PI / 180;
  const J1970 = 2440588;
  const J2000 = 2451545;
  const dayMs = 1000 * 60 * 60 * 24;
  const e = rad * 23.4397;

  function toJulian(date) { return date / dayMs - 0.5 + J1970; }
  function toDays(date) { return toJulian(date) - J2000; }
  function rightAscension(l, b) { return Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)); }
  function declination(l, b) { return Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)); }
  function solarMeanAnomaly(d) { return rad * (357.5291 + 0.98560028 * d); }
  function eclipticLongitude(M) { var C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2*M) + 0.0003 * Math.sin(3*M));
    var P = rad * 102.9372; return M + C + P + Math.PI; }
  function sunCoords(d) { var M = solarMeanAnomaly(d); var L = eclipticLongitude(M);
    return { dec: declination(L,0), ra: rightAscension(L,0) }; }

  const lw = rad * -lon;
  const phi = rad * lat;
  const d = toDays(date);
  const n = Math.round(d - 0.0009 - lw/(2*Math.PI));
  const Jnoon = J2000 + n + 0.0009 + lw/(2*Math.PI);
  function approxTransit(Ht, lw, n) { return 0.0009 + (Ht+lw)/(2*Math.PI) + n; }
  function hourAngle(h, phi, d) { return Math.acos((Math.sin(h) - Math.sin(phi)*Math.sin(d))/(Math.cos(phi)*Math.cos(d))); }

  const M = solarMeanAnomaly(n + 0.0009 + lw/(2*Math.PI));
  const L = eclipticLongitude(M);
  const dec = declination(L,0);
  const Jtransit = J2000 + n + 0.0009 + lw/(2*Math.PI) + 0.0053*Math.sin(M) - 0.0069*Math.sin(2*L);
  const h0 = -0.833 * rad;
  const H = hourAngle(h0, phi, dec);
  const Jset = Jtransit + H/(2*Math.PI);
  const Jrise = Jtransit - H/(2*Math.PI);

  function fromJulian(j) { return new Date((j + 0.5 - J1970) * dayMs); }

  return { sunrise: fromJulian(Jrise), sunset: fromJulian(Jset) };
}

function calcMuhurta(date, sun) {
  const weekday = date.getDay();
  const duration = (sun.sunset - sun.sunrise) / 8;
  const rahuKalaStart = new Date(sun.sunrise.getTime() + duration * ((weekday + 1) % 8));
  const yamaStart = new Date(sun.sunrise.getTime() + duration * ((weekday + 2) % 8));
  const gulikaStart = new Date(sun.sunrise.getTime() + duration * ((weekday + 3) % 8));
  const abhijitStart = new Date(sun.sunrise.getTime() + (sun.sunset - sun.sunrise)/2 - (48*60*1000));
  const abhijitEnd = new Date(abhijitStart.getTime() + 48*60*1000);
  return {
    RahuKaal: rahuKalaStart.toLocaleTimeString() + ' - ' + new Date(rahuKalaStart.getTime()+duration).toLocaleTimeString(),
    Yamagandam: yamaStart.toLocaleTimeString() + ' - ' + new Date(yamaStart.getTime()+duration).toLocaleTimeString(),
    Gulika: gulikaStart.toLocaleTimeString() + ' - ' + new Date(gulikaStart.getTime()+duration).toLocaleTimeString(),
    Abhijit: abhijitStart.toLocaleTimeString() + ' - ' + abhijitEnd.toLocaleTimeString()
  };
}

function calcChoghadiya(date, sun) {
  const dayLen = (sun.sunset - sun.sunrise)/8;
  const nightLen = (24*60*60*1000 - (sun.sunset - sun.sunrise))/8;
  let slots = [];
  for (let i=0;i<8;i++) {
    let start = new Date(sun.sunrise.getTime()+i*dayLen);
    let end = new Date(start.getTime()+dayLen);
    slots.push('Day '+(i+1)+': '+start.toLocaleTimeString()+' - '+end.toLocaleTimeString());
  }
  for (let i=0;i<8;i++) {
    let start = new Date(sun.sunset.getTime()+i*nightLen);
    let end = new Date(start.getTime()+nightLen);
    slots.push('Night '+(i+1)+': '+start.toLocaleTimeString()+' - '+end.toLocaleTimeString());
  }
  return slots;
}

window.onload = loadCities;
