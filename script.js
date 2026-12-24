const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const startBtn = document.getElementById('startBtn');
const grid = 20;
const tile = canvas.width / grid;
const colors = ['#ef4444','#f97316','#eab308','#22c55e','#06b6d4','#3b82f6','#a855f7','#ec4899'];

let snake, prevTail, dir, turns, food, score, color;
let speed = 180, state = 'ready', progress = 1, last = 0, boost = false;

// sounds are generated in code, so no audio files are needed
let audio, soundOn = true, note = 0, particles = [], bulges = [];
const soundBtn = document.getElementById('soundBtn');

function tone(freq, time, type='sine', volume=0.1, delay=0){
  if (!audio || !soundOn) return;
  const t = audio.currentTime + delay;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = type; osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t+time);
  osc.connect(gain).connect(audio.destination);
  osc.start(t); osc.stop(t+time);
}

// background tune
const tune = [262,0,330,392,0,440,392,0,330,0,294,330,0,262,0,0];
setInterval(() => {
  const f = tune[note++ % tune.length];
  if (state==='play' && f) tone(f, 0.5, 'triangle', 0.035);
}, 280);

soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
  soundBtn.blur();
});

function burst(cell, fill){
  const p = px(cell);
  for (let i=0;i<22;i++){
    const a = Math.random()*Math.PI*2, v = 40 + Math.random()*110;
    particles.push({x:p.x, y:p.y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:1, color:fill});
  }
  particles.push({x:p.x, y:p.y, vx:0, vy:-35, life:1, color:'#fff', text:'+10'});
}

function drawParticles(dt){
  for (const p of particles){
    p.x += p.vx*dt; p.y += p.vy*dt; p.life -= dt*1.6;
    ctx.globalAlpha = Math.max(0, p.life);
    if (p.text){
      ctx.fillStyle = p.color; ctx.textAlign = 'center';
      ctx.font = 'bold 18px Poppins, sans-serif';
      ctx.fillText(p.text, p.x, p.y);
    } else circle(p.x, p.y, 3.5*p.life+0.5, p.color);
  }
  ctx.globalAlpha = 1;
  particles = particles.filter(p => p.life > 0);
}

function reset(){
  snake = [{x:10,y:10},{x:9,y:10},{x:8,y:10}];
  prevTail = snake[2];
  dir = {x:1,y:0};
  turns = [];
  color = '#22c55e';
  food = randomFood();
  score = 0;
  scoreEl.textContent = score;
  particles = [];
  bulges = [];
  progress = 1;
  state = 'ready';
}

// food always has a different color from the snake
function randomFood(){
  let p;
  do { p = {x:Math.floor(Math.random()*grid), y:Math.floor(Math.random()*grid)}; }
  while (snake.some(s => s.x===p.x && s.y===p.y));
  const others = colors.filter(c => c !== color);
  p.color = others[Math.floor(Math.random()*others.length)];
  return p;
}

function step(){
  if (turns.length) dir = turns.shift();
  const head = {x:snake[0].x+dir.x, y:snake[0].y+dir.y};
  const eats = head.x===food.x && head.y===food.y;
  const body = eats ? snake : snake.slice(0,-1);   // the tail moves out of the way
  if (head.x<0||head.x>=grid||head.y<0||head.y>=grid||body.some(s=>s.x===head.x&&s.y===head.y)){
    state = 'over';
    [300,220,150].forEach((f,i) => tone(f, 0.25, 'sawtooth', 0.08, i*0.15));
    return;
  }
  prevTail = snake[snake.length-1];
  snake.unshift(head);
  bulges = bulges.map(i => i+1).filter(i => i < snake.length);
  if (eats){
    score += 10;
    scoreEl.textContent = score;
    color = food.color;
    burst(food, color);
    bulges.push(0);
    [520,660,880].forEach((f,i) => tone(f, 0.12, 'square', 0.06, i*0.06));
    food = randomFood();
  } else {
    snake.pop();
  }
}

const mix = (a,b,t) => ({x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t});
const px = p => ({x:p.x*tile+tile/2, y:p.y*tile+tile/2});

function circle(x,y,r,fill){
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
}

function line(a,b,width,stroke){
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
}

