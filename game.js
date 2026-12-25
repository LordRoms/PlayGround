(()=>{
'use strict';
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
const W=960,H=600,TAU=Math.PI*2;
const $=s=>document.querySelector(s), ui={overlay:$('#overlay'),title:$('#title-screen'),upgrade:$('#upgrade-screen'),pause:$('#pause-screen'),over:$('#gameover-screen'),help:$('#help-screen'),hud:$('#hud'),boss:$('#boss-hud'),banner:$('#wave-banner'),mobile:$('#mobile-controls'),helpBtn:$('#help-btn'),toast:$('#toast')};
let state='title',last=0,elapsed=0,frame=0,shake=0,toastTimer=0;
const keys=new Set(), pointer={x:W/2,y:H/2,down:false,active:false}, touch={x:0,y:0,active:false};
let player,enemies=[],particles=[],gems=[],floats=[],decor=[],wave=1,night=1,kills=0,spawnClock=0,spawned=0,waveTotal=0,intermission=0,boss=null,choices=[],dashCooldown=0,attackCooldown=0,level=1,xp=0,xpNext=7,upgrades=[],runTime=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const BOONS=[
 {id:'might',icon:'⚔',name:'Gravebreaker',tag:'BLADE · POWER',desc:'Your blade hits 30% harder. Even the dead can feel it.',apply:p=>p.damage*=1.3},
 {id:'haste',icon:'➶',name:'Bloodwind',tag:'BLADE · SPEED',desc:'Strike 22% faster, and let no opening go to waste.',apply:p=>p.attackRate*=.78},
 {id:'vitality',icon:'♥',name:'Stolen Lifeforce',tag:'VITALITY · +30 HP',desc:'Gain 30 maximum health and mend your wounds.',apply:p=>{p.maxHp+=30;p.hp=Math.min(p.maxHp,p.hp+45)}},
 {id:'frost',icon:'❄',name:'Winter’s Reach',tag:'ARCANE · NEW SKILL',desc:'A shard of ancient winter lashes nearby foes every few seconds.',apply:p=>p.frost++},
 {id:'ember',icon:'♨',name:'Ashen Pact',tag:'ARCANE · NEW SKILL',desc:'A ring of cinders burns enemies who come too close.',apply:p=>p.ember++},
 {id:'ward',icon:'◈',name:'Wraithglass Ward',tag:'DEFENSE · NEW SKILL',desc:'A spectral mote circles you, striking and slowing nearby horrors.',apply:p=>p.ward++},
 {id:'scythe',icon:'☽',name:'Harvest Moon',tag:'ARCANE · NEW SKILL',desc:'Summon a crescent scythe that sweeps through the nearest foe.',apply:p=>p.scythe++},
 {id:'boots',icon:'»',name:'Ravenstep',tag:'MOBILITY · +12%',desc:'Move 12% quicker. The living should never stand still.',apply:p=>p.speed*=1.12},
];
function resetRun(){
 player={x:W/2,y:H/2,r:11,hp:100,maxHp:100,speed:155,damage:24,attackRate:.55,attackTimer:0,face:0,invuln:0,level:1,xp:0,xpNext:7,frost:0,ember:0,ward:0,scythe:0,skillTimers:{frost:1.4,ember:2,scythe:1},slash:0,slashAngle:0,dash:0,dashCd:0};
 enemies=[];particles=[];gems=[];floats=[];kills=0;wave=1;night=1;level=1;xp=0;xpNext=7;upgrades=[];spawnClock=1;spawned=0;waveTotal=9;intermission=0;boss=null;runTime=0;shake=0;decor=[];makeDecor();
}
function makeDecor(){
 decor=[];let seed=3581;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<100;i++){let x=30+rnd()*(W-60),y=36+rnd()*(H-72);if(Math.hypot(x-W/2,y-H/2)<95)continue;let t=rnd();decor.push({x,y,type:t<.27?'stone':t<.45?'bone':t<.67?'rune':'candle',s:.65+rnd()*.8,phase:rnd()*TAU})}
}
function roundedRect(c,x,y,w,h,r,fill,stroke){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.stroke()}}
function drawBackground(){
 ctx.fillStyle='#181b20';ctx.fillRect(0,0,W,H);
 // chipped flagstones
 for(let y=0;y<H;y+=32)for(let x=0;x<W;x+=42){let n=(Math.floor(x/42)*17+Math.floor(y/32)*31)%7;ctx.fillStyle=['#1b1e23','#1d2025','#191c21','#202126','#1a1d22','#1c1f24','#1a1c21'][n];ctx.fillRect(x+1,y+1,40,30);ctx.fillStyle='#25272a';ctx.fillRect(x+3,y+3,36,1);ctx.fillRect(x+2,y+3,1,23);ctx.fillStyle='#111419';ctx.fillRect(x+1,y+29,40,2);}
 // cracked seams and stains
 ctx.globalAlpha=.38;for(let i=0;i<32;i++){let x=(i*137+31)%W,y=(i*89+21)%H;ctx.strokeStyle=i%2?'#11151a':'#343033';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+5,y+4);ctx.lineTo(x+4,y+10);ctx.lineTo(x+9,y+14);ctx.stroke();}
 ctx.globalAlpha=1;
 // scattered gothic remains
 for(const d of decor){let glow=.55+Math.sin(elapsed*1.6+d.phase)*.14;ctx.save();ctx.translate(d.x,d.y);ctx.scale(d.s,d.s);
  if(d.type==='stone'){ctx.fillStyle='#111419';ctx.fillRect(-6,1,13,5);ctx.fillStyle='#414047';ctx.fillRect(-5,-2,10,4);ctx.fillStyle='#292a30';ctx.fillRect(-4,-4,7,2)}
  else if(d.type==='bone'){ctx.strokeStyle='#847b6d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-6,1);ctx.lineTo(5,-2);ctx.stroke();ctx.fillStyle='#aaa08a';for(let j of [-6,5]){ctx.fillRect(j-1,-1,3,3)}}
  else if(d.type==='rune'){ctx.globalAlpha=glow*.45;ctx.fillStyle='#4a8790';ctx.fillRect(-5,-1,10,2);ctx.fillRect(-1,-5,2,10);ctx.globalAlpha=1;ctx.fillStyle='#55939a';ctx.fillRect(-1,-2,2,4)}
  else{ctx.fillStyle='#383026';ctx.fillRect(-3,0,6,5);ctx.fillStyle='#bc7650';ctx.fillRect(-1,-5,3,6);ctx.globalAlpha=glow;ctx.fillStyle='#f1a15a';ctx.fillRect(-1,-4,2,3);ctx.globalAlpha=.12;ctx.fillStyle='#f6a558';ctx.beginPath();ctx.arc(0,-2,12,0,TAU);ctx.fill()}
  ctx.restore();}
 // perimeter stones
 ctx.strokeStyle='#090b0e';ctx.lineWidth=16;ctx.strokeRect(0,0,W,H);ctx.strokeStyle='#393638';ctx.lineWidth=3;ctx.strokeRect(8,8,W-16,H-16);ctx.strokeStyle='#111316';ctx.lineWidth=1;ctx.strokeRect(13,13,W-26,H-26);
}
function pixel(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function drawShadow(x,y,rx,ry,alpha=.38){ctx.fillStyle=`rgba(0,0,0,${alpha})`;ctx.beginPath();ctx.ellipse(x,y+7,rx,ry,0,0,TAU);ctx.fill()}
function drawPlayer(){
 const p=player;if(!p)return;ctx.save();ctx.translate(p.x,p.y);drawShadow(0,0,14,5,.55);if(p.invuln>0&&Math.floor(elapsed*18)%2)ctx.globalAlpha=.38;
 // cloak silhouette
 pixel(ctx,-10,-6,20,15,'#382d3b');pixel(ctx,-9,-11,18,8,'#523746');pixel(ctx,-8,5,16,7,'#2c2633');pixel(ctx,-11,10,7,3,'#191a20');pixel(ctx,4,10,7,3,'#191a20');
 // shoulder mantle + hood
 pixel(ctx,-11,-9,5,8,'#725143');pixel(ctx,6,-8,5,8,'#634637');pixel(ctx,-7,-16,14,10,'#443940');pixel(ctx,-6,-19,12,5,'#65473f');pixel(ctx,-5,-13,10,7,'#c2a17b');pixel(ctx,-4,-12,8,5,'#453a3c');pixel(ctx,1,-11,3,2,'#e8c376');
 // sash and buckle
 pixel(ctx,-8,2,16,3,'#a66a45');pixel(ctx,-2,1,5,5,'#d5b56e');pixel(ctx,-1,2,3,3,'#514131');
 // sword pointing in facing direction
 ctx.rotate(p.face);pixel(ctx,6,-2,17,3,'#b9c6c0');pixel(ctx,19,-3,5,5,'#e8e6d5');pixel(ctx,5,-4,3,8,'#b78551');pixel(ctx,1,-3,5,6,'#d7b873');
 if(p.slash>0){ctx.globalAlpha=Math.min(1,p.slash*2.5);ctx.strokeStyle='#f5dda0';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,31,p.slashAngle-.78,p.slashAngle+.78);ctx.stroke();ctx.globalAlpha=.22;ctx.lineWidth=8;ctx.strokeStyle='#f0c976';ctx.beginPath();ctx.arc(0,0,30,p.slashAngle-.8,p.slashAngle+.8);ctx.stroke()}
 // magical upgrades orbit
 if(p.ward){for(let i=0;i<p.ward;i++){let a=elapsed*1.7+i*TAU/p.ward;let ox=Math.cos(a)*27,oy=Math.sin(a)*18;pixel(ctx,ox-3,oy-3,7,7,'#426e78');pixel(ctx,ox-1,oy-2,3,4,'#a6ddd5')}}
 if(p.ember){ctx.globalAlpha=.42;ctx.strokeStyle='#cf7951';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,22+Math.sin(elapsed*4)*2,0,TAU);ctx.stroke();ctx.globalAlpha=1}
 ctx.restore();
}
function pickType(){let r=Math.random();return r<.37?'zombie':r<.65?'skeleton':r<.85?'demon':'wraith'}
function addEnemy(type,x,y,scale=1){let info=ENEMY_INFO[type],mult=1+(night-1)*.2;enemies.push({type,x,y,hp:info.hp*scale*mult,maxHp:info.hp*scale*mult,speed:info.speed*(1+(night-1)*.045),damage:info.damage*(1+(night-1)*.12),r:info.r*scale,phase:rand(0,TAU),flash:0,attack:rand(.1,1.4),xp:info.xp,slow:0})}
function spawnEnemy(){let side=Math.floor(Math.random()*4),x,y;if(side===0){x=rand(28,W-28);y=46}else if(side===1){x=W-28;y=rand(50,H-30)}else if(side===2){x=rand(28,W-28);y=H-28}else{x=28;y=rand(50,H-30)}addEnemy(pickType(),x,y)}
function startWave(){state='playing';intermission=0;spawned=0;waveTotal=wave===4?0:8+wave*2+(night-1)*3;spawnClock=1;ui.boss.hidden=wave!==4;ui.banner.hidden=false;$('#banner-title').textContent=wave===4?'THE TITAN':'WAVE '+['I','II','III'][wave-1];$('#banner-sub').textContent=wave===4?'The grave opens its jaws':'The dead are listening';setTimeout(()=>{if(state==='playing')ui.banner.hidden=true},1750);if(wave===4)spawnBoss()}
function spawnBoss(){boss={x:W/2,y:120,hp:1000*(1+(night-1)*.3),maxHp:1000*(1+(night-1)*.3),r:29,speed:35,damage:24,phase:0,attack:2.2,flash:0,windup:0,slam:0};ui.boss.hidden=false}
function drawBoss(b){let bounce=Math.sin(elapsed*3)*2;ctx.save();ctx.translate(b.x,b.y+bounce);drawShadow(0,0,38,11,.7);if(b.flash>0)ctx.globalAlpha=.65;
 pixel(ctx,-25,-12,50,37,'#32282b');pixel(ctx,-20,-25,40,23,'#58413e');pixel(ctx,-26,-17,12,26,'#6f4940');pixel(ctx,15,-16,12,26,'#64453e');pixel(ctx,-22,17,17,19,'#29252a');pixel(ctx,7,17,17,19,'#29252a');pixel(ctx,-14,-31,28,18,'#85745e');pixel(ctx,-13,-43,26,18,'#aca185');pixel(ctx,-16,-39,7,15,'#73675a');pixel(ctx,9,-39,7,15,'#73675a');pixel(ctx,-10,-34,7,6,'#e9bd6d');pixel(ctx,4,-34,7,6,'#e9bd6d');pixel(ctx,-7,-23,14,5,'#2c2023');pixel(ctx,-7,-8,14,12,'#8b6d53');pixel(ctx,-5,-4,10,4,'#d4a562');pixel(ctx,-31,-7,8,26,'#80634f');pixel(ctx,24,-5,8,24,'#80634f');pixel(ctx,-34,-12,14,8,'#b79563');pixel(ctx,21,-10,14,8,'#b79563');pixel(ctx,-16,-52,6,13,'#c2a977');pixel(ctx,10,-53,6,14,'#c2a977');pixel(ctx,-18,-56,4,6,'#ded1aa');pixel(ctx,13,-57,4,6,'#ded1aa');
 if(b.windup>0){ctx.globalAlpha=.25+Math.sin(elapsed*18)*.12;ctx.fillStyle='#db594b';ctx.beginPath();ctx.arc(0,0,55,0,TAU);ctx.fill()}
 if(b.slam>0){ctx.globalAlpha=b.slam*1.5;ctx.strokeStyle='#f1a16b';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,45+(1-b.slam)*50,0,TAU);ctx.stroke()}
 ctx.restore();}
