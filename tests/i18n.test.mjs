/**
 * tests/i18n.test.mjs — §7.9.3(v1.10 ㊿-zo) 화면 언어 — 영어(기본) · 한국어.
 *
 * 사용자(2026-12-01) 「이 버전을 한국인만 플레이할 걸 생각하고 만들었거든? 근데 이제는 영어를 지원해보려고 해. 영어가 default가 되게끔」.
 *
 * 이 파일이 보는 것:
 *   ① 언어 상태 — 기본 = 영어 · 정규화(ko-KR) · 모르는 값 = 기본 · ← → 가 끝에서 돈다
 *   ② 표의 완결성 — 두 언어의 UI 키가 같다 · 자리표시자가 맞는다 · 화면에 나오는 데이터 문구는 전부 영어가 있다 ·
 *      튜토리얼 줄 수가 원문과 같다 · 패시브 설명의 [분류] 꼬리표 = 무기 분류 칩 어휘 · 흡혈 영어 문장이 조건 둘을 말한다
 *   ③ 접근자 — ko = 데이터 원문 «그대로» · en = 번역 · 모르는 키 = 키 그대로(숨기지 않는다)
 *   ④ 두 언어로 «그린» 화면 — 카드 전부 · 패널 · 결과 · 튜토리얼 · 아레나 띠에 `{자리표시자}` 가 안 남는다 ·
 *      영어 화면엔 한글이 한 글자도 없다 · 패널 글자는 패널 안 · 무기 행의 이름/칩/힌트/레벨이 겹치지 않는다
 *   ⑤ 한국어로 묶은 렌더 검사(render.test · cards.test)의 영어 짝 — 진화 칩 · 소제목 · 조준 값 · 각속도 단위 · 데모 안내 · 클리어 시간
 * 정적인 쪽(화면 코드에 남은 한글 · t('키') 의 존재 · 콘텐츠 번역의 빈칸)은 check.mjs S71 이 같은 표를 따로 본다.
 *
 * 글자 폭은 cards.test 와 같은 보수적 어림이다: 한글·기호(U+1100 이상) = 1em, 그 밖 = 0.6em.
 */
import { suite, test, assert, loadData, inLang } from '../tools/test.mjs';
import { createWorld, giveWeapon, givePassive, applyTrait, spawnEnemy } from '../src/core/state.js';
import { weapons } from '../src/core/weapons/index.js';
import { enemies } from '../src/core/enemies.js';
import { emitters } from '../src/core/emitters.js';
import { tickRun, initRun, PHASE } from '../src/core/stage.js';
import { bossHook } from '../src/core/boss.js';
import { buildDraft } from '../src/core/draft.js';
import { tally } from '../src/core/score.js';
import { makeTutorialState, tickTutorial, tutorialStep } from '../src/core/tutorial.js';
import { WEAPON_MAX_LEVEL, WEAPON_EVOLVE_LEVEL } from '../src/core/schema.mjs';
import { resolvePalette } from '../src/render/draw.js';
import { drawDraft, drawPanels, drawResults, drawTutorial, drawArenaBands, clockText } from '../src/render/hud.js';
import * as I from '../src/render/i18n.js';

const HANGUL = /[가-힣ㄱ-ㆎ]/;
const SLOT_LEFT = /\{\w+\}/;

