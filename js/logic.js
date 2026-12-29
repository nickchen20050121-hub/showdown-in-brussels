(function (root) {
  const REFUSE_FX = { eco: 2, pub: 1, coop: -2 };
  const TALKS = { parliament: 3, council: 2 };
  const PASS_FX = { eco: 3, pub: 3, coop: 3 };
  const ORDER = ['commission', 'parliament', 'council'];
  function newGame(C, role, issueId, carry) {
    const s = C.config.meterStart - ((carry || {}).hard ? 8 : 0), c = carry || {}, K = C.systems && C.systems.capital;
    return { role, issue: issueId, m: c.m ? { ...c.m } : { eco: s, pub: s, coop: s }, cap: c.cap !== undefined ? c.cap : K ? Math.min(K.max, (c.hard ? 1 : K.start) + (c.level || 0)) : 0, hard: !!c.hard, spent: 0, rel: { ...c.rel }, paid: {}, polls: [...(c.polls || [])], chain: c.chain || null, deep: [], route: c.route || null, routes: [...(c.routes || [])], low: 100, wrong: null, quizCap: 0, free: c.level ? 1 : 0, tags: {}, extra: {}, asked: {}, quiz: c.quiz || 0, quizAt: 0, used: [...(c.used || [])], log: [], ep: null, cou: null, met: {} };
  }
  const gain = (g, n) => { g.cap = Math.max(0, Math.min(10, (g.cap || 0) + n)); };
  const spend = (g, n) => { if ((g.cap || 0) < n) return false; g.cap -= n; g.spent += n; return true; };
  const relate = (g, k, n) => { if (!g.rel) return 0; return g.rel[k] = Math.max(-3, Math.min(3, (g.rel[k] || 0) + n)); };
  const npcOf = (C, b) => ([...C.parliamentBlocs, ...C.council.blocs].find(q => q.key === b) || {}).npc;
  const issueOf = (C, g) => C.issues.find(i => i.id === g.issue);
  const stageOf = (C, g, k) => issueOf(C, g).stages.find(s => s.stage === k);
  function apply(g, fx) {
    for (const k of ['eco', 'pub', 'coop']) g.m[k] = Math.max(0, Math.min(100, g.m[k] + (fx[k] || 0)));
    if (fx.cap) gain(g, fx.cap); g.low = Math.min(g.low ?? 100, g.m.eco, g.m.pub, g.m.coop);
    return g.m.eco <= 0 || g.m.pub <= 0 || g.m.coop <= 0;
  }
  const decides = (C, g, stage) => (C.roles.find(r => r.id === g.role) || {}).decides === stage;
  const lobbyOk = g => g.m.coop >= (g.role === 'president' ? 60 : 50) || g.quiz >= (g.role === 'president' ? 4 : 2);
  const argueOk = g => g.m.coop >= 55 || g.quiz >= 2;
  function decide(C, g, stage, i) {
    const st = stageOf(C, g, stage), mine = decides(C, g, stage), who = st.decider, block = !mine && (g.rel[who] || 0) <= -2 && !g.paid['g_' + who], ok = mine || lobbyOk(g) && !block;
    if (block) g.paid['g_' + who] = 1;
    const pick = ok ? i : st.default, o = st.options[pick];
    g.tags[stage] = o.tag; g.log.push({ t: 'decide', stage, pick, want: i, mine, ok });
    if (!mine && ok) { gain(g, 1); relate(g, who, 1); }
    if (ok) { const is = issueOf(C, g); for (const b of [...Object.keys(is.epBase), ...Object.keys(is.councilBase)]) { const v = (is.epBase[b] || is.councilBase[b])[o.tag] || 0; if (v < 0) relate(g, npcOf(C, b), -1); } }
    return { mine, ok, block, pick, option: o, out: apply(g, o.fx) };
  }
  function ask(C, g, bloc, how) {
    const a = issueOf(C, g).asks[bloc], n = npcOf(C, bloc), grudge = (g.rel[n] || 0) <= -2 && !g.paid['g_' + n]; let add = 0, fx = { eco: 0, pub: 0, coop: 0 }, ok = true;
    if (how === 'give') { add = 2; fx = a.fx; relate(g, n, 1); }
    else if (how === 'sweet') { add = 2; fx = {}; for (const k of ['eco', 'pub', 'coop']) fx[k] = a.fx[k] < 0 ? Math.ceil(a.fx[k] / 2) : a.fx[k]; spend(g, 1); relate(g, n, 1); }
    else if (how === 'secure') { fx = {}; spend(g, 2); add = Math.max(0, 1 - support(C, g, bloc)); }
    else if (how === 'argue') { ok = argueOk(g) && !grudge; add = ok ? 2 : grudge ? 0 : 1; if (ok) relate(g, n, 1); }
    else { fx = REFUSE_FX; ok = false; relate(g, n, -1); }
    if (grudge) g.paid['g_' + n] = 1;
    g.extra[bloc] = add; g.asked[bloc] = how; g.log.push({ t: 'ask', bloc, how, ok });
    return { add, ok, fx, grudge, out: apply(g, fx) };
  }
  function support(C, g, bloc) {
    const is = issueOf(C, g), base = is.epBase[bloc] || is.councilBase[bloc] || {};
    return Object.values(g.tags).reduce((n, t) => n + (base[t] || 0), 0) + (g.extra[bloc] || 0);
  }
  function thanks(C, g, bloc) { const n = npcOf(C, bloc); if ((g.rel[n] || 0) < 2 || g.paid['t_' + n] || isYes(C, g, bloc)) return false; g.paid['t_' + n] = 1; g.extra[bloc] = (g.extra[bloc] || 0) + 1 - support(C, g, bloc); return true; }
  const poll = (g, rnd) => { const v = Math.max(0, Math.min(100, g.m.pub + Math.round(((rnd || Math.random)() * 6) - 3))); g.polls.push(v); return v; };
  const falling = g => { const p = g.polls, n = p.length; return n >= 3 && p[n - 1] < p[n - 2] && p[n - 2] < p[n - 3]; };
  function termEnding(t) {
    const pass = t.results.filter(r => r.pass).length, m = t.m, avg = (m.eco + m.pub + m.coop) / 3;
    if (t.results.some(r => r.route === 'shadow' || r.route === 'whistle')) return 'term_shadow';
    if (pass === 3 && avg >= 65) return 'term_legend';
    if (t.scandal) return 'term_scandal';
    return pass >= 2 ? 'term_solid' : 'term_lame';
  }
  const level = xp => Math.min(2, Math.floor((xp || 0) / 2));
  const isYes = (C, g, bloc) => support(C, g, bloc) >= C.config.supportToVote;
  function voteEP(C, g) {
    const rows = C.parliamentBlocs.map(b => ({ key: b.key, seats: b.seats, yes: isYes(C, g, b.key) }));
    const yes = rows.reduce((n, r) => n + (r.yes ? r.seats : 0), 0);
    return g.ep = { rows, yes, no: 720 - yes, pass: yes > 360 };
  }
  const unanimity = (C, g) => issueOf(C, g).councilRule === 'unanimity';
  const talks = (C, g, stage) => (stage === 'council' && unanimity(C, g) ? 3 : TALKS[stage]) - (g.hard ? 1 : 0);
  function voteCouncil(C, g, skYes) {
    const unanimous = unanimity(C, g);
    const rows = C.council.countries.map(c => ({ code: c.code, pop: c.pop, bloc: c.bloc, yes: c.code === 'SK' && g.role === 'minister' && skYes !== undefined ? skYes : isYes(C, g, c.bloc) }));
    const total = rows.reduce((n, r) => n + r.pop, 0), y = rows.filter(r => r.yes);
    const pop = y.reduce((n, r) => n + r.pop, 0) / total * 100, no = 27 - y.length;
    return g.cou = { rows, states: y.length, no, pop, need: unanimous ? 'all' : 'qmv', pass: unanimous ? no === 0 : y.length >= 15 && (pop >= 65 || no < 4) };
  }
  function ending(C, g) {
    const m = g.m, min = Math.min(m.eco, m.pub, m.coop);
    if (min <= 0) return 'removed';
    if (!g.ep || !g.ep.pass) return 'ep_fail';
    if (!g.cou || !g.cou.pass) return 'cou_fail';
    if (m.pub < 30) return 'lose_home';
    if (m.coop < 30) return 'isolated';
    if (min >= 60) return g.quiz >= 8 ? 'expert' : 'model';
    return 'adopted';
  }
  function issueEnding(C, g, id) {
    if (id === 'removed') return null;
    const pass = !!(g.ep && g.ep.pass && g.cou && g.cou.pass), tags = Object.values(g.tags);
    return (issueOf(C, g).issueEndings || []).find(e => {
      const c = e.cond || {};
      if (!(e.tags || []).every(t => tags.includes(t))) return false;
      if (e.id === 'ukr_veto' && !g.cou) return false;
      if (c.passed !== undefined && c.passed !== pass) return false;
      for (const k of ['eco', 'pub', 'coop']) if (g.m[k] < (c[k + 'Min'] ?? 0) || g.m[k] > (c[k + 'Max'] ?? 100)) return false;
      return g.quiz >= (c.quizMin || 0);
    }) || null;
  }
  function rating(g, id) {
    const pass = !['removed', 'ep_fail', 'cou_fail'].includes(id);
    const score = Math.round((pass ? 40 : 0) + (g.m.eco + g.m.pub + g.m.coop) / 3 * .5 + g.quiz);
    return { pass, score, grade: score >= 82 ? 'S' : score >= 74 ? 'A' : score >= 55 ? 'B' : 'C' };
  }
  root.EULogic = { gain, spend, relate, npcOf, thanks, poll, falling, termEnding, level, REFUSE_FX, TALKS, PASS_FX, ORDER, newGame, issueOf, stageOf, apply, decides, lobbyOk, argueOk, decide, ask, support, isYes, voteEP, voteCouncil, unanimity, talks, ending, issueEnding, rating };
  if (typeof module !== 'undefined') module.exports = root.EULogic;
})(typeof window !== 'undefined' ? window : globalThis);
