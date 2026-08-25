const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const startBtn = document.getElementById('startBtn');
const grid = 20;
const tile = canvas.width / grid;
let snake, dir, food, score, timer, paused=false, speed=180;

function reset(){
  snake=[{x:10,y:10}];
  dir={x:1,y:0};
  food=randomFood();
  score=0;
  scoreEl.textContent=score;
  paused=false;
}

function randomFood(){
  let p;
  do { p={x:Math.floor(Math.random()*grid), y:Math.floor(Math.random()*grid)}; } while(snake.some(s=>s.x===p.x&&s.y===p.y));
  return p;
}

function drawGrid(){
  ctx.strokeStyle='rgba(255,255,255,.04)';
  ctx.lineWidth=1;
  for(let i=0;i<=grid;i++){
    ctx.beginPath(); ctx.moveTo(i*tile,0); ctx.lineTo(i*tile,canvas.height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0,i*tile); ctx.lineTo(canvas.width,i*tile); ctx.stroke();
  }
}

function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawGrid();
  // food as apple
  const fx = food.x*tile+tile/2, fy = food.y*tile+tile/2;
  ctx.fillStyle='#ef4444';
  ctx.beginPath(); ctx.arc(fx, fy+2, tile/2-4, 0, Math.PI*2); ctx.fill();
  // stem
  ctx.fillStyle='#22c55e'; ctx.fillRect(fx-2,fy-tile/2+6,4,4);
  ctx.fillStyle='rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(fx-4,fy-2,3,0,Math.PI*2); ctx.fill();

  // snake
  snake.forEach((seg,i)=>{
    const x=seg.x*tile, y=seg.y*tile;
    if(i===0){
      // head
      ctx.fillStyle='#22c55e';
      ctx.beginPath();
      ctx.roundRect(x+1,y+1,tile-2,tile-2,6);
      ctx.fill();
      // eyes
      ctx.fillStyle='white';
      const eyeOffset = 5;
      // eye positions based on direction
      let ex1, ey1, ex2, ey2;
      if(dir.x===1){ ex1=x+tile-7; ey1=y+6; ex2=x+tile-7; ey2=y+tile-7; }
      else if(dir.x===-1){ ex1=x+6; ey1=y+6; ex2=x+6; ey2=y+tile-7; }
      else if(dir.y===-1){ ex1=x+6; ey1=y+6; ex2=x+tile-7; ey2=y+6; }
      else { ex1=x+6; ey1=y+tile-7; ex2=x+tile-7; ey2=y+tile-7; }
      ctx.beginPath(); ctx.arc(ex1,ey1,2.5,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex2,ey2,2.5,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='black';
      ctx.beginPath(); ctx.arc(ex1,ey1,1,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex2,ey2,1,0,Math.PI*2); ctx.fill();
    } else {
      // body
      const isTail = i===snake.length-1;
      ctx.fillStyle = isTail ? '#16a34a' : '#4ade80';
      ctx.beginPath();
      ctx.roundRect(x+2,y+2,tile-4,tile-4, isTail?8:5);
      ctx.fill();
      // belly highlight
      ctx.fillStyle='rgba(255,255,255,.25)';
      ctx.beginPath();
      ctx.roundRect(x+5,y+5,tile-10,4,2);
      ctx.fill();
    }
  });
}

function step(){
  if (paused) return;
  const head={x:snake[0].x+dir.x, y:snake[0].y+dir.y};
  if (head.x<0||head.x>=grid||head.y<0||head.y>=grid||snake.some(s=>s.x===head.x&&s.y===head.y)){
    clearInterval(timer);
    ctx.fillStyle='rgba(0,0,0,.6)';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='white';
    ctx.font='bold 32px Poppins, sans-serif';
    ctx.textAlign='center';
    ctx.fillText('Game Over', canvas.width/2, canvas.height/2-10);
    ctx.font='16px Poppins, sans-serif';
    ctx.fillText(`Score: ${score} - Press Start`, canvas.width/2, canvas.height/2+22);
    return;
  }
  snake.unshift(head);
  if (head.x===food.x && head.y===food.y){
    score+=10;
    scoreEl.textContent=score;
    food=randomFood();
  } else {
    snake.pop();
  }
  draw();
}

function start(){
  reset();
  draw();
  clearInterval(timer);
  timer=setInterval(step, speed);
}

document.querySelectorAll('.diff-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.diff-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    speed = parseInt(btn.dataset.speed,10);
    clearInterval(timer);
    timer = null;
    reset();
    draw();
    // show Ready overlay
    ctx.fillStyle='rgba(0,0,0,.45)';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='white';
    ctx.font='bold 22px Poppins, sans-serif';
    ctx.textAlign='center';
    ctx.fillText('Ready - Press ▶ Play', canvas.width/2, canvas.height/2);
    startBtn.textContent='▶ Play';
  });
});

document.addEventListener('keydown',e=>{
  if (e.key===' ') { paused=!paused; e.preventDefault(); return; }
  const k=e.key.replace('Arrow','').toLowerCase();
  if (k==='up' && dir.y===0) dir={x:0,y:-1};
  if (k==='down' && dir.y===0) dir={x:0,y:1};
  if (k==='left' && dir.x===0) dir={x:-1,y:0};
  if (k==='right' && dir.x===0) dir={x:1,y:0};
});

document.querySelectorAll('.dpad-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const d=btn.dataset.dir;
    if(d==='up' && dir.y===0) dir={x:0,y:-1};
    if(d==='down' && dir.y===0) dir={x:0,y:1};
    if(d==='left' && dir.x===0) dir={x:-1,y:0};
    if(d==='right' && dir.x===0) dir={x:1,y:0};
  });
});

let sx=0,sy=0;
canvas.addEventListener('touchstart',e=>{ sx=e.touches[0].clientX; sy=e.touches[0].clientY; },{passive:true});
canvas.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX - sx;
  const dy=e.changedTouches[0].clientY - sy;
  if (Math.abs(dx)>Math.abs(dy)){
    if (dx>20 && dir.x===0) dir={x:1,y:0};
    if (dx<-20 && dir.x===0) dir={x:-1,y:0};
  } else {
    if (dy>20 && dir.y===0) dir={x:0,y:1};
    if (dy<-20 && dir.y===0) dir={x:0,y:-1};
  }
},{passive:true});

startBtn.addEventListener('click', ()=>{
  start();
  startBtn.textContent='Restart';
});
reset();
draw();
ctx.fillStyle='rgba(0,0,0,.45)';
ctx.fillRect(0,0,canvas.width,canvas.height);
ctx.fillStyle='white';
ctx.font='bold 22px Poppins, sans-serif';
ctx.textAlign='center';
ctx.fillText('Ready - Press ▶ Play', canvas.width/2, canvas.height/2);