function nearest(x,y,max=Infinity){let best=null,bd=max;for(const e of enemies){let d=Math.hypot(x-e.x,y-e.y);if(d<bd){bd=d;best=e}}if(boss){let d=Math.hypot(x-boss.x,y-boss.y);if(d<bd){bd=d;best=boss}}return best}
function dealDamage(e,amount,angle){if(!e)return;e.hp-=amount;e.flash=.12;floats.push({x:e.x+rand(-4,4),y:e.y-15,text:Math.round(amount),life:.65,color:e===boss?'#f2cc84':'#e5d4b2'});for(let i=0;i<3;i++)particles.push({x:e.x,y:e.y,vx:rand(-60,60),vy:rand(-70,25),life:.25+Math.random()*.2,color:e===boss?'#d86653':'#b7a487',size:2});if(e.hp<=0){if(e===boss){boss=null;ui.boss.hidden=true;kills++;for(let i=0;i<12;i++)dropGem(e.x+rand(-25,25),e.y+rand(-20,20),3);bossDefeated();return}const idx=enemies.indexOf(e);if(idx>=0)enemies.splice(idx,1);kills++;dropGem(e.x,e.y,e.xp);if(Math.random()<.2)particles.push({x:e.x,y:e.y,vx:rand(-22,22),vy:-50,life:.5,color:'#e9bd72',size:3})}}
function dropGem(x,y,value){gems.push({x,y,value,phase:rand(0,TAU),vx:rand(-22,22),vy:rand(-36,10)})}
function hitPlayer(dmg){if(player.invuln>0||state!=='playing')return;player.hp-=dmg;player.invuln=.68;shake=7;for(let i=0;i<10;i++)particles.push({x:player.x,y:player.y,vx:rand(-95,95),vy:rand(-95,95),life:.38,color:i%2?'#dc6658':'#eacb9b',size:2});if(player.hp<=0)endRun(false)}
function playerStrike(){if(state!=='playing'||player.attackTimer>0)return;let target=nearest(player.x,player.y,118);let angle=pointer.active?Math.atan2(pointer.y-player.y,pointer.x-player.x):target?Math.atan2(target.y-player.y,target.x-player.x):player.face;player.face=angle;player.slashAngle=angle;player.slash=.28;player.attackTimer=player.attackRate;let hit=false;for(const e of enemies.slice()){let d=Math.hypot(e.x-player.x,e.y-player.y),a=Math.atan2(e.y-player.y,e.x-player.x);let da=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));if(d<65+e.r&&Math.abs(da)<.92){dealDamage(e,player.damage*(1+Math.random()*.18),angle);hit=true}}if(boss&&Math.hypot(boss.x-player.x,boss.y-player.y)<76&&Math.abs(Math.atan2(Math.sin(Math.atan2(boss.y-player.y,boss.x-player.x)-angle),Math.cos(Math.atan2(boss.y-player.y,boss.x-player.x)-angle)))<1.1){dealDamage(boss,player.damage*1.25,angle);hit=true}if(hit){shake=Math.max(shake,2);if(player.frost>0&&Math.random()<.1)freezeNearest()}}
function freezeNearest(){let e=nearest(player.x,player.y,190);if(e){e.slow=.85;particles.push({x:e.x,y:e.y-9,vx:0,vy:-10,life:.5,color:'#98dfe0',size:5})}}
function dash(){if(state!=='playing'||player.dashCd>0)return;let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+touch.x,dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+touch.y;let m=Math.hypot(dx,dy);if(m<.1){dx=Math.cos(player.face);dy=Math.sin(player.face);m=1}dx/=m;dy/=m;player.dash=.18;player.dashCd=4.2;player.invuln=Math.max(player.invuln,.3);player.x=clamp(player.x+dx*92,30,W-30);player.y=clamp(player.y+dy*92,45,H-28);for(let i=0;i<8;i++)particles.push({x:player.x-dx*i*6,y:player.y-dy*i*6,vx:rand(-15,15),vy:rand(-15,15),life:.28,color:'#8cc9c1',size:3});showToast('SPECTRAL DASH')}
function skillTick(dt){const p=player;p.skillTimers.frost-=dt;p.skillTimers.ember-=dt;p.skillTimers.scythe-=dt;
 if(p.frost&&p.skillTimers.frost<=0){p.skillTimers.frost=4.7;let list=enemies.filter(e=>Math.hypot(e.x-p.x,e.y-p.y)<240);if(boss&&Math.hypot(boss.x-p.x,boss.y-p.y)<240)list.push(boss);list.sort((a,b)=>dist(a,p)-dist(b,p));for(const e of list.slice(0,1+p.frost)){dealDamage(e,18+p.frost*7,0);e.slow=.7;for(let j=0;j<8;j++)particles.push({x:e.x,y:e.y,vx:rand(-60,60),vy:rand(-65,30),life:.45,color:'#8dd8dd',size:3})}}
 if(p.ember&&p.skillTimers.ember<=0){p.skillTimers.ember=3.3;for(const e of enemies.slice())if(Math.hypot(e.x-p.x,e.y-p.y)<48+p.ember*7){dealDamage(e,15+p.ember*7,0);for(let j=0;j<6;j++)particles.push({x:e.x,y:e.y,vx:rand(-45,45),vy:rand(-55,20),life:.38,color:'#e78652',size:3})}if(boss&&Math.hypot(boss.x-p.x,boss.y-p.y)<55+p.ember*7)dealDamage(boss,20+p.ember*8,0)}
 if(p.scythe&&p.skillTimers.scythe<=0){p.skillTimers.scythe=2.8;let e=nearest(p.x,p.y,330);if(e){let a=Math.atan2(e.y-p.y,e.x-p.x);for(let i=0;i<6;i++){let t=i/5;particles.push({x:p.x+Math.cos(a)*t*dist(p,e),y:p.y+Math.sin(a)*t*dist(p,e),vx:0,vy:0,life:.35+i*.03,color:'#d9c17e',size:5})}dealDamage(e,32+p.scythe*12,a)}}
}
function giveXp(amount){player.xp+=amount;xp=player.xp;while(player.xp>=player.xpNext&&state==='playing'){player.xp-=player.xpNext;player.level++;level=player.level;player.xpNext=Math.ceil(player.xpNext*1.42+2);xpNext=player.xpNext;openUpgrade('level')}}
function openUpgrade(reason){if(state==='dead'||state==='title')return;upgradeReason=reason;state='upgrade';choices=[];while(choices.length<3){let b=BOONS[Math.floor(Math.random()*BOONS.length)];if(!choices.includes(b))choices.push(b)}$('#upgrade-cards').innerHTML=choices.map((b,i)=>`<button class="upgrade-card" data-pick="${i}"><span class="card-number">0${i+1}</span><div class="card-icon">${b.icon}</div><h3>${b.name}</h3><p>${b.desc}</p><span class="card-tag">${b.tag}</span></button>`).join('');ui.overlay.hidden=false;[ui.title,ui.pause,ui.over,ui.help].forEach(x=>x.hidden=true);ui.upgrade.hidden=false;$('#stage-label').textContent=`NIGHT ${String(night).padStart(2,'0')} · WAVE ${wave}/4 · ${reason==='level'?'LEVEL UP':'WAVE CLEARED'}`;}
function chooseUpgrade(i){if(state!=='upgrade'||!choices[i])return;let reason=upgradeReason,boon=choices[i];boon.apply(player);upgrades.push(boon.id);ui.upgrade.hidden=true;ui.overlay.hidden=true;if(reason==='level'){state='playing';if(player.xp>=player.xpNext)openUpgrade('level');return}if(wave===4){night++;wave=1;player.hp=Math.min(player.maxHp,player.hp+35);showToast('THE GRAVE TITAN FALLS · +35 HEALTH');}else wave++;startWave()}
let upgradeReason='';
function update(dt){
 elapsed+=dt;runTime+=dt;frame++;if(shake>0)shake=Math.max(0,shake-dt*22);if(toastTimer>0&&(toastTimer-=dt)<=0)ui.toast.hidden=true;
 if(state!=='playing')return;
 const p=player;p.attackTimer-=dt;p.invuln-=dt;p.slash=Math.max(0,p.slash-dt);p.dashCd=Math.max(0,p.dashCd-dt);p.dash=Math.max(0,p.dash-dt);
 let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+touch.x,dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+touch.y;let mag=Math.hypot(dx,dy);if(mag>1){dx/=mag;dy/=mag}if(mag>.12){p.x=clamp(p.x+dx*p.speed*dt,28,W-28);p.y=clamp(p.y+dy*p.speed*dt,42,H-25);if(!pointer.active)p.face=Math.atan2(dy,dx)}
 if(pointer.down&&p.attackTimer<=0)playerStrike();else if(p.attackTimer<=0){playerStrike()}
 if(wave<4&&spawned<waveTotal){spawnClock-=dt;if(spawnClock<=0){spawnEnemy();spawned++;spawnClock=Math.max(.38,1.15-(night*.035)-(wave*.04))}}
 for(const e of enemies){let vx=p.x-e.x,vy=p.y-e.y,d=Math.hypot(vx,vy)||1;let speed=e.speed*(e.slow>0?.45:1);e.slow=Math.max(0,e.slow-dt);if(d>e.r+p.r+3){e.x+=vx/d*speed*dt;e.y+=vy/d*speed*dt}e.attack-=dt;e.flash=Math.max(0,e.flash-dt);if(d<e.r+p.r+4&&e.attack<=0){hitPlayer(e.damage);e.attack=.95+Math.random()*.3}}
 if(boss){let b=boss;let vx=p.x-b.x,vy=p.y-b.y,d=Math.hypot(vx,vy)||1;b.flash=Math.max(0,b.flash-dt);if(b.windup>0){b.windup-=dt;if(b.windup<=0){b.slam=.4;if(d<92)hitPlayer(b.damage);shake=8;for(let i=0;i<18;i++)particles.push({x:b.x,y:b.y,vx:rand(-135,135),vy:rand(-115,100),life:.55,color:i%2?'#dc7157':'#d1ad75',size:3})}}else if(b.slam>0)b.slam=Math.max(0,b.slam-dt);else{if(d>58){b.x+=vx/d*b.speed*dt;b.y+=vy/d*b.speed*dt}b.attack-=dt;if(b.attack<=0){b.attack=2.6;b.windup=.7}}}
 skillTick(dt);
 for(const g of gems){let dx=p.x-g.x,dy=p.y-g.y,d=Math.hypot(dx,dy)||1;if(d<115){g.vx+=dx/d*230*dt;g.vy+=dy/d*230*dt}g.x+=g.vx*dt;g.y+=g.vy*dt;g.vx*=Math.pow(.08,dt);g.vy*=Math.pow(.08,dt);g.phase+=dt*5;if(d<18){giveXp(g.value);for(let i=0;i<3;i++)particles.push({x:g.x,y:g.y,vx:rand(-35,35),vy:rand(-40,10),life:.25,color:'#9ce0d5',size:2});g.got=true}}
 gems=gems.filter(g=>!g.got);for(const part of particles){part.x+=part.vx*dt;part.y+=part.vy*dt;part.vx*=Math.pow(.2,dt);part.vy*=Math.pow(.2,dt);part.life-=dt}particles=particles.filter(x=>x.life>0);for(const f of floats){f.y-=24*dt;f.life-=dt}floats=floats.filter(f=>f.life>0);
 if(wave<4&&spawned>=waveTotal&&enemies.length===0)clearWave();
 $('#health-fill').style.width=`${clamp(p.hp/p.maxHp,0,1)*100}%`;$('#health-value').textContent=`${Math.max(0,Math.ceil(p.hp))} / ${p.maxHp}`;$('#xp-fill').style.width=`${clamp(p.xp/p.xpNext,0,1)*100}%`;$('#level-value').textContent=`LVL ${p.level}`;$('#kill-value').textContent=kills;$('#stage-label').textContent=`NIGHT ${String(night).padStart(2,'0')} · WAVE ${wave}/4`;
 if(boss)$('#boss-fill').style.width=`${clamp(boss.hp/boss.maxHp,0,1)*100}%`;
}
function draw(){ctx.save();if(shake>0)ctx.translate(rand(-shake,shake),rand(-shake,shake));drawBackground();
 // drifting grave mist
 for(let i=0;i<5;i++){let x=((i*239+elapsed*7*(i%2?1:-1)+W*2)%(W+180))-90,y=110+i*95+Math.sin(elapsed*.3+i)*20;let grad=ctx.createRadialGradient(x,y,2,x,y,105);grad.addColorStop(0,'rgba(64,93,91,.09)');grad.addColorStop(1,'rgba(64,93,91,0)');ctx.fillStyle=grad;ctx.fillRect(x-105,y-45,210,90)}
 // faint ritual circle around the arena center
 ctx.save();ctx.globalAlpha=.075;ctx.strokeStyle='#c8a874';ctx.lineWidth=1;ctx.setLineDash([3,8]);ctx.beginPath();ctx.arc(W/2,H/2,154,0,TAU);ctx.stroke();ctx.setLineDash([]);for(let i=0;i<8;i++){let a=i*TAU/8;ctx.fillRect(W/2+Math.cos(a)*154-2,H/2+Math.sin(a)*154-2,4,4)}ctx.restore();
 for(const g of gems){let bob=Math.sin(g.phase)*2;ctx.save();ctx.translate(g.x,g.y+bob);ctx.globalAlpha=.26;ctx.fillStyle='#77d9d1';ctx.beginPath();ctx.arc(0,0,10,0,TAU);ctx.fill();ctx.globalAlpha=1;pixel(ctx,-3,-4,6,7,'#4a9a98');pixel(ctx,-2,-5,3,7,'#b4e4cb');pixel(ctx,-1,-3,1,2,'#f1e6ba');ctx.restore()}
 enemies.forEach(drawEnemy);if(boss)drawBoss(boss);drawPlayer();
 for(const p of particles){ctx.globalAlpha=clamp(p.life*2.5,0,1);pixel(ctx,p.x,p.y,p.size,p.size,p.color)}ctx.globalAlpha=1;
 for(const f of floats){ctx.globalAlpha=clamp(f.life*2,0,1);ctx.fillStyle=f.color;ctx.font='bold 11px DM Mono, monospace';ctx.textAlign='center';ctx.fillText(f.text,f.x,f.y)}ctx.globalAlpha=1;
 if(state==='title'){// ambient title scene: ominous silhouettes along the edges
  ctx.globalAlpha=.16;for(let i=0;i<7;i++){let x=70+i*135,y=340+Math.sin(i*4)*95;pixel(ctx,x-10,y-23,20,30,'#7d4b43');pixel(ctx,x-8,y-35,16,15,'#98705a');pixel(ctx,x-4,y-29,3,2,'#e1aa65');pixel(ctx,x+3,y-29,3,2,'#e1aa65')}ctx.globalAlpha=1;
 }
 ctx.restore();}