// ── 기록 컨텍스트 ────────────────────────────────────────────────────────────
function wideMeasure(s, px) {
  let w = 0;
  for (const ch of String(s)) w += ch.charCodeAt(0) >= 0x1100 ? px : px * 0.6;
  return w;
}
function recordingCtx() {
  const state = { font: '16px sans-serif', textAlign: 'left', textBaseline: 'alphabetic', fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1 };
  const stack = [];
  const rec = { texts: [], rects: [] };
  const px = () => { const m = /(\d+(?:\.\d+)?)px/.exec(state.font); return m ? Number(m[1]) : 16; };
  const target = {
    canvas: { width: 1280, height: 720 },
    save: () => { stack.push({ ...state }); },
    restore: () => { if (stack.length) Object.assign(state, stack.pop()); },
    measureText: (t) => ({ width: wideMeasure(t, px()) }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    fillText: (t, x, y) => { rec.texts.push({ t: String(t), x, y, px: px(), align: state.textAlign, w: wideMeasure(t, px()) }); },
    fillRect: (x, y, w, h) => { rec.rects.push({ x, y, w, h }); },
  };
  const ctx = new Proxy(target, {
    get(t, k) { if (k in t) return t[k]; if (k in state) return state[k]; return () => {}; },
    set(t, k, v) { state[k] = v; return true; },
  });
  return { ctx, rec };
}
const leftOf = (r) => (r.align === 'center' ? r.x - r.w / 2 : r.align === 'right' ? r.x - r.w : r.x);

function mkW(opts) {
  const w = createWorld({ data: loadData(), seed: 5, weapons, hooks: { enemies, emitters, run: tickRun, boss: bossHook }, startWeaponId: 'forward', ...(opts || {}) });
  initRun(w);
  return w;
}
const pal = () => resolvePalette(loadData().rules);

/** 나올 수 있는 카드 전부(cards.test 와 같은 정의역 — 새 무기 · 무기 레벨(진화 · 진화 뒤) · 속성 · 패시브 · 특성 · 보급). [세계, 카드] 를 돌려준다. */
function* allCards() {
  const d = loadData();
  for (const def of d.weapons.weapons) {
    yield [mkW(), { category: 'newWeapon', key: 'x', weaponId: def.id, slot: 1, weight: 1 }];
    for (let from = 1; from < WEAPON_MAX_LEVEL; from += 1) {
      const w = mkW();
      let si = w.slots.findIndex((s) => s.weaponId === def.id);
      if (si < 0) si = giveWeapon(w, def.id);
      w.slots[si].level = from;
      w.slots[si].evolved = from >= WEAPON_EVOLVE_LEVEL;
      yield [w, { category: 'weaponLevel', key: 'x', slot: si, weaponId: def.id, from, to: from + 1, isEvolution: from + 1 === WEAPON_EVOLVE_LEVEL, weight: 1 }];
    }
  }
  const cap = d.rules.player.elementCapPerElement;
  for (const el of d.elements.investable) {
    for (let lv = 0; lv < cap; lv += 1) {        // 한 단계씩 — 「앞 1개」(단수)도 지난다
      yield [mkW(), { category: 'elementLevel', key: 'x', element: el, from: lv, to: lv + 1, prey: el, imbuedBefore: lv, imbuedAfter: lv + 1, weight: 1 }];
    }
  }
  for (const p of d.passives.passives) {
    for (let lv = 0; lv < d.passives.maxLevel; lv += 1) {
      yield [mkW(), { category: 'passive', key: 'x', passiveId: p.id, from: lv, to: lv + 1, isNew: lv === 0, weight: 1 }];
    }
  }
  for (const t of d.traits.traits) {
    for (let lv = 0; lv < d.traits.maxLevel; lv += 1) {
      yield [mkW(), { category: 'trait', key: 'x', traitId: t.id, name: t.name, desc: t.desc, kind: t.effect.kind,
        level: lv, from: lv > 0 ? t.effect.values[lv - 1] : null, to: t.effect.values[lv], weight: 1 }];
    }
  }
  const f = d.meta.draft.fallback;
  yield [mkW(), { category: 'resupply', key: 'x', id: f.id, name: f.name, healPct: f.healPct, weight: 0 }];
}

function drawCard(w, card, auto) {
  const draft = buildDraft(w);
  draft.cards = [card];
  if (auto !== undefined) draft.auto = auto;
  const { ctx, rec } = recordingCtx();
  drawDraft(ctx, w, pal(), draft, 0);
  return rec;
}

/** 패널이 «가장 꽉 찬» 판 — 슬롯 · 패시브 · 특성 · 투자 전부 최대, 각 계열에서 이름이 가장 긴 무기로. */
function fullWorld(evolved) {
  const w = mkW();
  const d = w.data;
  const lang = I.getLang();
  const nameLen = (def) => wideMeasure(evolved ? I.evoName(def) : I.weaponName(def), 16);
  const byLen = (cls) => d.weapons.weapons.filter((x) => x.slotClass === cls).sort((a, b) => nameLen(b) - nameLen(a));
  for (const s of w.slots) { s.weaponId = null; s.family = ''; }
  const want = [...byLen('element').slice(0, d.rules.player.elementSlots), ...byLen('utility')];
  for (const def of want) giveWeapon(w, def.id);
  for (const s of w.slots) {
    if (s.weaponId === null) continue;
    s.level = evolved ? WEAPON_MAX_LEVEL : WEAPON_EVOLVE_LEVEL - 1;   // 진화 전이면 «진화 임박» — 힌트가 붙는 가장 붐비는 행
    s.evolved = evolved;
  }
  const plen = (p) => wideMeasure(I.passiveName(p), 14);
  const ps = [...d.passives.passives].sort((a, b) => plen(b) - plen(a));
  for (const p of ps) { if (w.passives.every((q) => q.id !== null)) break; givePassive(w, p.id); }
  for (const t of d.traits.traits) for (let i = 0; i < d.traits.maxLevel; i += 1) applyTrait(w, t.id);
  for (const e of d.elements.investable) w.player.invest[e] = d.rules.player.elementCapPerElement;
  assert.eq(I.getLang(), lang, '전제: 판을 짜는 동안 언어가 안 바뀐다');
  return w;
}

/** 이 언어로 그릴 수 있는 HUD 문구 전부(카드 · 패널 · 결과 · 튜토리얼 · 띠). */
function everyDrawnText() {
  const out = [];
  for (const [w, card] of allCards()) { for (const r of drawCard(w, card).texts) out.push(r.t); }
  const w0 = mkW();
  for (const r of drawCard(w0, { category: 'newWeapon', key: 'x', weaponId: 'orbit', slot: 1, weight: 1 }, true).texts) out.push(r.t);
  w0.draftQueue = 3;
  for (const r of drawCard(w0, { category: 'newWeapon', key: 'x', weaponId: 'orbit', slot: 1, weight: 1 }).texts) out.push(r.t);
  for (const evolved of [false, true]) {
    const { ctx, rec } = recordingCtx();
    drawPanels(ctx, fullWorld(evolved), pal());
    for (const r of rec.texts) out.push(r.t);
  }
  for (const [won, cause] of [[true, null], [false, 'timeout'], [false, 'hp']]) {
    const w = mkW();
    w.tick = 43554; w.run.won = won; w.run.deathCause = cause;
    const { ctx, rec } = recordingCtx();
    drawResults(ctx, w, pal(), tally(w), I.t('results.seed', { seed: '00000008' }));
    for (const r of rec.texts) out.push(r.t);
  }
  const tw = mkTutorial();
  for (let i = 0; i <= tw.data.tutorial.steps.length; i += 1) {
    tw.tut.i = i;
    const { ctx, rec } = recordingCtx();
    drawTutorial(ctx, tw, pal(), tutorialStep(tw));
    for (const r of rec.texts) out.push(r.t);
  }
  const bw = mkW();
  bw.run.crisis = true;
  bw.run.phase = PHASE.BOSS_INTRO;
  const { ctx, rec } = recordingCtx();
  drawArenaBands(ctx, bw, pal());
  for (const r of rec.texts) out.push(r.t);
  return out;
}

/** 튜토리얼 판 — main.startTutorial 과 같은 조립. 가장 가까운 적이 있어야 배율 줄이 그려진다. */
function mkTutorial() {
  const d = loadData();
  const w = createWorld({ data: d, seed: 1, weapons, hooks: { enemies: null, emitters, run: tickTutorial, boss: null }, startWeaponId: d.tutorial.startWeaponId });
  initRun(w);
  w.tut = makeTutorialState();
  spawnEnemy(w, 'drifter', 'grass', w.player.x, w.player.y - 200, 100, false);
  return w;
}

// ─────────────────────────────────────────────────────────────────────────
suite('i18n ① — 언어 상태 (§7.9.3 ㊿-zo)', () => {
  test('기본 = 영어 · 지역 꼬리(ko-KR)를 받는다 · 모르는 값 = 기본 · 반환 = 실제로 걸린 언어', inLang('en', () => {
    assert.eq(I.DEFAULT_LANG, 'en', '사용자 결정 — 영어가 기본');
    assert.deepEq(I.LANGS, ['en', 'ko'], '언어는 둘(옵션 화면의 순서)');
    assert.eq(I.normalizeLang('ko-KR'), 'ko', 'ko-KR → ko');
    assert.eq(I.normalizeLang(' EN_us '), 'en', '대소문자 · 밑줄 · 공백');
    assert.eq(I.normalizeLang('fr'), null, '모르는 언어 = null');
    assert.eq(I.normalizeLang(undefined), null, '값 없음 = null');
    assert.eq(I.setLang('ko'), 'ko', 'ko');
    assert.eq(I.getLang(), 'ko', '걸렸다');
    assert.eq(I.setLang('xx'), 'en', '모르는 값 → 기본(빈 화면이 아니라 읽히는 화면)');
  }));

  test('← → 는 끝에서 돈다 · 상태는 바꾸지 않는다', inLang('en', () => {
    assert.eq(I.nextLang(1), 'ko', 'en → ko');
    assert.eq(I.nextLang(-1), 'ko', 'en ← (돈다) ko');
    assert.eq(I.getLang(), 'en', 'nextLang 은 묻기만 한다');
    I.setLang('ko');
    assert.eq(I.nextLang(1), 'en', 'ko → (돈다) en');
  }));
});

// ─────────────────────────────────────────────────────────────────────────
suite('i18n ② — 표의 완결성', () => {
  test('두 언어의 UI 키가 같다 · 빈 문자열 없음 · 영어에 한글 없음 · 자리표시자가 언어 사이에 맞는다(단수형은 줄여도 된다)', () => {
    const en = I.UI.en; const ko = I.UI.ko;
    assert.deepEq(Object.keys(en).sort(), Object.keys(ko).sort(), '키 집합이 같다');
    const slots = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    let n = 0;
    for (const k of Object.keys(en)) {
      assert.ok(typeof en[k] === 'string' && en[k] !== '' && typeof ko[k] === 'string' && ko[k] !== '', `${k}: 두 언어 모두 문구가 있다`);
      assert.eq(HANGUL.test(en[k]), false, `${k}: 영어 문구에 한글이 없다 (${en[k]})`);
      if (k.endsWith('.one')) {
        for (const s of slots(en[k])) assert.ok(slots(ko[k]).includes(s), `${k}: 영어 단수형의 자리표시자 {${s}} 가 원문에도 있다`);
      } else {
        assert.deepEq(slots(en[k]), slots(ko[k]), `${k}: 자리표시자가 같다 (${en[k]} | ${ko[k]})`);
      }
      n += 1;
    }
    assert.gt(n, 80, `검사한 키 ${n}개 (vacuous 아님)`);
  });

  test('화면에 나오는 데이터 문구는 전부 영어가 있다 — 무기(이름 · 설명 · 진화 이름 · 진화 설명) · 패시브 · 특성 · 스테이지/최종 보스 · 스테이지 · 튜토리얼 · 보급', () => {
    const d = loadData();
    const E = I.CONTENT_EN;
    const ok = (v, where) => { assert.ok(typeof v === 'string' && v.trim() !== '', `${where}: 영어가 있다`); assert.eq(HANGUL.test(v), false, `${where}: 영어에 한글이 없다 (${v})`); };
    for (const w of d.weapons.weapons) {
      const r = E.weapons[w.id];
      assert.ok(r !== undefined && r.evo !== undefined, `weapons.${w.id}: 번역 행이 있다`);
      ok(r.name, `weapons.${w.id}.name`); ok(r.desc, `weapons.${w.id}.desc`); ok(r.evo.name, `weapons.${w.id}.evo.name`); ok(r.evo.desc, `weapons.${w.id}.evo.desc`);
    }
    for (const p of d.passives.passives) { const r = E.passives[p.id]; assert.ok(r !== undefined, `passives.${p.id}`); ok(r.name, `passives.${p.id}.name`); ok(r.desc, `passives.${p.id}.desc`); }
    for (const t of d.traits.traits) { const r = E.traits[t.id]; assert.ok(r !== undefined, `traits.${t.id}`); ok(r.name, `traits.${t.id}.name`); ok(r.desc, `traits.${t.id}.desc`); }
    for (const b of d.bosses.bosses) {
      if (b.tier !== 'stage' && b.tier !== 'final') continue;            // 중간보스 이름은 화면에 안 나온다(강림 배너 = 스테이지 보스)
      assert.ok(E.bosses[b.id] !== undefined, `bosses.${b.id}`); ok(E.bosses[b.id].name, `bosses.${b.id}.name`);
    }
    for (const s of d.stages.stages) { assert.ok(E.stages[s.id] !== undefined, `stages.${s.id}`); ok(E.stages[s.id].name, `stages.${s.id}.name`); }
    for (const st of d.tutorial.steps) {
      const r = E.tutorial[st.id];
      assert.ok(r !== undefined, `tutorial.${st.id}`);
      ok(r.title, `tutorial.${st.id}.title`);
      assert.eq(r.lines.length, st.lines.length, `tutorial.${st.id}: 줄 수 = 원문 ${st.lines.length} (minSec ≥ 줄 수 불변식이 두 언어에서 같다)`);
      r.lines.forEach((l, i) => ok(l, `tutorial.${st.id}.lines[${i}]`));
    }
    const f = d.meta.draft.fallback;
    assert.ok(E.fallback[f.id] !== undefined, `fallback.${f.id}`); ok(E.fallback[f.id].name, `fallback.${f.id}.name`);
  });

  test('영어 표에 데이터에 없는 id 가 없다 — 죽은 번역(이름을 바꾼 무기의 옛 행)이 남지 않는다', () => {
    const d = loadData();
    const E = I.CONTENT_EN;
    const has = (list, id) => list.some((x) => x.id === id);
    for (const id of Object.keys(E.weapons)) assert.ok(has(d.weapons.weapons, id), `weapons.${id} 가 데이터에 있다`);
    for (const id of Object.keys(E.passives)) assert.ok(has(d.passives.passives, id), `passives.${id}`);
    for (const id of Object.keys(E.traits)) assert.ok(has(d.traits.traits, id), `traits.${id}`);
    for (const id of Object.keys(E.bosses)) assert.ok(has(d.bosses.bosses, id), `bosses.${id}`);
    for (const id of Object.keys(E.stages)) assert.ok(has(d.stages.stages, id), `stages.${id}`);
    for (const id of Object.keys(E.tutorial)) assert.ok(has(d.tutorial.steps, id), `tutorial.${id}`);
    for (const id of Object.keys(E.fallback)) assert.eq(id, d.meta.draft.fallback.id, `fallback.${id}`);
  });

  test('패시브 영어 설명의 [분류] 꼬리표 = 무기 분류 칩 어휘 — 원문 [탄]·[빔]·[범위]·[궤도]·[공용]·[기체] 와 1:1 (㊵)', () => {
    const d = loadData();
    const MAP = { 탄: I.UI.en['class.bullet'], 빔: I.UI.en['class.beam'], 범위: I.UI.en['class.area'], 궤도: I.UI.en['class.orbital'], 공용: 'All', 기체: 'Ship' };
    for (const p of d.passives.passives) {
      const ko = /^\[([^\]]+)\]/.exec(p.desc);
      const en = /^\[([^\]]+)\]/.exec(I.CONTENT_EN.passives[p.id].desc);
      assert.ok(ko !== null && en !== null, `${p.id}: 두 설명 모두 [분류] 로 시작한다`);
      assert.eq(en[1], MAP[ko[1]], `${p.id}: [${ko[1]}] ↔ [${en[1]}]`);
    }
  });

  test('흡혈 영어 문장도 조건 둘을 말한다 — HP 비율(effect.hpRatio) · 직접 조준하는 무기 (S59 ②\'\' 의 영어 짝)', () => {
    const t = loadData().traits.traits.find((x) => x.effect.kind === 'lifestealPct');
    const desc = I.CONTENT_EN.traits[t.id].desc;
    assert.ok(desc.includes(`${Math.round(t.effect.hpRatio * 100)}%`), `HP 조건 (${desc})`);
    assert.ok(/aim/i.test(desc), `무기 조건 (${desc})`);
  });

  test('무기 파라미터 이름표 두 벌이 같은 키를 덮는다 · 조준 값 이름도 두 벌', () => {
    assert.deepEq(Object.keys(I.PARAM_EN).sort(), Object.keys(I.PARAM_KO).sort(), 'PARAM 키 집합이 같다');
    assert.deepEq(Object.keys(I.VALUE_EN).sort(), Object.keys(I.VALUE_KO).sort(), 'VALUE 키 집합이 같다');
    for (const v of Object.values(I.PARAM_EN)) assert.eq(HANGUL.test(v), false, `영어 이름표에 한글이 없다 (${v})`);
  });
});

