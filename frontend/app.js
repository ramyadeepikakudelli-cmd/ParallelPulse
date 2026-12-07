const $ = s => document.querySelector(s);
const COLORS = ['#b5472a','#2f6f73','#8a6d1f','#5a4a8a','#3e7a3a','#a3466b','#3b5f94','#7a5230','#5c7a2f','#8a3b3b'];
const col = id => COLORS[(id - 1) % COLORS.length];
const MAX_JOBS = 20;
const PRESETS = {
  'Textbook mix': { cpus: 3, jobs: [[0,5],[0,3],[1,7],[2,2],[3,4],[4,1]] },
  'One long job, many short': { cpus: 2, jobs: [[0,12],[1,2],[2,2],[3,2],[4,2],[5,2]] },
  'Heavy load on 4 CPUs': { cpus: 4, jobs: [[0,6],[0,6],[0,6],[0,6],[0,6],[1,3],[1,3],[2,1]] },
  'Gaps between arrivals': { cpus: 2, jobs: [[0,2],[6,3],[7,3],[12,1]] }
};

let jobs = PRESETS['Textbook mix'].jobs.map(([a, b]) => ({ a, b }));
let sim = null, timer = null;

/* ---- BALLS simulation (same rules as scheduler.c) ---- */
function simulate(m, list) {
  const p = list.map((j, i) => ({ id: i + 1, a: j.a, b: j.b, rem: j.b, done: 0, wait: 0, turn: 0 }));
  const busy = Array(m).fill(0), ticks = [];
  let t = 0, left = p.length;
  const score = x => 2 * (t - x.a - (x.b - x.rem)) - x.rem;
  while (left && t < 2000) {
    const run = Array(m).fill(null);
    const order = [...busy.keys()].sort((x, y) => busy[x] - busy[y] || x - y);
    const pool = p.filter(x => x.a <= t && x.rem > 0)
                  .sort((x, y) => score(y) - score(x) || x.a - y.a || x.id - y.id);
    const rank = pool.map(x => ({ id: x.id, s: score(x) }));
    order.forEach((c, k) => { if (pool[k]) run[c] = pool[k]; });
    run.forEach((x, c) => {
      if (!x) return;
      x.rem--; busy[c]++;
      if (!x.rem) { x.done = t + 1; x.turn = x.done - x.a; x.wait = x.turn - x.b; left--; }
    });
    ticks.push({ run: run.map(x => x && x.id), rank });
    t++;
  }
  if (left) throw Error('Simulation did not finish. Try smaller values.');
  const total = busy.reduce((s, v) => s + v, 0), n = p.length;
  return { m, p, busy, ticks, t, util: 100 * total / (m * t),
           avgWait: p.reduce((s, x) => s + x.wait, 0) / n,
           avgTurn: p.reduce((s, x) => s + x.turn, 0) / n, thr: n / t };
}

/* ---- input handling ---- */
function validate() {
  const m = Number($('#cpuCount').value);
  if (!Number.isInteger(m) || m < 1 || m > 32) return 'Number of CPUs must be a whole number from 1 to 32.';
  for (let i = 0; i < jobs.length; i++) {
    const { a, b } = jobs[i];
    if (!Number.isInteger(a) || a < 0 || a > 200) return `P${i + 1}: arrival must be a whole number from 0 to 200.`;
    if (!Number.isInteger(b) || b < 1 || b > 100) return `P${i + 1}: burst must be a whole number from 1 to 100.`;
  }
  return '';
}

function drawRows() {
  $('#jobRows').innerHTML = jobs.map((j, i) => `<tr>
    <td><span class="dot" style="background:${col(i + 1)}"></span>P${i + 1}</td>
    <td><input type="number" min="0" data-i="${i}" data-k="a" value="${j.a}" aria-label="P${i + 1} arrival"></td>
    <td><input type="number" min="1" data-i="${i}" data-k="b" value="${j.b}" aria-label="P${i + 1} burst"></td>
    <td><button class="x" data-del="${i}" title="Remove P${i + 1}" ${jobs.length === 1 ? 'disabled' : ''}>&times;</button></td></tr>`).join('');
  $('#addJob').disabled = jobs.length >= MAX_JOBS;
}

function update() {
  const msg = validate(), err = $('#err');
  err.hidden = !msg; err.textContent = msg;
  if (msg) return;
  stop();
  sim = simulate(Number($('#cpuCount').value), jobs);
  draw();
}

/* ---- rendering ---- */
function blocks(c) {
  const out = []; 
  sim.ticks.forEach(tk => {
    const id = tk.run[c], last = out[out.length - 1];
    if (last && last.id === id) last.len++; else out.push({ id, len: 1 });
  });
  return out;
}

