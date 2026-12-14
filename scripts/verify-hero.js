// 선택형 브라우저 회귀 테스트: npm install --no-save --package-lock=false playwright
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const project=fileURLToPath(new URL('../',import.meta.url));
let server,browser;
try {
  let url=process.env.HERO_TEST_URL;
  if(!url) url=await new Promise((resolve,reject)=>{
    server=spawn(process.execPath,['dist/server.cjs','--port','0'],{cwd:project,windowsHide:true});
    const timer=setTimeout(()=>reject(Error('Server startup timed out')),10000);
    server.once('error',error=>{clearTimeout(timer);reject(error);});
    server.stdout.on('data',data=>{const match=String(data).match(/http:\/\/127\.0\.0\.1:\d+\//);if(match){clearTimeout(timer);resolve(match[0]);}});
  });
  browser=await chromium.launch({executablePath:process.env.HERO_TEST_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:1000}});
  page.setDefaultTimeout(8000);
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  await page.goto(url);await page.waitForFunction(()=>window.PD?.state);
  const animations=await page.evaluate(async()=>{
    const response=await fetch('assets/hero_atlas.json');const atlas=await response.json();
    const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src='assets/hero_atlas.png';});
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
    return Object.fromEntries(Object.entries(atlas.anims).map(([name,frames])=>{
      const unique=new Set(frames.map(([x,y,w,h])=>{let hash=2166136261;for(const b of ctx.getImageData(x,y,w,h).data)hash=Math.imul(hash^b,16777619);return hash>>>0;}));
      return [name,{count:frames.length,unique:unique.size}];
    }));
  });
  assert.equal(Object.keys(animations).length,8);
  for(const [name,frames]of Object.entries(animations)){assert.equal(frames.count,8,name);assert.equal(frames.unique,8,name);}
  const expected=await page.evaluate(()=>{
    const state=window.PD.state;
    state.hero.appearance={head:'ponytail',eyes:'sharp',clothes:'mage',sword:'great'};
    state.hero.costumes={owned:['skin_default','skin_paladin','aura_none','circle_none'],skin:'skin_paladin',aura:'aura_none',circle:'circle_none'};
    state.codex.costumes={skin_paladin:{unlocked:true,engraveLv:2,count:1}};
    state.hero.gold=123456;state.hero.sword.enhanceLevel=4;state.maxStage=37;
    window.PD.save();return {stats:window.PD.stats(),sword:state.hero.sword,armor:state.hero.armor};
  });
  await page.reload();await page.waitForFunction(()=>window.PD?.state);
  const migrated=await page.evaluate(()=>{
    const state=window.PD.state;return {hasAppearance:'appearance'in state.hero,costumes:state.hero.costumes,costumeEntry:state.codex.costumes.skin_paladin,gold:state.hero.gold,maxStage:state.maxStage,sword:state.hero.sword,armor:state.hero.armor,stats:window.PD.stats()};
  });
  assert.equal(migrated.hasAppearance,false);assert.equal(migrated.costumes.skin,'skin_paladin');assert.equal(migrated.costumeEntry.engraveLv,2);
  assert.equal(migrated.gold,123456);assert.equal(migrated.maxStage,37);assert.deepEqual(migrated.sword,expected.sword);assert.deepEqual(migrated.armor,expected.armor);assert.deepEqual(migrated.stats,expected.stats);
  await page.getByRole('button',{name:'⚔️ 게임 시작 [Enter]',exact:true}).click();await page.getByRole('button',{name:/영웅 코스튬 상점/}).click();
  assert.equal(await page.locator('.appearance-editor').count(),0);
  assert.equal(await page.getByText('영웅 꾸미기',{exact:true}).count(),0);
  await page.locator('.costume-card').filter({hasText:'칠흑의 암흑기사'}).getByRole('button',{name:/구매/}).click();
  const purchase=await page.evaluate(()=>({costumes:window.PD.state.hero.costumes,gold:window.PD.state.hero.gold}));
  assert.equal(purchase.costumes.skin,'skin_dark_knight');assert(purchase.costumes.owned.includes('skin_paladin'));assert.equal(purchase.gold,73456);
  await page.getByRole('button',{name:'닫기 [ESC]',exact:true}).click();
  await page.getByRole('button',{name:/모험가 도감 & 수집 보상/}).click();
  await page.getByRole('button',{name:/코스튬 \(/}).click();await page.locator('.ccard').filter({hasText:'백은의 성기사'}).waitFor();
  await page.getByRole('button',{name:'닫기 [ESC]',exact:true}).click();
  await page.locator('#scene-menu').getByRole('button',{name:/던전 입장/}).click();
  await page.locator('#scene-battle.active').waitFor();assert(await page.locator('#hero-battle-canvas').isVisible());
  assert.equal(requests.some(url=>url.includes('hero_parts')),false);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({animations,removedPartSelector:true,legacyCostumesAndEquipmentPreserved:true,costumePurchase:true,costumeCodex:true,battle:true,errors},null,2));
} finally {if(browser)await browser.close();if(server)server.kill();}