// ─────────────────────────────────────────────────────────────────────────
suite('i18n ③ — 접근자', () => {
  test('ko = 데이터 원문 «그대로» · en = 번역 (무기 · 진화 · 패시브 · 특성 · 보스 · 스테이지 · 튜토리얼 · 보급)', () => {
    const d = loadData();
    const w = d.weapons.weapons[0]; const p = d.passives.passives[0]; const tr = d.traits.traits[0];
    const b = d.bosses.bosses.find((x) => x.tier === 'stage'); const s = d.stages.stages[0]; const st = d.tutorial.steps[1];
    const f = { id: d.meta.draft.fallback.id, name: d.meta.draft.fallback.name };
    inLang('ko', () => {
      assert.eq(I.weaponName(w), w.name, 'weaponName'); assert.eq(I.weaponDesc(w), w.desc, 'weaponDesc');
      assert.eq(I.evoName(w), w.evolution.name, 'evoName'); assert.eq(I.evoDesc(w), w.evolution.desc, 'evoDesc');
      assert.eq(I.weaponNameAt(w, true), w.evolution.name, 'weaponNameAt(진화)');
      assert.eq(I.passiveName(p), p.name, 'passiveName'); assert.eq(I.passiveDesc(p), p.desc, 'passiveDesc');
      assert.eq(I.traitName(tr), tr.name, 'traitName'); assert.eq(I.traitDesc(tr), tr.desc, 'traitDesc');
      assert.eq(I.bossName(b), b.name, 'bossName'); assert.eq(I.stageName(s), s.name, 'stageName');
      assert.eq(I.tutorialTitle(st), st.title, 'tutorialTitle'); assert.deepEq(I.tutorialLines(st), st.lines, 'tutorialLines');
      assert.eq(I.fallbackName(f), f.name, 'fallbackName');
      assert.eq(I.elementName('fire'), '불', 'elementName');
      assert.eq(I.paramLabel('dmg'), '피해', 'paramLabel'); assert.eq(I.valueLabel('densest'), '적이 몰린 곳', 'valueLabel');
    })();
    inLang('en', () => {
      const E = I.CONTENT_EN;
      assert.eq(I.weaponName(w), E.weapons[w.id].name, 'weaponName'); assert.eq(I.evoDesc(w), E.weapons[w.id].evo.desc, 'evoDesc');
      assert.eq(I.passiveDesc(p), E.passives[p.id].desc, 'passiveDesc'); assert.eq(I.traitName(tr), E.traits[tr.id].name, 'traitName');
      assert.eq(I.bossName(b), E.bosses[b.id].name, 'bossName'); assert.eq(I.stageName(s), E.stages[s.id].name, 'stageName');
      assert.deepEq(I.tutorialLines(st), E.tutorial[st.id].lines, 'tutorialLines'); assert.eq(I.fallbackName(f), E.fallback[f.id].name, 'fallbackName');
      assert.eq(I.elementName('fire'), 'Fire', 'elementName');
      assert.eq(I.elementName('void'), 'void', '어휘 밖 속성 = 원래 글자');
      assert.eq(I.paramLabel('dmg'), 'Damage', 'paramLabel'); assert.eq(I.paramLabel('noSuchKey'), 'noSuchKey', '이름표 없는 키 = 원래 이름(숨기지 않는다 — S45 가 막는다)');
      // 번역 행이 없는 id 는 원문을 보인다(빈칸이 아니다 — S71 이 그 자리를 막는다)
      assert.eq(I.weaponName({ id: 'nope', name: '원문' }), '원문', '번역 없음 = 원문');
    })();
  });

  test('t() — 자리표시자를 채운다 · 모르는 키는 키 그대로 · 넘기지 않은 자리표시자는 {이름} 그대로 보인다(조용히 지우지 않는다)', inLang('en', () => {
    assert.eq(I.t('banner.stage', { n: 2, total: 7 }), 'Stage 2 / 7', '채운다');
    assert.eq(I.t('no.such.key'), 'no.such.key', '모르는 키 = 키 그대로');
    assert.eq(I.t('banner.stage', { n: 2 }), 'Stage 2 / {total}', '안 넘긴 자리표시자는 남는다');
    assert.eq(I.t('banner.stage', { n: 0, total: 0 }), 'Stage 0 / 0', '0 도 값이다');
    I.setLang('ko');
    assert.eq(I.t('banner.stage', { n: 2, total: 7 }), '스테이지 2 / 7', '한국어');
  }));
});