function loop(now){let dt=Math.min((now-last)/1000||0,.04);last=now;update(dt);draw();requestAnimationFrame(loop)}
function startGame(){resetRun();state='playing';ui.title.hidden=true;ui.upgrade.hidden=true;ui.pause.hidden=true;ui.over.hidden=true;ui.help.hidden=true;ui.overlay.hidden=true;ui.hud.hidden=false;ui.helpBtn.hidden=false;ui.mobile.hidden=false;startWave()}
function pauseGame(){if(state==='playing'){state='paused';ui.overlay.hidden=false;ui.pause.hidden=false;[ui.title,ui.upgrade,ui.over,ui.help].forEach(x=>x.hidden=true)}else if(state==='paused'){state='playing';ui.pause.hidden=true;ui.overlay.hidden=true}}
function openHelp(){if(state==='playing')state='help';ui.overlay.hidden=false;ui.help.hidden=false;[ui.title,ui.upgrade,ui.pause,ui.over].forEach(x=>x.hidden=true)}
function closeHelp(){ui.help.hidden=true;if(player&&ui.hud.hidden===false){state='playing';ui.overlay.hidden=true}else{state='title';ui.overlay.hidden=false;ui.title.hidden=false}}
function toTitle(){state='title';ui.hud.hidden=true;ui.mobile.hidden=true;ui.helpBtn.hidden=true;ui.boss.hidden=true;ui.banner.hidden=true;ui.overlay.hidden=false;ui.title.hidden=false;ui.pause.hidden=true;ui.over.hidden=true;ui.upgrade.hidden=true;ui.help.hidden=true;resetRun()}
$('#start-btn').addEventListener('click',startGame);$('#resume-btn').addEventListener('click',pauseGame);$('#pause-btn').addEventListener('click',pauseGame);$('#retry-btn').addEventListener('click',startGame);$('#quit-btn').addEventListener('click',toTitle);$('#home-btn').addEventListener('click',toTitle);$('#help-btn').addEventListener('click',openHelp);$('#close-help').addEventListener('click',closeHelp);
$('#upgrade-cards').addEventListener('click',e=>{let b=e.target.closest('[data-pick]');if(b)chooseUpgrade(+b.dataset.pick)});
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys.add(k);if(k===' '||k==='shift')dash();if(k==='escape'){if(state==='playing'||state==='paused')pauseGame();else if(state==='help')closeHelp()}if(state==='upgrade'&&['1','2','3'].includes(k))chooseUpgrade(+k-1)});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function pointerPos(e){let r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
canvas.addEventListener('pointermove',e=>{let p=pointerPos(e);pointer.x=p.x;pointer.y=p.y;pointer.active=true});canvas.addEventListener('pointerdown',e=>{e.preventDefault();canvas.setPointerCapture(e.pointerId);let p=pointerPos(e);pointer.x=p.x;pointer.y=p.y;pointer.active=true;pointer.down=true;if(state==='playing')playerStrike()});window.addEventListener('pointerup',()=>pointer.down=false);
$('#mobile-attack').addEventListener('pointerdown',e=>{e.preventDefault();if(state==='playing'){pointer.active=false;playerStrike()}});$('#mobile-dash').addEventListener('pointerdown',e=>{e.preventDefault();dash()});
const stickZone=$('#stick-zone'),stickKnob=$('#stick-knob');let stickId=null;
stickZone.addEventListener('pointerdown',e=>{e.preventDefault();stickId=e.pointerId;stickZone.setPointerCapture(stickId);moveStick(e)});stickZone.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e)});function moveStick(e){let r=stickZone.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),m=Math.hypot(dx,dy),max=r.width*.34;if(m>max){dx=dx/m*max;dy=dy/m*max}touch.x=dx/max;touch.y=dy/max;stickKnob.style.transform=`translate(${dx}px,${dy}px)`;touch.active=true}function releaseStick(e){if(e.pointerId===stickId){stickId=null;touch.x=touch.y=0;touch.active=false;stickKnob.style.transform='translate(0,0)'}}stickZone.addEventListener('pointerup',releaseStick);stickZone.addEventListener('pointercancel',releaseStick);
window.addEventListener('blur',()=>{keys.clear();pointer.down=false;touch.x=touch.y=0;if(state==='playing')pauseGame()});
resetRun();ui.overlay.hidden=false;requestAnimationFrame(loop);
function clearWave(){if(state!=='playing')return;ui.banner.hidden=true;upgradeReason='wave';openUpgrade('wave')}
function bossDefeated(){state='playing';ui.banner.hidden=false;$('#banner-title').textContent='THE VEIL RECEDES';$('#banner-sub').textContent='But the night is not yet over';setTimeout(()=>{if(state==='playing')ui.banner.hidden=true;openUpgrade('wave')},1650)}
function showToast(text){ui.toast.textContent=text;ui.toast.hidden=false;toastTimer=1.5}
function endRun(victory){state='dead';ui.banner.hidden=true;ui.boss.hidden=true;ui.overlay.hidden=false;ui.over.hidden=false;[ui.title,ui.upgrade,ui.pause,ui.help].forEach(x=>x.hidden=true);$('#end-title').textContent=victory?'DAWN HAS COME':'YOU HAVE FALLEN';$('#end-copy').textContent=victory?'The dead retreat. For now, your name endures.':'The dead will remember your name.';$('#stat-night').textContent=String(night).padStart(2,'0');$('#stat-kills').textContent=kills;$('#stat-level').textContent=player.level;}
const ENEMY_INFO={zombie:{hp:52,speed:35,damage:10,r:12,color:'#557056',name:'Rotter',xp:1},skeleton:{hp:38,speed:58,damage:8,r:10,color:'#c1b89b',name:'Bonewalker',xp:1},demon:{hp:68,speed:48,damage:13,r:12,color:'#a94f49',name:'Imp',xp:2},wraith:{hp:42,speed:70,damage:9,r:10,color:'#668c96',name:'Wraith',xp:2}};
function drawEnemy(e){
 const bob=Math.sin(elapsed*5+e.phase)*1.5;ctx.save();ctx.translate(e.x,e.y+bob);drawShadow(0,0,e.r+2,5,.55);if(e.flash>0){ctx.globalAlpha=.7;pixel(ctx,-e.r,-e.r,e.r*2,e.r*2,'#fff1cf');ctx.globalAlpha=1}
 if(e.type==='zombie'){
  pixel(ctx,-8,-7,16,15,'#38483b');pixel(ctx,-7,-13,14,9,'#566d51');pixel(ctx,-5,-18,11,8,'#65785b');pixel(ctx,-7,3,5,11,'#475442');pixel(ctx,3,3,5,11,'#343e37');pixel(ctx,-12,-3,5,4,'#536b4c');pixel(ctx,8,-3,5,4,'#465b45');pixel(ctx,-4,-13,3,2,'#dcab69');pixel(ctx,3,-13,3,2,'#dcab69');pixel(ctx,-2,-7,5,2,'#241e1c');pixel(ctx,-10,12,7,3,'#23282a');pixel(ctx,3,12,8,3,'#23282a');
 }else if(e.type==='skeleton'){
  pixel(ctx,-7,-8,14,16,'#99927e');pixel(ctx,-6,-16,12,11,'#d3c9a9');pixel(ctx,-5,-13,3,3,'#30282a');pixel(ctx,2,-13,3,3,'#30282a');pixel(ctx,-2,-7,5,2,'#6e6155');pixel(ctx,-10,-4,4,3,'#c0b49a');pixel(ctx,7,-4,4,3,'#c0b49a');pixel(ctx,-5,6,4,8,'#aaa18d');pixel(ctx,2,6,4,8,'#8f8777');pixel(ctx,-8,13,6,2,'#352f2d');pixel(ctx,3,13,6,2,'#352f2d');pixel(ctx,7,-8,3,17,'#665449');pixel(ctx,5,-10,7,4,'#88755e');
 }else if(e.type==='demon'){
  pixel(ctx,-9,-6,18,16,'#743b3c');pixel(ctx,-7,-14,14,11,'#ab5148');pixel(ctx,-7,-18,4,7,'#d07656');pixel(ctx,3,-18,4,7,'#d07656');pixel(ctx,-5,-12,3,3,'#ffd477');pixel(ctx,3,-12,3,3,'#ffd477');pixel(ctx,-3,-5,7,3,'#321f27');pixel(ctx,-13,-3,5,5,'#854442');pixel(ctx,8,-3,5,5,'#854442');pixel(ctx,-7,8,5,7,'#512f36');pixel(ctx,3,8,5,7,'#512f36');
 }else{
  ctx.globalAlpha=.42;ctx.fillStyle='#77b9be';ctx.beginPath();ctx.ellipse(0,0,13,18,0,0,TAU);ctx.fill();ctx.globalAlpha=1;pixel(ctx,-8,-10,16,17,'#3f6570');pixel(ctx,-6,-15,12,10,'#709ca0');pixel(ctx,-5,-12,3,3,'#c6f0da');pixel(ctx,3,-12,3,3,'#c6f0da');pixel(ctx,-6,5,4,10,'#345561');pixel(ctx,3,5,4,10,'#345561');
 }
 // tiny health bar when hurt
 if(e.hp<e.maxHp){ctx.fillStyle='#080a0d';ctx.fillRect(-12,-24,24,3);ctx.fillStyle='#bd5e51';ctx.fillRect(-12,-24,24*clamp(e.hp/e.maxHp,0,1),2)}
 ctx.restore();
}
})();
