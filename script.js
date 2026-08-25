const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const startBtn = document.getElementById('startBtn');
const grid = 20;
const tile = canvas.width / grid;
let snake, dir, food, score, timer, paused=false;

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

function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  // food
  ctx.fillStyle='#7c3aed';
  ctx.beginPath();
  ctx.arc(food.x*tile+tile/2, food.y*tile+tile/2, tile/2-2, 0, Math.PI*2);
  ctx.fill();
  // snake
  snake.forEach((seg,i)=>{
    ctx.fillStyle = i===0 ? '#2563eb' : '#93c5fd';
    ctx.fillRect(seg.x*tile+1, seg.y*tile+1, tile-2, tile-2);
  });
}

function step(){
  if (paused) return;
  const head={x:snake[0].x+dir.x, y:snake[0].y+dir.y};
  // wall collision -> game over
  if (head.x<0||head.x>=grid||head.y<0||head.y>=grid||snake.some(s=>s.x===head.x&&s.y===head.y)){
    clearInterval(timer);
    ctx.fillStyle='rgba(0,0,0,.55)';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='white';
    ctx.font='bold 28px Poppins, sans-serif';
    ctx.textAlign='center';
    ctx.fillText('Game Over', canvas.width/2, canvas.height/2);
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
  timer=setInterval(step, 110);
}

document.addEventListener('keydown',e=>{
  if (e.key===' ') { paused=!paused; e.preventDefault(); return; }
  const k=e.key.replace('Arrow','').toLowerCase();
  if (k==='up' && dir.y===0) dir={x:0,y:-1};
  if (k==='down' && dir.y===0) dir={x:0,y:1};
  if (k==='left' && dir.x===0) dir={x:-1,y:0};
  if (k==='right' && dir.x===0) dir={x:1,y:0};
});

// swipe for mobile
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

startBtn.addEventListener('click', start);
start();
