// v65：快速模式、秘密任務、支持度條、三方協商、大家對「你」的議論。不碰畫面，node 也能跑
(function (root) {
  const L = root.EULogic, T = (zh, en) => ({ zh, en }), rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
  // 快速模式的星級數字：每關談的人比較少，每次談一輪
  const QS = [null,
    { ...L.STAR[1], talks: 3, cou: 2, scout: 1, gain: [0, 1, 1, 1], hit: 1, cand: 2 },
    { ...L.STAR[2], talks: 3, cou: 2, scout: 1, gain: [-2, 1, 1, 1], hit: 1, cand: 3 },
    { ...L.STAR[3], talks: 3, cou: 2, scout: 1, gain: [-3, 1, 1, 1], hit: 3, cand: 4 }];
  L.QSTAR = QS; L.setS(g => (g.quick ? QS : L.STAR)[g.star || 1]);
  // ---- 秘密任務 ----
  const MIS = [
    { id: 'eco60', k: 'eco', min: 55, q: 72, t: T('保住本國工作：結束時經濟要有 {n} 以上。', 'Protect jobs at home: finish with Economy at {n} or more.') },
    { id: 'pub60', k: 'pub', min: 60, q: 84, t: T('選民在看：結束時民意要有 {n} 以上。', 'Voters are watching: finish with Public support at {n} or more.') },
    { id: 'coop60', k: 'coop', min: 60, q: 80, t: T('不要和鄰國吵翻：結束時合作要有 {n} 以上。', 'Stay friends with the neighbours: finish with Cooperation at {n} or more.') },
    { id: 'y20', y: 20, t: T('一定要通過，而且理事會至少要有 20 國贊成。', 'It must pass, with at least 20 countries in favour in the Council.') },
    { id: 'eco50', k: 'eco', min: 50, pass: 1, t: T('可以讓步，但法案要過，而且經濟不能低於 50。', 'You may give way, but the law must pass and Economy must not end below 50.') },
    { id: 'pub55', k: 'pub', min: 55, q: 76, t: T('寧可法案不過，也不要犧牲民意：民意要有 {n} 以上。', 'Better no law than angry voters: finish with Public support at {n} or more.') }];
  L.MIS = MIS; L.misOf = (id, qk) => { const m = MIS.find(q => q.id === id); if (!m) return null; const min = qk && m.q || m.min, f = s => s.replace('{n}', min); return { ...m, min, t: T(f(m.t.zh), f(m.t.en)) }; };
  L.misPick = (C, g, last) => pick(MIS.filter(m => m.id !== last && !(m.y && (g.quick || L.unanimity(C, g))) && !(g.quick && m.pass))).id;
  L.misOk = (id, m, pass, states, qk) => { const q = L.misOf(id, qk); return q.y ? pass && states >= q.y : m[q.k] >= q.min && (!q.pass || pass); };
  const rate = L.rating; L.rating = (g, id) => { const r = rate(g, id); if (!g.misOk) return r; const s = r.score + 5; return { ...r, score: s, grade: s >= 82 ? 'S' : s >= 74 ? 'A' : s >= 55 ? 'B' : 'C' }; };
  // ---- 支持度條：一星全部看得到；其他星級只看得到談過、或打聽到可靠消息的人 ----
  L.knows = (g, b) => g.star === 1 || !!g.asked[b] || g.notes.some(n => n.b === b && !n.rum && n.o && Object.values(g.tags).includes(n.o));
  L.sup = (C, g, st) => {
    if (st === 'parliament') { const o = { yes: 0, no: 0, hid: 0, n: 0 }; for (const b of C.parliamentBlocs) if (!L.knows(g, b.key)) { o.hid += b.seats; o.n++; } else o[L.isYes(C, g, b.key) ? 'yes' : 'no'] += b.seats; return o; }
    const o = { yes: 0, no: 0, hid: 0, py: 0, pn: 0, n: 0 }, tot = C.council.countries.reduce((n, c) => n + c.pop, 0); for (const c of C.council.countries) { const w = c.pop / tot * 100; if (!L.knows(g, c.bloc)) o.hid++; else if (L.isYes(C, g, c.bloc)) { o.yes++; o.py += w; } else { o.no++; o.pn += w; } } o.n = C.council.blocs.filter(b => !L.knows(g, b.key)).length; return o; };
  // ---- 三方協商：看出哪一邊真的不能讓 ----
  const TRI = { topics: [
    [T('加強保護民眾', 'stronger protection for the public'), T('成本不能太高', 'costs that stay low')],
    [T('三年內全部做到', 'everything done within three years'), T('給各國八年慢慢做', 'eight years for countries to adapt')],
    [T('由歐盟統一檢查', 'checks run by the EU'), T('各國自己檢查', 'checks run by each country')],
    [T('每年公開報告', 'a public report every year'), T('不要增加太多文件', 'less paperwork')]],
    ep: [[T('議會代表說：「少了這一條，我的議員不會投票。」理事會代表說：「我們希望這樣寫……不過可以再談。」', 'Parliament\'s negotiator: "Without this, my members will not vote for it." The Council\'s negotiator: "We would like our wording... but we can talk."')], [T('理事會代表講了十分鐘，聲音很大。議會代表只說一句：「我已經在電視上答應大家了。」', 'The Council\'s negotiator speaks loudly for ten minutes. Parliament\'s negotiator says one thing: "I have already promised this on television."'), T('理事會代表一直看手錶。議會代表把筆蓋蓋上，不再寫字。', 'The Council\'s negotiator keeps checking the time. Parliament\'s negotiator puts the cap on the pen and stops writing.')]],
    cou: [[T('理事會代表說：「少了這一條，很多國家會投反對。」議會代表說：「我們比較喜歡原本的寫法，但可以商量。」', 'The Council\'s negotiator: "Without this, many countries will vote no." Parliament\'s negotiator: "We prefer our version, but we are open."')], [T('議會代表拍了桌子。理事會代表很小聲：「昨天晚上，有十五個首都打電話給我。」', 'Parliament\'s negotiator bangs the table. The Council\'s negotiator says quietly: "Fifteen capitals rang me last night."'), T('議會代表講了三個故事。理事會代表只把一張簽了很多名字的紙推過來。', 'Parliament\'s negotiator tells three stories. The Council\'s negotiator just slides over a page full of signatures.')]] };
  L.triNew = g => { const f = Math.random() < .5 ? 'ep' : 'cou', l = TRI.topics.filter((_, i) => !(g.triUsed || []).includes(i)), q = pick(l), i = TRI.topics.indexOf(q); (g.triUsed = g.triUsed || []).push(i); return { f, t: q, clue: pick(TRI[f][Math.random() < L.S(g).subtle ? 1 : 0]) }; };
  const TFX = { good: { eco: 0, pub: 1, coop: 2 }, bad: { eco: 0, pub: -2, coop: -4 }, mid: { eco: -2, pub: 0, coop: 1 } };
  L.triPick = (C, g, q, how) => { const r = how === 'mid' ? 'mid' : how === q.f ? 'good' : 'bad', ks = C.council.blocs.map(b => b.key).sort((a, b) => L.support(C, g, a) - L.support(C, g, b)); if (r === 'bad' || r === 'good' && g.quick) { const b = r === 'good' ? ks.find(k => !L.isYes(C, g, k)) || ks[0] : [...ks].reverse().find(k => L.isYes(C, g, k)) || ks[0]; g.extra[b] = (g.extra[b] || 0) + (r === 'good' ? 1 : -1); } g.log.push({ t: 'tri', how, r }); L.note(g, { k: 'tri', r, fx: TFX[r], t: q.t[q.f === 'ep' ? 0 : 1], f: q.f }); return { r, fx: TFX[r], out: L.apply(g, TFX[r]) }; };
  L.TFX = TFX;
  // ---- 大家把你當成一個真的人：me 是你真的做過的事 ----
  // c：什麼時候會被說；l：[甲, 乙]；兩個人在背後小聲說，不會提到「遊戲」
  const h = () => new Date().getHours(), day = () => new Date().getDay();
  const G = (c, a, b, ea, eb) => ({ c, l: T([a, b], [ea, eb]) });
  const GOS = [
    G(m => h() < 5, '都幾點了，那個人還沒回家？', '燈一直亮著。我有點擔心。', 'Do you know what time it is? And they are still here?', 'The light never goes off. I am a little worried.'),
    G(m => h() >= 5 && h() < 8, '這麼早就來了？', '說不定是整晚沒睡。你看眼睛。', 'Here this early?', 'Or up all night. Look at those eyes.'),
    G(m => h() >= 22, '這麼晚了還在忙。', '嘴上說「再一下就好」，每次都不是一下。', 'Still at it, this late.', '"Just a bit longer." It is never just a bit.'),
    G(m => day() === 0 || day() === 6, '週末欸，怎麼還來？', '可能是真的喜歡這裡吧。', 'It is the weekend. Why come in?', 'Maybe they really like it here.'),
    G(m => m.fast > 14, '我講到一半，那個人就點頭了。', '我也是。我懷疑根本沒在聽。', 'I was halfway through a sentence and got a nod.', 'Same here. I doubt anyone was listening.'),
    G(m => m.fast > 14, '要不要在文件裡夾一張「請我喝咖啡」？', '試試看。我猜會直接簽名。', 'Shall I hide "buy me a coffee" in the file?', 'Try it. I bet it gets signed.'),
    G(m => m.slow > 3, '剛才站在那裡想了好久。', '至少有在想。上一個人連想都沒想。', 'That was a long silence just now.', 'At least there was some thinking. The last one never bothered.'),
    G(m => m.gap > 3, '你看，回來了。好幾天沒看到人。', '我還以為不會再來了。', 'Look who is back. It has been days.', 'I thought we had lost them for good.'),
    G(m => m.n > 5, '又來了。這個月第幾次了？', '不知道，但警衛已經不看證件了。', 'Here again. How many times is that?', 'No idea. Security has stopped checking the badge.'),
    G(m => m.away, '剛剛人去哪了？話講到一半就不見了。', '別問。回來就好。', 'Where did they go? Gone in the middle of a talk.', 'Do not ask. They came back, that is enough.'),
    G(m => m.lose > m.win && m.lose > 1, '上次輸得很慘，還敢來。', '所以我才有點佩服。', 'After losing like that, still coming back.', 'That is exactly why I am impressed.'),
    G(m => m.win > 2, '聽說最近很順？', '順的時候才要小心。我看過太多了。', 'Things are going well for them, I hear.', 'That is when you should be careful. I have seen it before.'),
    G(m => m.broke > 0, '你也被答應過？', '答應過，然後就沒有然後了。', 'You got a promise too?', 'I did. And that was the last I heard of it.'),
    G(m => m.kept > 2, '答應我的事，真的做到了。', '在這棟樓裡？那要拍照留念。', 'They promised me something, and it actually happened.', 'In this building? Take a photo.'),
    G(m => m.redo > 1, '我有一種怪怪的感覺。這場會是不是開過了？', '你也這樣覺得？那個人好像早就知道我要說什麼。', 'I have a strange feeling. Have we had this meeting before?', 'You too? It is as if they knew what I would say.'),
    G(m => m.arg.money > 8 && m.arg.money > m.arg.voters, '每次開口都是錢、錢、錢。', '你昨天不也是？', 'It is always money, money, money.', 'So were you yesterday.'),
    G(m => m.arg.voters > 8 && m.arg.voters > m.arg.law, '那個人很會講普通家庭的故事。', '我聽到差點哭了。然後我想到預算。', 'They tell a good story about ordinary families.', 'I almost cried. Then I remembered the budget.'),
    G(m => m.arg.law > 8 && m.arg.law > m.arg.money, '什麼事都要翻條文。', '這種人在這裡才活得久。', 'Always opening the treaty.', 'That is how you last in this place.'),
    G(m => m.help > 2, '昨天影印機壞掉，居然有人留下來幫忙。', '就是那個人？我改觀了。', 'The copier broke yesterday and someone stayed to help.', 'Was it them? I may have to change my mind.'),
    G(m => m.nohelp > 2, '我請那個人幫個小忙，說沒空。', '然後在大廳站了三分鐘。', 'I asked for a small favour. "No time."', 'And then stood in the lobby for three minutes.'),
    G(m => m.gl > 5, '那個人會去查不懂的詞。', '真的？我在這裡十年了都沒查。', 'They look up the words they do not know.', 'Really? Ten years here and I never have.'),
    G(m => true, '你覺得那個人怎麼樣？', '還不知道。我在等第一次吵架。', 'What do you make of them?', 'Too early to say. I am waiting for the first argument.'),
    G(m => true, '那個人午餐都一個人吃嗎？', '你想找人家一起吃，就直接去說啊。', 'Do they always have lunch alone?', 'If you want to join them, go and ask.'),
    G(m => true, '小聲一點，會聽到的。', '聽到就聽到。我又沒說壞話。……很壞的那種。', 'Keep your voice down, they can hear.', 'So what? I said nothing bad. Not very bad.'),
    G(m => true, '我跟你賭，這次會過。', '賭什麼？上次的薯條你還沒請。', 'I bet you this one passes.', 'Bet what? You still owe me fries from last time.')];
  L.gossip = (me, used) => { const l = GOS.map((q, i) => i).filter(i => !used.includes(i) && GOS[i].c(me)), s = l.filter(i => i < GOS.length - 4), i = s.length && Math.random() < .8 ? pick(s) : l.length ? pick(l) : -1; if (i < 0) return null; used.push(i); return GOS[i].l; }; L.GOS = GOS;
  // 直接對你說的話（固定的人說，之後可以配音）
  L.DIRECT = [
    { k: 'guide', c: m => m.gap > 3, t: T('好幾天沒看到你了。身體還好嗎？', 'I have not seen you for days. Are you all right?') },
    { k: 'guide', c: m => h() < 5, t: T('現在都半夜了。你明天沒有事嗎？……我不是要管你，只是問一下。', 'It is the middle of the night. Nothing on tomorrow? I am not telling you what to do. Just asking.') },
    { k: 'intern', c: m => m.fast > 14, t: T('你講話跟走路都好快。你在趕什麼嗎？', 'You talk fast and you walk fast. Are you in a hurry?') },
    { k: 'intern', c: m => m.lose > 0, t: T('上次沒過，大家都在說你。不過……也有人說你很努力。是我說的。', 'After last time, everyone talked about you. Someone said you tried hard. That was me.') },
    { k: 'coreper', c: m => m.redo > 1, t: T('奇怪，我覺得這段話我跟你講過。你也有這種感覺嗎？', 'Strange. I feel I have said this to you before. Do you feel it too?') },
    { k: 'lobbyist', c: m => m.broke > 0, t: T('我聽說你答應別人的事沒有做到。放心，我不會說出去。大家都知道了。', 'I hear you broke a promise. Do not worry, I will not tell anyone. Everyone knows already.') },
    { k: 'cabinet', c: m => m.win > 2, t: T('你最近做得不錯。我只說一次，所以請記得。', 'You have been doing well. I will only say this once, so remember it.') }];
  // ---- 隱藏結局：羅蘭的真面目 ----
  L.ROL = { need: 5, ask: T('你還會選一樣的嗎？', 'Would you choose the same again?'),
    a: [T('大家都走了。你也該回家了吧。', 'Everyone has left. You should be going home too.'), T('不用緊張。今天沒有投票，我也不是來搶你的票。', 'Relax. There is no vote today, and I am not here to take one from you.'), T('我只是想看看你。不是看你的職稱，是看你。', 'I just wanted a look at you. Not your job title. You.'),
      T('同一場會，你來過很多次了。別人只覺得怪怪的，我記得。', 'You have been in the same meeting many times. The others only find it odd. I remember.'), T('你每次回來，都換一句話、換一個人、換一個承諾。', 'Each time you come back with a new line, a new person, a new promise.'), T('我以前也是這樣。', 'I used to do the same.'),
      T('我也帶過一個法案。差四票。那天晚上我把每一句話都重新想過，想到天亮。', 'I had a bill once. Four votes short. That night I went over every sentence until it got light.'), T('然後我發現一件事：投反對的人不是壞人。有人怕工廠關門，有人怕回家沒辦法交代。', 'Then I saw something. The people who voted no were not villains. Some feared for a factory. Some could not explain it at home.'), T('所以我換了一邊坐。總要有人問「真的嗎」。', 'So I changed sides. Someone has to ask, "Are you sure?"'),
      T('外面那些法律，過了就是過了。四億多人要跟它一起生活，沒有人能回到昨天。', 'Out there, once a law passes, it has passed. Hundreds of millions of people live with it, and nobody goes back to yesterday.'), T('我想問你。不是問這裡的你，是問等一下要去睡覺、明天要早起的那個你。', 'Let me ask you. Not the you in this building. The you who will go to bed soon and has to get up tomorrow.'), T('如果只能選一次，', 'If you could only choose once,')],
    yes: [T('那你比我勇敢。', 'Then you are braver than I was.'), T('下次見面，我還是會反對你。這樣你才會做得更好。', 'Next time I will oppose you again. That is how you get better.')], no: [T('誠實的答案。我投你一票。', 'An honest answer. You have my vote.'), T('那就把今天想通的事，帶到外面去用。', 'Then take what you worked out today, and use it out there.')],
    z: T('燈我來關。你先走吧，路上小心。', 'I will get the lights. You go first. Get home safely.'),
    end: { id: 'hid_roland', kind: 'special', title: T('羅蘭的真面目', 'The real Roland'), text: T('你一直以為他是對手。其實他是唯一一個，每次都記得你的人。', 'You thought of Roland as your rival. It turns out he was the only one who remembered you every time.') } };
  const CALL = { commission: T('抱歉這麼晚打來。主席明天早上就要看草案，我們一個字都還沒定。你有一個晚上的時間。', 'Sorry to ring so late. The President wants to see a draft in the morning, and we have not agreed a single word. You have one night.'), mep: T('抱歉這麼晚打來。明天早上政治團體要開會，大家都在問你支不支持。你有一個晚上的時間。', 'Sorry to ring so late. The group meets in the morning, and everyone is asking where you stand. You have one night.'), minister: T('部長，抱歉這麼晚打來。明天早上布魯塞爾要開會，我們的立場還沒定。你有一個晚上的時間。', 'Minister, sorry to ring so late. Brussels meets in the morning, and we still have no position. You have one night.') };
  L.CALL = r => CALL[r] || CALL.commission;
  // ---- 畫面上的字 ----
  Object.assign(L.TX.zh, { mis: '秘密任務', misGo: '知道了', misY: '任務達成', misN: '任務沒有達成', misB: '達成的話，總分加 5。', misNow: '現在 {n}', misT: { commission: '主席辦公室的指示', mep: '你的政治團體的指示', minister: '布拉提斯拉瓦給你的指示' }, misNote: '這張只有你看得到。',
    later: '三個月後……', laterG: '茶水間裡，有人在說你', goss: '旁邊有人在小聲說你', callT: '深夜的電話', callB: '我馬上處理', callS: '晚上 11 點 42 分',
    q3: '快速模式', q3D: '隨機抽 3 個議題，約 10 分鐘。每一關直接帶你去。', q3R: '第一次建議玩這個', one: '完整模式', oneD: '一個議題，走遍整棟大樓，約 12～15 分鐘。', qNo: '第 {n}／3 個議題', qGo: '開始', qNext: '下一個議題', qEnd: '看這一輪的結果', qWho: '投票前還能談 {n} 次。要找誰？', qVote: '不談了，開始投票', qEndT: '這一輪的結果', qLearn: '這一輪你學到了', again3: '再玩一輪',
    supE: '議會', supC: '理事會', supS: '席', supCn: '國', supP: '人口', supU: '？＝還不知道 {n} 派', supB: '反對 {n} 國、人口 {p}%。4 國以上而且人口超過 35%，就能擋下。', supA: '這個議題要 27 國全部同意。',
    triT: '三方協商', triL: '議會和理事會的版本不一樣，執委會在中間協調。兩邊同意同一份文字，才能繼續。', triN: '第 {a}／{b} 輪', triE: '議會要', triC: '理事會要', triO: ['接受議會版本', '接受理事會版本', '各退一步'], triR: { good: '你看對了。真正不能讓的那一邊點頭，另一邊也接受了。', bad: '你選了可以談的那一邊。真正不能讓的人把文件收起來，臉色很難看。', mid: '兩邊都不太滿意，但都簽了。現實中的協商常常這樣結束。' }, rvTri: '三方協商：沒看出{f}不能讓「{t}」',
    vs: '你的結果和現實', vsY: '你的結果', vsR: '現實中', vsS: '資料來源', best: '最高 {g}', unl: '已解鎖 {a}／{b} 個結局', hYes: '法案要過', hNo: '法案沒有過', hHi: '{m}要高', hLo: '{m}很低', hTag: '和你選的方案有關', hint: '提示：', rolB: '有人在等你', rolN: '羅蘭', rolY: ['會', '不會'], rolE: '回到大廳', rolTi: '「又見面了。」——羅蘭' });
  Object.assign(L.TX.en, { mis: 'Secret instruction', misGo: 'Understood', misY: 'Instruction fulfilled', misN: 'Instruction not fulfilled', misB: 'Fulfil it for 5 extra points.', misNow: 'now {n}', misT: { commission: "From the President's office", mep: 'From your political group', minister: 'From Bratislava' }, misNote: 'Only you can see this.',
    later: 'Three months later...', laterG: 'In the kitchen, people are talking about you', goss: 'People nearby are whispering about you', callT: 'A late call', callB: 'I am on it', callS: '11:42 p.m.',
    q3: 'Quick mode', q3D: '3 issues drawn at random, about 10 minutes. You are taken straight to each step.', q3R: 'Best for a first game', one: 'Full mode', oneD: 'One issue with the whole building to explore, about 12–15 minutes.', qNo: 'Issue {n} of 3', qGo: 'Start', qNext: 'Next issue', qEnd: 'See how you did', qWho: '{n} talks left before the vote. Who will you see?', qVote: 'No more talks, start the vote', qEndT: 'Your results', qLearn: 'What you learned', again3: 'Play again',
    supE: 'Parliament', supC: 'Council', supS: 'seats', supCn: 'countries', supP: 'population', supU: '? = {n} groups unknown', supB: 'Against: {n} countries, {p}% of population. 4 or more countries with over 35% can block.', supA: 'All 27 countries must agree on this issue.',
    triT: 'Trilogue', triL: 'Parliament and the Council have different versions, and the Commission helps them meet. Both must agree on one text.', triN: 'Round {a} of {b}', triE: 'Parliament wants', triC: 'The Council wants', triO: ["Accept Parliament's version", "Accept the Council's version", 'Meet halfway'], triR: { good: 'You read it right. The side that could not move nods, and the other accepts.', bad: 'You sided with the one who could have moved. The other closes the folder with a hard face.', mid: 'Neither side is happy, but both sign. Real talks often end like this.' }, rvTri: 'Trilogue: you missed that {f} could not give up "{t}"',
    vs: 'Your result and real life', vsY: 'Your result', vsR: 'In real life', vsS: 'Source', best: 'Best {g}', unl: '{a} of {b} endings unlocked', hYes: 'the law passes', hNo: 'the law fails', hHi: '{m} high', hLo: '{m} very low', hTag: 'depends on the options you chose', hint: 'Hint: ', rolB: 'Someone is waiting for you', rolN: 'Roland', rolY: ['Yes', 'No'], rolE: 'Back to the lobby', rolTi: '"We meet again." Roland' });
  Object.assign(L.TX.zh, { hG: { removed: '有一個數值掉到 0', ep_fail: '議會沒有過半', cou_fail: '理事會沒有過關', lose_home: '法案過了，但是民意很低', isolated: '法案過了，但是合作很低', expert: '三個數值都高，測驗也答對很多', model: '法案過了，三個數值都高', adopted: '法案順利通過' }, ruleT: '不管選哪一種，規則都一樣', rule: ['你要推動一條歐盟法律，一共三關。', '執委會寫草案', '歐洲議會投票：贊成要超過 360 席', '歐盟理事會投票：至少 15 國贊成，而且人口占 65%'], ruleX: '你決定其中一關，另外兩關要說服別人。經濟、民意、合作，任何一個掉到 0 就提早結束。',
    mRow: ['時間', '要做什麼', '怎樣算贏', '適合'], m3: ['約 10 分鐘', '隨機抽 3 個議題，每次都不一樣。只留最重要的決定，直接帶你到下一個人面前', '3 個議題至少通過 2 個', '第一次玩、時間不多'], m1: ['約 12～15 分鐘', '只處理 1 個議題，自己在大樓裡走、找人談、打聽消息，還會遇到突發事件和記者會', '法案通過，而且民意和合作沒有太低', '想慢慢研究、想找隱藏劇情'], mC: ['約 30～40 分鐘', '自己選 3 個議題做完整版，前面的決定、人情和仇恨會帶到後面', '3 個議題至少通過 2 個', '玩過至少一次的人'],
    coT: '第一次遇到', co: { phone: '打電話可以先知道誰支持、誰反對。聽起來像「我也是聽說的」的消息，不一定是真的。', stage: '不同的方案會讓不同的人開心或生氣。選完以後，看上面的支持度條怎麼動。', who: '席次或國家越多，影響越大。已經支持你的人可以不用談。', cue: '先聽對方真正在擔心什麼：錢、選民、法律，還是別的國家？選能回答那件事的說法。', deal: '答應對方可以多拿一點支持，但是要付代價。立場相反的兩派都答應，會被拆穿。', rival: '羅蘭會去搶走一派的票。看線索猜他要找誰，猜中就能擋下。', tri: '兩邊都說自己很重要，但只有一邊真的不能讓。看他們的動作，不要只看誰比較大聲。', vote: '人已經談完就可以投票。沒有把握的話，先回去看支持度條離黃線多遠。' } });
  Object.assign(L.TX.en, { hG: { removed: 'one score falls to 0', ep_fail: 'no majority in Parliament', cou_fail: 'the Council does not agree', lose_home: 'it passes, but the public is angry', isolated: 'it passes, but your partners are not happy', expert: 'all scores high and many quiz answers right', model: 'it passes with all scores high', adopted: 'the law passes' }, ruleT: 'The rules are the same in every mode', rule: ['You are pushing one EU law through three steps.', 'The Commission writes the draft', 'Parliament votes: more than 360 seats in favour', 'The Council votes: at least 15 countries with 65% of the population'], ruleX: 'You decide one step and persuade others in the other two. If Economy, Public support or Cooperation falls to 0, it ends early.',
    mRow: ['Time', 'What you do', 'To win', 'Good for'], m3: ['About 10 minutes', '3 random issues, different every time. Key decisions only, and you are taken straight to the next person', 'Pass at least 2 of the 3', 'A first game, or a short break'], m1: ['About 12–15 minutes', '1 issue. Walk the building, meet people, gather information, face surprises and the press', 'Pass the law without losing the public or your partners', 'Taking your time, finding hidden stories'], mC: ['About 30–40 minutes', '3 issues of your choice in full. Decisions, favours and grudges carry over', 'Pass at least 2 of the 3', 'Anyone who has finished a game'],
    coT: 'First time', co: { phone: 'A call tells you who is for or against. If someone only heard it second-hand, it may not be true.', stage: 'Each option pleases some and annoys others. Watch the support bar at the top after you choose.', who: 'More seats or countries means more influence. You can skip those who already support you.', cue: 'Listen for the real worry: money, voters, the law or other countries? Pick the answer that meets it.', deal: 'A promise wins extra support but has a price. If you promise two opposing groups, you will be found out.', rival: 'Roland will try to take one group from you. Use the clue to guess which, and you can stop him.', tri: 'Both sides say it matters, but only one truly cannot move. Watch what they do, not who is louder.', vote: 'You can vote once you are done talking. Not sure? Check how far the bar is from the gold line.' } });
  // ---- v67：隨機議題、緊急事件的時間、路人的一句話、隔天的報紙、你是哪種政治人物 ----
  // 需要 27 國全部同意的議題太難，快速模式不抽；上一輪玩過的也不抽
  L.qDraw = (C, last) => { const l = C.issues.filter(i => i.status === 'full' && i.councilRule !== 'unanimity' && !(last || []).includes(i.id)).map(i => i.id), o = []; while (o.length < 3) o.push(l.splice(rnd(l.length), 1)[0]); return o; };
  // 一局最多一次：快速模式抽第幾個議題的哪個時間；完整模式抽時間
  L.crPick = qk => qk ? { i: rnd(3), at: pick(['draft', 'blocs', 'ep', 'couBlocs']) } : pick(['blocs', 'ep', 'couBlocs']);
  const P = (wz, we, uz, ue, dz, de) => ({ w: T(wz, we), up: T(uz, ue), dn: T(dz, de) });
  const PPL = { eco: [
    P('華沙的卡車司機', 'A truck driver in Warsaw', '這個月的加班費，終於領得到了。', 'I finally get my overtime pay this month.', '油錢又要漲了？那我跑這一趟賺什麼？', 'Fuel is going up again? Then what do I earn on this trip?'),
    P('布拉格的麵包店老闆', 'A baker in Prague', '客人變多了。我想再請一個人。', 'More customers. I want to hire someone.', '電費單我看了三次，沒有看錯。', 'I read the power bill three times. I read it right.'),
    P('里斯本的工廠領班', 'A factory foreman in Lisbon', '老闆說今年不裁員。大家都裝作沒有很高興。', 'The boss says no layoffs this year. Everyone is pretending not to be happy.', '明天要開會。我知道要宣布什麼，沒有人想聽。', 'There is a meeting tomorrow. I know what it is about. Nobody wants to hear it.')], pub: [
    P('馬德里的退休老師', 'A retired teacher in Madrid', '這次他們居然有聽進去。', 'They actually listened this time.', '我寫了三封信，沒有人回。', 'I wrote three letters. Nobody answered.'),
    P('布拉提斯拉瓦的大學生', 'A student in Bratislava', '我把這則新聞傳給我媽，她回了一個讚。', 'I sent the news to my mum. She sent back a thumbs-up.', '下次投票，我會記得這件事。', 'I will remember this at the next election.'),
    P('都柏林的護理師', 'A nurse in Dublin', '剛下夜班就聽到這個，不錯。', 'Just off the night shift, and this is good news.', '我把電視關掉了，越看越氣。', 'I turned the TV off. It only made me angrier.')], coop: [
    P('赫爾辛基的外交官', 'A diplomat in Helsinki', '今天的會提早結束。這很少見。', 'The meeting ended early today. That is rare.', '今天有三個國家的代表，沒說再見就走了。', 'Three delegations left today without saying goodbye.'),
    P('歐盟大樓的口譯員', 'An interpreter in the building', '我翻譯了十年，很少聽到有人說「你說得對」。', 'Ten years of interpreting, and I rarely hear "you are right".', '那句話我翻得很客氣，原文沒有。', 'I translated that politely. The original was not.'),
    P('布魯塞爾的咖啡店老闆', 'A café owner in Brussels', '平常不講話的那幾位，今天坐同一桌。', 'The ones who never talk shared a table today.', '他們今天分開坐，中間隔了四張桌子。', 'They sat apart today, four tables between them.')] };
  L.PPL = PPL; L.folk = (fx, used) => { const k = ['eco', 'pub', 'coop'].filter(q => fx[q]).sort((a, b) => Math.abs(fx[b]) - Math.abs(fx[a]))[0]; if (!k) return null; const d = fx[k] > 0 ? 'up' : 'dn'; let l = PPL[k].filter(p => !used.includes(p[d])); if (!l.length) return null; const p = pick(l); used.push(p[d]); return { w: p.w, t: p[d], up: fx[k] > 0 }; };
  const PAPER = { ep_fail: [T('法案沒過。會議準備的三明治剩下四十個，實習生說不介意。', 'The law failed. Forty sandwiches were left over. The interns do not mind.'), T('有議員投完票才發現，自己按的是反對。他說「其實也沒關係」。', 'One member noticed too late that they had pressed "no". "It is fine, really," they said.')],
    cou_fail: [T('部長們談到凌晨三點，只有一件事全體同意：咖啡太淡。', 'Ministers talked until 3 a.m. and agreed on one thing: the coffee was weak.'), T('理事會沒有共識，連下次開會的日期也沒有。', 'The Council found no agreement, not even on the date of the next meeting.')],
    removed: [T('辦公室已經清空。盆栽沒有人要，警衛帶回家了。', 'The office has been cleared. Nobody wanted the plant, so the guard took it home.'), T('名牌今天早上換掉了。新來的人還在找廁所。', 'The nameplate was changed this morning. The new person is still looking for the toilets.')],
    lose_home: [T('法案過了。推動它的人回到家，鄰居假裝在看手機。', 'The law passed. Back home, the neighbours pretended to look at their phones.')], isolated: [T('法案過了。慶祝午餐訂了八個位子，坐了一個人。', 'The law passed. The victory lunch was booked for eight. One person came.')] };
  L.paper = id => PAPER[id] ? pick(PAPER[id]) : null;
  const TYPE = { eco: { n: T('精打細算的管家', 'The Bookkeeper'), t: T('做決定以前，你會先問一句：「這個誰付錢？」', 'Before any decision, you ask one thing: "Who is paying for this?"') }, pub: { n: T('人民的代言人', 'The Voice of the People'), t: T('你一直記得，電視機前面有人在看。', 'You never forget that someone at home is watching.') }, coop: { n: T('桌邊的協調者', 'The Peacemaker'), t: T('你寧可多開一次會，也不想少一個朋友。', 'You would rather hold one more meeting than lose one more friend.') }, bal: { n: T('走鋼索的人', 'The Tightrope Walker'), t: T('三邊都沒有給你滿分，但也沒有一邊被你丟下。', 'Nobody gave you full marks, and nobody was left behind.') } };
  const TB = [{ eco: 0, pub: 5, coop: 7 }, { eco: 0, pub: 14, coop: 6 }]; L.TYPE = TYPE; L.typeOf = (m, qk) => { const v = ['eco', 'pub', 'coop'].map(k => [k, m[k] - TB[qk ? 1 : 0][k]]).sort((a, b) => b[1] - a[1]); return v[0][1] - v[1][1] < 4 ? 'bal' : v[0][0]; };
  // 點畫面上的數字，看它是什麼意思
  L.TIP = { eco: T('歐洲的錢和工作。企業和工廠過得好，它就會上升。掉到 0，你就要離開。', 'Money and jobs in Europe. It rises when companies and factories do well. If it hits 0, you are out.'), pub: T('一般人喜不喜歡你做的事。最後太低的話，法案通過了也不算成功。掉到 0，你就要離開。', 'Whether ordinary people like what you do. If it ends too low, even a passed law is not a success. If it hits 0, you are out.'), coop: T('其他國家和機構願不願意跟你一起做事。最後太低的話，法案通過了也不算成功。掉到 0，你就要離開。', 'Whether other countries and institutions want to work with you. If it ends too low, even a passed law is not a success. If it hits 0, you are out.'),
    cap: T('你的人脈和面子。說服成功、幫忙別人會增加；拉票、減輕代價的時候要花掉。', 'Your contacts and influence. You gain it by persuading and helping people, and spend it to win votes or soften a deal.'), e: T('歐洲議會有 720 席。贊成要超過一半，也就是 361 席。金色的線就是 361。', 'Parliament has 720 seats. You need more than half in favour: 361. That is the gold line.'), c: T('條件多數決：27 國裡至少 15 國贊成，而且這些國家的人口要占歐盟 65%。兩個都到才會過。', 'Qualified majority: at least 15 of 27 countries, and together they need 65% of the EU population. You need both.'), u: T('這個議題要 27 國全部贊成。只要一國反對，就不會過。', 'All 27 countries must say yes on this issue. One "no" is enough to stop it.') };
  Object.assign(L.TX.zh, { qDraw: '這次抽到', paper: '隔天的報紙', type: '你是這樣的政治人物', gives: '你一共讓步了 {n} 次。', gives0: '你一次都沒有讓步。', tipH: '點上面的數字，可以看它是什麼意思', crT: '緊急事件', mName: '目前 {n}' }); Object.assign(L.TX.en, { qDraw: 'Your issues', paper: "The next day's paper", type: 'The kind of politician you are', gives: 'You gave way {n} times.', gives1: 'You gave way once.', gives0: 'You never gave way.', tipH: 'Tap a number at the top to see what it means', crT: 'Emergency', mName: 'now {n}' });
  if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