function draw() {
  const s = sim;
  $('#stats').innerHTML = [
    ['CPU utilization', s.util.toFixed(1), '%'], ['Avg waiting', s.avgWait.toFixed(2), 'units'],
    ['Avg turnaround', s.avgTurn.toFixed(2), 'units'], ['Throughput', s.thr.toFixed(2), 'jobs/unit'],
    ['Finished at', s.t, 'units']
  ].map(x => `<div class="stat"><small>${x[0]}</small><b>${x[1]}</b><em>${x[2]}</em></div>`).join('');

  const rows = s.busy.map((b, c) => `<div class="grow"><div class="glab">CPU ${c + 1}<small>${(100 * b / s.t).toFixed(0)}% busy</small></div>
    <div class="gtrack">${blocks(c).map(k => k.id
      ? `<div class="blk" style="width:calc(var(--u)*${k.len});background:${col(k.id)}" title="P${k.id}, ${k.len} unit(s)">P${k.id}</div>`
      : `<div class="blk idle" style="width:calc(var(--u)*${k.len})" title="Idle, ${k.len} unit(s)"></div>`).join('')}</div></div>`).join('');
  const axis = s.ticks.map((_, i) => `<span>${i}</span>`).join('') + '<span>' + s.t + '</span>';
  $('#gantt').innerHTML = `<div class="gw">${rows}<div class="axis">${axis}</div><div class="cursor" id="cursor"></div></div>`;

  $('#results').innerHTML = s.p.map(x => `<tr><td><span class="dot" style="background:${col(x.id)}"></span>P${x.id}</td>
    <td>${x.a}</td><td>${x.b}</td><td>${x.done}</td><td>${x.wait}</td><td>${x.turn}</td></tr>`).join('');

  const r = $('#tick'); r.max = s.t - 1; r.value = 0;
  showTick(0);
}

function showTick(t) {
  const tk = sim.ticks[t]; if (!tk) return;
  $('#tickLabel').textContent = 't = ' + t;
  $('#cursor').style.left = `calc(78px + var(--u) * ${t})`;
  const tag = id => `<span class="dot" style="background:${col(id)}"></span>P${id}`;
  const cpus = tk.run.map((id, c) => `<li>CPU ${c + 1}: ${id ? tag(id) : '<span class="s">idle</span>'}</li>`).join('');
  const ranked = tk.rank.length
    ? tk.rank.map((x, i) => `<li>${tag(x.id)} <span class="s">score ${x.s}${i < sim.m ? ' &rarr; dispatched' : ' &middot; waiting'}</span></li>`).join('')
    : '<li class="s">No process is ready.</li>';
  $('#inspect').innerHTML = `<div><h3>Running at this step</h3><ul>${cpus}</ul></div><div><h3>Ready pool, best score first</h3><ul>${ranked}</ul></div>`;
}

function stop() { clearInterval(timer); timer = null; $('#play').textContent = 'Play'; }

/* ---- events ---- */
$('#jobRows').addEventListener('input', e => {
  const i = e.target.dataset.i; if (i === undefined) return;
  jobs[i][e.target.dataset.k] = e.target.value === '' ? NaN : Number(e.target.value);
  update();
});
$('#jobRows').addEventListener('click', e => {
  const d = e.target.closest('[data-del]'); if (!d || jobs.length < 2) return;
  jobs.splice(Number(d.dataset.del), 1); drawRows(); update();
});
$('#addJob').addEventListener('click', () => { jobs.push({ a: 0, b: 1 }); drawRows(); update(); });
$('#cpuCount').addEventListener('input', update);
$('#cpuDown').addEventListener('click', () => { $('#cpuCount').value = Math.max(1, Number($('#cpuCount').value) - 1); update(); });
$('#cpuUp').addEventListener('click', () => { $('#cpuCount').value = Math.min(32, Number($('#cpuCount').value) + 1); update(); });
$('#run').addEventListener('click', update);
document.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'Enter') update(); });
$('#tick').addEventListener('input', e => { stop(); showTick(Number(e.target.value)); });
$('#play').addEventListener('click', () => {
  if (timer) return stop();
  const r = $('#tick'); if (Number(r.value) >= Number(r.max)) r.value = 0;
  $('#play').textContent = 'Pause';
  timer = setInterval(() => {
    if (Number(r.value) >= Number(r.max)) return stop();
    r.value = Number(r.value) + 1; showTick(Number(r.value));
  }, 600);
});
const sel = $('#preset');
sel.innerHTML = '<option value="">Load example…</option>' + Object.keys(PRESETS).map(k => `<option>${k}</option>`).join('');
sel.addEventListener('change', () => {
  const p = PRESETS[sel.value]; if (!p) return;
  $('#cpuCount').value = p.cpus; jobs = p.jobs.map(([a, b]) => ({ a, b }));
  sel.value = ''; drawRows(); update();
});

drawRows(); update();