// ─────────────────────────────────────────────────────────────────────────
suite('i18n ④ — 두 언어로 그린 화면', () => {
  for (const lang of I.LANGS) {
    test(`카드 전부 · 패널 · 결과 · 튜토리얼 · 아레나 띠 — {자리표시자} 가 하나도 안 남는다 (${lang})`, inLang(lang, () => {
      const all = everyDrawnText();
      assert.gt(all.length, 1500, `그린 글줄 ${all.length}줄 (vacuous 아님)`);
      const left = all.filter((s) => SLOT_LEFT.test(s));
      assert.eq(left.length, 0, `자리표시자가 남은 글줄 — ${left.slice(0, 5).join(' | ')}`);
    }));
  }

  test('영어 화면엔 한글이 한 글자도 없다 (카드 · 패널 · 결과 · 튜토리얼 · 아레나 띠)', inLang('en', () => {
    const bad = [...new Set(everyDrawnText().filter((s) => HANGUL.test(s)))];
    assert.eq(bad.length, 0, `한글이 남은 글줄 ${bad.length}개 — ${bad.slice(0, 6).join(' | ')}`);
  }));

  test('한국어 화면은 영어 번역이 새지 않는다 — 대표 문구가 원문 그대로', inLang('ko', () => {
    const all = everyDrawnText();
    for (const s of ['상성표', '무기 슬롯', '패시브 슬롯', '보스 특성', '처치', '총점', '튜토리얼 완료']) assert.ok(all.includes(s), `「${s}」`);
    for (const s of ['Matchup Chart', 'Weapon Slots', 'Total', 'Tutorial complete']) assert.eq(all.includes(s), false, `영어 「${s}」 가 없다`);
  }));

  for (const lang of I.LANGS) {
    test(`패널 글자는 패널 안이다 — 슬롯 · 패시브 · 특성 · 투자를 가장 긴 이름으로 채운 판, 진화 전(힌트) · 진화 뒤 (${lang})`, inLang(lang, () => {
      const v = loadData().rules.view;
      const L = [4, v.panelLeftW - 4];
      const R = [v.arena.x + v.arena.w + 4, v.logicalW - 4];
      let n = 0;
      for (const evolved of [false, true]) {
        const { ctx, rec } = recordingCtx();
        drawPanels(ctx, fullWorld(evolved), pal());
        for (const r of rec.texts) {
          const l = leftOf(r);
          const side = r.x < v.panelLeftW ? L : R;
          assert.ok(l >= side[0] - 0.5 && l + r.w <= side[1] + 0.5, `[${lang}] «${r.t}» ${r.px}px — [${l.toFixed(0)}, ${(l + r.w).toFixed(0)}] ⊄ [${side[0]}, ${side[1]}]`);
          n += 1;
        }
      }
      assert.gt(n, 60, `검사한 패널 글줄 ${n} (vacuous 아님)`);
    }));
  }

  for (const lang of I.LANGS) {
    test(`무기 행 — 이름 · 분류 칩 · 진화 힌트 · 레벨이 서로 겹치지 않는다 (무기 전부 · 진화 임박 · 진화 뒤) (${lang})`, inLang(lang, () => {
      const v = loadData().rules.view;
      const h = loadData().rules.hud;
      const x0 = v.arena.x + v.arena.w + h.panelPadPx;
      let rows = 0;
      for (const def of loadData().weapons.weapons) {
        for (const evolved of [false, true]) {
          const w = mkW();
          for (const s of w.slots) { s.weaponId = null; s.family = ''; }
          const si = giveWeapon(w, def.id);
          w.slots[si].level = evolved ? WEAPON_MAX_LEVEL : WEAPON_EVOLVE_LEVEL - 1;
          w.slots[si].evolved = evolved;
          const { ctx, rec } = recordingCtx();
          drawPanels(ctx, w, pal());
          const name = I.weaponNameAt(def, evolved);
          const nameRow = rec.texts.find((r) => r.t === name && r.x >= x0);
          assert.ok(nameRow !== undefined, `[${lang}] ${def.id}: 이름 「${name}」 이 그려졌다`);
          const row = rec.texts.filter((r) => r.x >= x0 && Math.abs(r.y - nameRow.y) < 0.5 && r !== nameRow && !/^\d$/.test(r.t))
            .map((r) => ({ t: r.t, l: leftOf(r), r: leftOf(r) + r.w })).sort((a, b) => a.l - b.l);
          let prev = { t: name, r: leftOf(nameRow) + nameRow.w };
          for (const c of row) {
            assert.ok(prev.r <= c.l + 0.5, `[${lang}] ${def.id}${evolved ? '(진화)' : ''}: 「${prev.t}」(…${prev.r.toFixed(0)}) 와 「${c.t}」(${c.l.toFixed(0)}…) 가 겹친다`);
            prev = c;
          }
          rows += 1;
        }
      }
      assert.gt(rows, 20, `검사한 행 ${rows} (vacuous 아님)`);
    }));
  }
});