function drawSnake(){
  // head and tail slide between grid cells
  const head = mix(snake[1], snake[0], progress);
  const tail = mix(prevTail, snake[snake.length-1], progress);
  const pts = [head, ...snake.slice(1), tail].map(px);
  const last = pts.length-1;
  const width = i => tile*(0.82 - 0.45*i/last) * (bulges.includes(i) ? 1.35 : 1);   // thinner toward the tail

  for (let i=last-1;i>=0;i--) line(pts[i], pts[i+1], width(i)+2, 'rgba(0,0,0,.5)');
  for (let i=last-1;i>=0;i--) line(pts[i], pts[i+1], width(i), color);
  for (let i=1;i<last;i++) { // scale pattern
    circle(pts[i].x, pts[i].y, width(i)*0.3, 'rgba(0,0,0,.25)');
    circle(pts[i].x, pts[i].y, width(i)*0.14, 'rgba(255,255,255,.4)');
  }

  const h = pts[0];
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(Math.atan2(dir.y, dir.x));
  if (performance.now() % 1200 < 250){            // flicking tongue
    line({x:9,y:0},{x:17,y:0},2,'#f43f5e');
    line({x:17,y:0},{x:21,y:-3},1.5,'#f43f5e');
    line({x:17,y:0},{x:21,y:3},1.5,'#f43f5e');
  }
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(2,0,12,9.5,0,0,Math.PI*2); ctx.fill();
  for (const side of [-1,1]){
    circle(4, side*5, 3.4, '#fff');
    circle(5, side*5, 1.7, '#000');
  }
  ctx.restore();
}

function message(title, sub){
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = 'white';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px Poppins, sans-serif';
  ctx.fillText(title, canvas.width/2, canvas.height/2);
  ctx.font = '16px Poppins, sans-serif';
  ctx.fillText(sub, canvas.width/2, canvas.height/2+30);
}

function draw(){
  for (let x=0;x<grid;x++)
    for (let y=0;y<grid;y++){
      ctx.fillStyle = (x+y)%2 ? '#14351f' : '#173d24';
      ctx.fillRect(x*tile, y*tile, tile, tile);
    }
  const time = performance.now()/1000;
  for (let i=0;i<14;i++){   // drifting fireflies
    const x = (i*97 + Math.sin(time*0.4+i)*30 + 400) % 400;
    const y = (i*61 + Math.cos(time*0.3+i*2)*30 + 400) % 400;
    const glow = 0.3 + 0.3*Math.sin(time*2+i);
    circle(x, y, 5, `rgba(253,224,71,${glow*0.25})`);
    circle(x, y, 1.8, `rgba(253,224,71,${glow})`);
  }
  const f = px(food);
  const pulse = Math.sin(performance.now()/180);
  circle(f.x, f.y, tile/2+1+pulse*2, food.color+'44');
  circle(f.x, f.y, tile/2-3+pulse*0.8, food.color);
  circle(f.x-3, f.y-3, 2.5, 'rgba(255,255,255,.8)');
  drawSnake();
  drawParticles(frameTime);
  if (state==='ready') message('Ready', 'Press ▶ Play');
  if (state==='paused') message('Paused', 'Press Space to resume');
  if (state==='over') message('Game Over', `Score: ${score}`);
}

let frameTime = 0;
function frame(now){
  const dt = Math.min(now - last, 50);
  last = now;
  frameTime = dt/1000;
  if (state==='play'){
    progress += dt / (boost ? speed/2 : speed);
    if (progress >= 1){
      progress -= 1;
      step();
      if (state==='over') progress = 1;
    }
  }
  draw();
  requestAnimationFrame(frame);
}

function turn(name){
  const d = {up:{x:0,y:-1}, down:{x:0,y:1}, left:{x:-1,y:0}, right:{x:1,y:0}}[name];
  if (!d || state!=='play' || turns.length>1) return;
  const from = turns[turns.length-1] || dir;
  if (d.x*from.x + d.y*from.y === 0) turns.push(d);  // no reversing
}

document.addEventListener('keydown', e => {
  if (e.key===' '){
    e.preventDefault();
    if (!e.repeat && (state==='play' || state==='paused')) state = state==='play' ? 'paused' : 'play';
    return;
  }
  if (e.key==='Shift') boost = true;
  if (e.key.startsWith('Arrow')){ e.preventDefault(); turn(e.key.slice(5).toLowerCase()); }
});
document.addEventListener('keyup', e => { if (e.key==='Shift') boost = false; });
document.querySelectorAll('.dpad-btn').forEach(b => b.addEventListener('click', () => turn(b.dataset.dir)));

// swipe to turn, double-tap and hold to boost
canvas.style.touchAction = 'none';
let start = null, lastTap = 0;
canvas.addEventListener('pointerdown', e => {
  start = {x:e.clientX, y:e.clientY};
  if (e.timeStamp - lastTap < 300) boost = true;
  lastTap = e.timeStamp;
});
canvas.addEventListener('pointermove', e => {
  if (!start) return;
  const dx = e.clientX-start.x, dy = e.clientY-start.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
  turn(Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up'));
  start = {x:e.clientX, y:e.clientY};
});
['pointerup','pointercancel'].forEach(t => addEventListener(t, () => { start = null; boost = false; }));

document.querySelectorAll('.diff-btn').forEach(btn => btn.addEventListener('click', () => {
  document.querySelector('.diff-btn.active').classList.remove('active');
  btn.classList.add('active');
  speed = Number(btn.dataset.speed);
  reset();
  startBtn.textContent = '▶ Play';
}));

startBtn.addEventListener('click', () => {
  startBtn.blur();
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  reset();
  state = 'play';
  startBtn.textContent = 'Restart';
});

reset();
requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
