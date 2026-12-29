window.EUIntro = c => {
  const el = document.getElementById('intro'), api = { on: false }, { C, W } = c, T = k => c.t(TX[k]);
  const TX = {
    skip: { zh: '略過', en: 'Skip' }, log: { zh: '字幕紀錄', en: 'Transcript' }, name: { zh: '開場介紹', en: 'Introduction' }, next: { zh: '點一下畫面：下一句', en: 'Tap the screen for the next line' },
    ch: { zh: ['歐盟是什麼', '法律怎麼來', '你是誰', '你要做什麼', '第一步'], en: ['What is the EU?', 'How a law is made', 'Who you are', 'Your job', 'Your first step'] },
    st: { zh: ['執委會提案', '議會投票', '理事會投票'], en: ['Commission proposes', 'Parliament votes', 'Council votes'] }
  };
  const glide = (a, b, a2, b2, s) => t => { let k = Math.min(1, t / s); k = k * k * (3 - 2 * k); const m = (p, q) => p.map((v, i) => v + (q[i] - v) * k); return [m(a, a2), m(b, b2)]; };
  const RD = { commission: { zh: '你代表整個歐盟，不是某一個國家。你負責寫草案。', en: 'You serve the whole EU, not one country, and you write the draft.' }, mep: { zh: '你在斯洛伐克當選，要寫修正案，也要投票。', en: 'Voters in Slovakia elected you. You write amendments and vote.' }, minister: { zh: '你到布魯塞爾開會，代表自己國家的政府投票。', en: 'You come to Brussels to vote for your own government.' }, president: { zh: '你領導整個執委會。三關都能出主意，但大家對你更嚴格。', en: 'You lead the Commission. You can advise at every step, but people expect more from you.' } };
  function script(o) {
    const L = [], add = (ch, bg, zh, en, x) => L.push({ ch, bg, t: { zh, en }, ...x }), is = o.issue, touch = c.touch;
    add(0, 'in_europe', '這裡是歐洲。27 個國家組成了「歐洲聯盟」，簡稱歐盟。', 'This is Europe. 27 countries form the European Union, the EU.');
    add(0, 'in_europe', '每國都有自己的政府，但有些事一起做比較好，所以訂了共同的法律。', 'Each has its own government, but some things work better together, so they share laws.');
    add(0, 'in_town', '新手機都用同一種充電孔，包裝食品要標出過敏原，這些都是歐盟的規定。', 'New phones share one charging port, and packaged food lists allergens. Both are EU rules.');
    add(1, glide([0, 3.4, 9], [0, 2.6, -4], [0, 4.4, 4], [0, 2.2, -10], 7), '歐盟的法律怎麼來？通常要過三關。', 'How is an EU law made? Usually in three steps.');
    add(1, glide([-13.4, 3.6, 3.4], [-23, 1.2, -2], [-15.6, 2.7, 1.6], [-24, 1.2, -3], 8), '第一關是「執委會」，為整個歐盟著想，負責寫草案。', 'Step one is the Commission. It works for the whole EU and writes the draft.', { st: 0 });
    add(1, glide([-8, 5.4, -14], [0, .6, -28], [5, 4.6, -16], [0, 1, -32], 8), '第二關是「歐洲議會」，720 位民選議員修改草案，再投票。', 'Step two is Parliament. Its 720 elected members change the draft, then vote.', { st: 1 });
    add(1, glide([13.6, 4.6, 6], [23, .4, -.4], [15, 3.4, 4], [24, .6, -.4], 8), '第三關是「歐盟理事會」，27 國的部長代表政府投票。', 'Step three is the Council, where ministers from all 27 countries vote.', { st: 2 });
    add(1, null, is && is.councilRule === 'unanimity' ? '這次的議題很特別：27 國要全部贊成，一國反對就過不了。' : '議會和理事會都同意，法律才會成立。', is && is.councilRule === 'unanimity' ? 'This issue is special: all 27 must agree, and one "no" can stop it.' : 'The law passes only if Parliament and the Council both agree.', { st: 3 });
    if (!is) { add(2, 'in_europe', '在這個遊戲裡，你可以當執委會官員、歐洲議會議員，或一個國家的部長。', 'In this game you can be a Commission officer, a Member of the European Parliament or a national minister.');
      add(3, 'in_town', '你要負責其中一關，再說服其他人，讓法律通過。你的選擇會決定結局。', 'You run one step and persuade the others, so the law can pass. Your choices decide the ending.'); return L; }
    const p = W.player.position, a = W.player.rotation.y, f = (d, s, y) => [p.x + Math.sin(a) * d + Math.cos(a) * s, y, p.z + Math.cos(a) * d - Math.sin(a) * s], bgP = 'is_' + is.id, r = o.role, i = o.ri;
    const me = o.fresh ? glide(f(3.4, 1.5, 1.5), f(0, -.1, 1.2), f(2.3, .7, 1.6), f(0, 0, 1.3), 9) : bgP;
    add(2, me, `這就是你：${r.name.zh}。`, `This is you: ${r.name.en}.`, { me: 1, big: r.name });
    add(2, o.fresh ? null : bgP, (RD[r.id] || r.desc).zh, (RD[r.id] || r.desc).en, { me: 1, big: r.name });
    add(3, bgP, `你的任務：${is.title.zh}。${is.short.zh}`, `Your task: ${is.title.en}. ${is.short.en}`, { big: is.title });
    if (i < 3) add(3, bgP, `「${['執委會提案', '議會投票', '理事會投票'][i]}」由你決定。另外兩關，你要去說服負責的人。`, `You decide ${['the Commission proposal', 'the Parliament vote', 'the Council vote'][i]}. For the other two steps, persuade the people in charge.`, { st: i, mine: 1 });
    else add(3, bgP, '三關你都能給建議，但表決要靠大家支持。', 'You can advise at all three steps, but the votes need support.', { st: 3 });
    add(3, bgP, '你的選擇會影響經濟、民意、合作。任何一個掉到 0，任務就提早失敗。', 'Your choices move Economy, Public support and Cooperation. If one falls to 0, your task ends early.', { mt: 1 });
    const g = o.goal, n = g && W.items.find(q => q.key === g), h = n && n.npc ? n.npc.userData.home : 0, q = (d, s, y) => [n.x + Math.sin(h) * d + Math.cos(h) * s, y, n.z + Math.cos(h) * d - Math.sin(h) * s];
    if (n) { const N = C.characters[g]; add(4, o.fresh ? glide(q(4.2, 1.4, 2.1), q(0, 0, 1.7), q(3, .6, 1.9), q(0, 0, 1.6), 8) : bgP, `第一步，去找${N.name.zh}。跟著金色箭頭走，走近就能對話。`, `First, find ${N.name.en}. Follow the gold arrow, and talk when you are close.`, { goal: 1 }); }
    add(4, null, '迷路了，就按「帶我過去」。忘了怎麼玩，設定裡有圖文教學。', 'If you are lost, press "Take me there". The picture guide is in Settings.', { goal: 1 });
    return L;
  }
  let S = [], i = -1, left = 0, age = 0, lock = 0, layer = 0, bgNow = null, end = null;
  const star = '<svg viewBox="-12 -12 24 24"><path d="M0-10 2.4-3.2H9.5L3.8 1.2 5.9 8.1 0 3.9-5.9 8.1-3.8 1.2-9.5-3.2H-2.4z"/></svg>';
  const need = s => { const n = c.t(s.t).length; return (c.lang() === 'zh' ? 1.4 + n * .088 : 1.4 + n * .036) * [1.35, 1, .8, .8][c.SET.txt]; };
  api.length = () => S.reduce((a, s) => a + need(s), 0);
  api.lines = script; // 錄配音時列出全部台詞
  api.play = (o, cb) => {
    S = script(o); i = -1; end = cb; api.on = true; lock = .5; bgNow = null; layer = 0;
    el.innerHTML = `<div class="bg"></div><div class="bg"></div><div class="sh"></div><div class="top"><div class="ch"></div><div class="bt"><button data-i="log">${T('log')}</button><button data-i="skip">${T('skip')} ▸▸</button></div></div><div class="low"><div class="ex"></div><p class="cap" aria-live="polite"></p><div class="pg">${S.map(() => '<i><u></u></i>').join('')}</div><small>${T('next')}</small></div>`;
    el.hidden = false; go();
  };
  function go() {
    if (++i >= S.length) return stop(); const s = S[i], b = el.querySelectorAll('.bg'); left = need(s); age = 0; c.say && c.say(c.t(s.t)).then(d => { if (d && api.on && S[i] === s) left = d + .4; });
    if (s.bg && s.bg !== bgNow) { bgNow = s.bg; if (typeof s.bg === 'string') { layer ^= 1; b[layer].style.backgroundImage = `url(img/art/${s.bg}.webp)`; b[layer].className = 'bg on z' + i % 2; b[layer ^ 1].className = 'bg'; } else { b.forEach(e => e.className = 'bg'); W.cine(s.bg, { me: s.me, goal: s.goal }); } }
    el.querySelector('.ch').innerHTML = `${star}<b>${T('ch')[s.ch]}</b>`; const cp = el.querySelector('.cap'), tx = c.t(s.t); cp.textContent = tx; cp.classList.remove('in'); void cp.offsetWidth; cp.classList.add('in');
    el.querySelector('.ex').innerHTML = (s.big ? `<h2>${c.t(s.big)}</h2>` : '') + (s.st !== undefined ? `<ol>${T('st').map((t, k) => `<li class="${k === s.st || s.st === 3 ? 'on' : ''}"><i data-n="${k + 1}">${k + 1}</i>${t}</li>`).join('')}</ol>` : '') + (s.mt ? `<ol class="mt">${['eco', 'pub', 'coop'].map(k => `<li class="on">${c.u(k)}<u></u></li>`).join('')}</ol>` : '');
    el.querySelectorAll('.pg i').forEach((e, k) => e.className = k < i ? 'd' : ''); c.log(T('name') + '・' + T('ch')[s.ch], tx);
  }
  function stop() { if (!api.on) return; api.on = false; c.hush && c.hush(); el.hidden = true; el.innerHTML = ''; const e = end; end = null; e && e(); }
  api.next = () => { if (age > .25 && lock <= 0) { c.click(); go(); } }; api.skip = stop;
  api.tick = dt => { lock -= dt; age += dt; left -= dt; const e = el.querySelectorAll('.pg u')[i]; if (e) e.style.width = Math.min(100, 100 * age / (age + Math.max(0, left))) + '%'; if (left <= 0 && c.SET.auto) go(); };
  api.key = k => { if (['Space', 'Enter', 'KeyE', 'ArrowRight'].includes(k)) api.next(); else if (k === 'Escape') { if (lock <= 0) stop(); } else if (k === 'KeyL') c.openLog(); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return api.next(); b.blur(); c.click(); b.dataset.i === 'skip' ? stop() : c.openLog(); });
  return api;
};