// ─────────────────────────────────────────────────────────────────────────
//  ⑤ 영어 짝 — render.test 의 한국어 검사(진화 칩 · 소제목 · 조준 값 · 각속도 단위 · 데모 안내 · 클리어 시간)를 영어로
// ─────────────────────────────────────────────────────────────────────────
suite('i18n ⑤ — 영어 화면의 약속 (render.test 한국어 검사의 짝)', () => {
  test('진화 카드 = 칩 「… evolution」 · 제목 = 영어 진화 이름 · 소제목 「Lv.N level-up」 · 조준 값은 이름으로(원문 식별자 금지)', inLang('en', () => {
    let saw = 0;
    for (const def of loadData().weapons.weapons) {
      const w = mkW();
      let si = w.slots.findIndex((s) => s.weaponId === def.id);
      if (si < 0) si = giveWeapon(w, def.id);
      const texts = drawCard(w, { category: 'weaponLevel', key: 'x', slot: si, weaponId: def.id, from: WEAPON_EVOLVE_LEVEL - 1, to: WEAPON_EVOLVE_LEVEL, isEvolution: true, weight: 1 }).texts.map((r) => r.t);
      assert.ok(texts.includes(I.CONTENT_EN.weapons[def.id].evo.name), `${def.id}: 제목 = 영어 진화 이름`);
      assert.ok(texts.some((t) => /evolution$/.test(t)), `${def.id}: 칩이 「… evolution」`);
      const scalar = Object.values(def.levels[WEAPON_EVOLVE_LEVEL - 1]).some((x) => !Array.isArray(x));
      assert.eq(texts.includes(`Lv.${WEAPON_EVOLVE_LEVEL} level-up`), scalar, `${def.id}: 소제목은 진화 칸에 수치가 있을 때만`);
      for (const t of texts) assert.eq(/\b(randomInArena|densest|nearest|forward|sweep)\b/.test(t), false, `${def.id}: 조준 방식이 원문으로 뜨지 않는다 (${t})`);
      if (def.id === 'barrage') { assert.ok(texts.some((t) => t.includes(`${I.VALUE_EN.randomInArena} → ${I.VALUE_EN.densest}`)), '바라지: 「Targeting Random → Crowds」'); saw += 1; }
    }
    assert.eq(saw, 1, '전제: 바라지가 있다');
  }));

  test('각도/초 키는 «°/s» — 「Orbit speed 90°/s → 120°/s」(«s» 만 붙으면 느려지는 것으로 읽힌다)', inLang('en', () => {
    const w = mkW();
    const oi = giveWeapon(w, 'orbit');
    const def = loadData().weapons.weapons.find((x) => x.id === 'orbit');
    const texts = drawCard(w, { category: 'weaponLevel', key: 'x', slot: oi, weaponId: 'orbit', from: 1, to: 2, isEvolution: false, weight: 1 }).texts.map((r) => r.t);
    const want = `${I.PARAM_EN.angularSpeedDegSec} ${def.base.angularSpeedDegSec}°/s → ${def.levels[1].angularSpeedDegSec}°/s`;
    assert.ok(texts.includes(want), `「${want}」 (${texts.filter((t) => t.includes('Orbit')).join(' | ')})`);
  }));

  test('데모 드래프트 안내엔 Pick · Confirm 이 없다(그 말대로 누르면 데모에서 튕겨 나간다) · 사람 드래프트엔 있다', inLang('en', () => {
    const w = mkW();
    const fi = w.slots.findIndex((s) => s.weaponId === 'forward');
    const card = { category: 'weaponLevel', key: 'x', slot: fi, weaponId: 'forward', from: 1, to: 2, isEvolution: false, weight: 1 };
    const human = drawCard(w, card).texts.map((r) => r.t);
    const auto = drawCard(w, card, true).texts.map((r) => r.t);
    assert.ok(human.some((t) => t.includes('1 / 2 / 3 Pick') && t.includes('Confirm')), '사람 = 「1 / 2 / 3 Pick … Confirm」');
    assert.eq(auto.some((t) => /Pick|Confirm/.test(t)), false, '데모엔 Pick · Confirm 이 없다');
    assert.ok(auto.some((t) => t.includes(I.UI.en['draft.hintAuto'])), '데모 = 「Demo — the bot is choosing」');
  }));

  test('결과 화면 — 클리어면 「CLEAR!」 아래 「Clear time m:ss」 · 시간 초과 사망엔 「Time up」 · 사망엔 클리어 시간이 없다', inLang('en', () => {
    const shot = (won, cause) => {
      const w = mkW();
      w.tick = 43554; w.run.won = won; w.run.deathCause = cause;
      const { ctx, rec } = recordingCtx();
      drawResults(ctx, w, pal(), tally(w), 'seed');
      return rec.texts.map((r) => r.t);
    };
    const win = shot(true, null);
    assert.ok(win.includes('CLEAR!'), '클리어');
    const sec = 43554 / loadData().rules.loop.tickHz / loadData().meta.difficulty.normal.speed;
    assert.ok(win.includes(`Clear time ${clockText(sec)}`), `「Clear time ${clockText(sec)}」 (${win.join(' | ')})`);
    const timeout = shot(false, 'timeout');
    assert.ok(timeout.includes('GAME OVER') && timeout.includes('Time up'), '시간 초과 사망');
    assert.eq(timeout.some((t) => t.startsWith('Clear time')), false, '사망엔 클리어 시간 없음');
  }));
});

// ─────────────────────────────────────────────────────────────────────────
//  ⑥ 같은 뜻 한 이름 (㊿-zq) — 사용자가 받은 피드백(2026-12-01) 「같은 말, 두 이름: 무기 카드는 Attack interval,
//    Overclock 카드는 Shorter fire interval」. 카드 · 패널 · 설명이 한 가지를 두 이름으로 부르면 여기서 걸린다(두 언어 모두).
// ─────────────────────────────────────────────────────────────────────────
suite('i18n ⑥ — 같은 뜻 한 이름 (㊿-zq)', () => {
  for (const lang of I.LANGS) {
    test(`오버클럭이 줄이는 값(rateKey) = 새 무기 카드 · 레벨업 줄 · 오버클럭 설명에서 같은 이름 — 오빗·빔·옵션·노바 포함 (${lang})`, inLang(lang, () => {
      const d = loadData();
      const name = I.t('stat.attackInterval');
      let newCards = 0; let levelLines = 0;
      for (const def of d.weapons.weapons) {
        const hk = d.rules.passiveHooks[def.family];
        const rk = hk && hk.rateKey ? hk.rateKey : null;
        if (rk === null) continue;
        const fresh = drawCard(mkW(), { category: 'newWeapon', key: 'x', weaponId: def.id, slot: 1, weight: 1 }).texts.map((r) => r.t);
        assert.ok(fresh.some((t) => t.startsWith(`${name} `)), `${def.id}: 새 무기 카드에 「${name} …」 (${fresh.join(' | ')})`);
        newCards += 1;
        const j = def.levels.findIndex((l, i) => i >= 1 && l !== null && typeof l === 'object' && l[rk] !== undefined);
        if (j < 0) continue;                                      // 그 키를 바꾸는 레벨 칸이 없는 무기
        const w = mkW();
        let si = w.slots.findIndex((s) => s.weaponId === def.id);
        if (si < 0) si = giveWeapon(w, def.id);
        w.slots[si].level = j;
        w.slots[si].evolved = j >= WEAPON_EVOLVE_LEVEL;
        const texts = drawCard(w, { category: 'weaponLevel', key: 'x', slot: si, weaponId: def.id, from: j, to: j + 1, isEvolution: j + 1 === WEAPON_EVOLVE_LEVEL, weight: 1 }).texts.map((r) => r.t);
        assert.ok(texts.some((t) => t.startsWith(`${name} `) && t.includes('→')), `${def.id} Lv${j}→${j + 1}: 레벨업 줄도 「${name} a → b」 (${texts.filter((t) => t.includes('→')).join(' | ')})`);
        levelLines += 1;
      }
      assert.gt(newCards, 10, `rateKey 가 있는 무기 ${newCards}종 (vacuous 아님)`);
      assert.gt(levelLines, 5, `rateKey 를 바꾸는 레벨 칸 ${levelLines}개 (vacuous 아님)`);
      const oc = d.passives.passives.find((p) => p.stat === 'fireRateMul');
      assert.ok(I.passiveDesc(oc).toLowerCase().includes(name.toLowerCase()), `오버클럭 설명도 「${name}」 (${I.passiveDesc(oc)})`);
    }));

    test(`카드 · 패널 · 설명이 같은 말을 쓴다 — 보급 · 속성 투자 · 탄 · 공전 속도 · 적이 몰린 곳 · 포격 · 연쇄 수 · 노바 감속 · 경험치 · 미사일 · 빔 (${lang})`, inLang(lang, () => {
      const d = loadData();
      const low = (s) => String(s).toLowerCase();
      const W = (id) => d.weapons.weapons.find((x) => x.id === id);
      const P = (stat) => d.passives.passives.find((x) => x.stat === stat);
      const f = d.meta.draft.fallback;
      assert.eq(I.t('cat.resupply'), I.fallbackName(f), '보급 카드: 칩 = 제목');
      assert.ok(low(I.t('panel.invest')).startsWith(low(I.t('cat.element'))), `속성 투자: 패널 「${I.t('panel.invest')}」 ⊃ 칩 「${I.t('cat.element')}」`);
      for (const k of ['projSpeed', 'projRadius']) assert.ok(I.paramLabel(k).startsWith(I.t('class.bullet')), `플레이어 탄: ${k} 이름표 「${I.paramLabel(k)}」 = 분류 칩 「${I.t('class.bullet')}」의 말`);
      assert.ok(low(I.passiveDesc(P('orbitMul'))).includes(low(I.paramLabel('angularSpeedDegSec'))), `궤도 확장 설명 ⊃ 「${I.paramLabel('angularSpeedDegSec')}」`);
      assert.ok(low(I.evoDesc(W('barrage'))).includes(low(I.valueLabel('densest'))), `오비탈 스트라이크 설명 ⊃ 조준 값 「${I.valueLabel('densest')}」`);
      const strike = I.paramLabel('strikesPerVolley').split(' ')[0];
      assert.ok(low(I.weaponDesc(W('barrage'))).includes(low(strike)), `바라지 설명 ⊃ 「${strike}」(포격 수 이름표의 말)`);
      assert.eq(I.paramLabel('evoChainCount'), I.paramLabel('chainCount'), '연쇄 횟수: 체인 리턴 = 체인 라이트닝');
      const slowWord = lang === 'en' ? 'attack' : '사격';
      assert.ok(low(I.paramLabel('evoActionSlowSec')).includes(slowWord) && low(I.weaponDesc(W('nova'))).includes(slowWord), `노바: 감속 이름표 · 설명이 같은 말 「${slowWord}」`);
      const xp = lang === 'en' ? 'XP' : '경험치';
      const tut = I.tutorialLines(d.tutorial.steps.find((s) => s.id === 'levelup')).join(' ');
      assert.ok(I.passiveDesc(P('areaMul')).includes(xp) && tut.includes(xp), `경험치: 확장 코일 설명 · 튜토리얼이 같은 말 「${xp}」`);
      for (const id of ['missile', 'beam']) assert.ok(low(I.weaponDesc(W(id))).includes(low(I.weaponName(W(id)))), `${id}: 설명이 무기 이름의 물건을 말한다(로켓 · 레이저가 아니다) — ${I.weaponDesc(W(id))}`);
      if (lang === 'en') {
        assert.ok(I.evoDesc(W('chain')).includes('×2') && !/super-effective/i.test(I.evoDesc(W('chain'))), '폭풍: 상성은 상성표와 같은 기호 ×2');
        assert.ok(/\bforks?\b/i.test(I.evoDesc(W('beam'))) && I.paramLabel('evoSplitCount') === 'Forks', '프리즘 빔: 설명 · 이름표 = fork');
        assert.ok(/\bblasts?\b/i.test(I.weaponDesc(W('nova'))) && I.paramLabel('intervalSec').startsWith('Blast'), '노바: 설명 · 이름표 = blast');
        assert.ok(I.t('draft.hint').includes('←→ Cursor'), '드래프트 안내: ←→ = Cursor(기체 이동의 Move 와 갈린다)');
      } else {
        assert.ok(I.t('draft.hint').includes('←→ 커서'), '드래프트 안내: ←→ 커서');
      }
    }));

    test(`튜토리얼 배율 줄의 속성 이름 = 속성 이름표 (각인 없는 무기 = 노말) (${lang})`, inLang(lang, () => {
      const tw = mkTutorial();
      tw.tut.i = 0;
      const { ctx, rec } = recordingCtx();
      drawTutorial(ctx, tw, pal(), tutorialStep(tw));
      const line = rec.texts.map((r) => r.t).find((t) => t.includes('→') && t.includes('×'));
      assert.ok(line !== undefined, '전제: 배율 줄이 그려졌다');
      assert.ok(line.includes(I.elementName('normal')) && line.includes(I.elementName('grass')), `「${line}」 ⊃ 「${I.elementName('normal')}」 · 「${I.elementName('grass')}」`);
    }));
  }
});
