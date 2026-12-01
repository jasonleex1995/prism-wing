/**
 * src/render/i18n.js — 화면 문구의 언어 (§7.9.3 · v1.10 ㊿-zo) — 영어(기본) · 한국어
 *
 * 사용자(2026-12-01) 「개인적으로 나는 이 버전을 한국인만 플레이할 걸 생각하고 만들었거든? 근데 이제는 영어를 지원해보려고 해.
 *   영어가 default가 되게끔 말이지.」
 *
 * 무엇이 어디 사는가:
 *   · 화면 틀의 문구(패널 제목 · 카드 칩 · 결과 내역 · 일시정지 · 창 크기 경고 …) = 이 파일의 UI 표. 두 언어가 **같은 키**를 갖는다.
 *   · 콘텐츠의 이름·설명(무기 · 패시브 · 특성 · 보스 · 스테이지 · 튜토리얼 · 보급) — **한국어 원문은 data/*.json 에 그대로** 있고,
 *     영어는 이 파일의 CONTENT_EN 이 **데이터 id 로** 든다. 데이터는 한 줄도 바뀌지 않는다 — 데이터는 값의 거처이고(§9.1 D1
 *     「밸런스 아닌 값을 밸런스 파일에 넣지 않는다」), 번역은 «어떻게 말하는가»라 render 의 일이다.
 *   · 도트 폰트 메뉴(타이틀 · 난이도 · 옵션 · 어트랙트)는 원래 영어다(§7.9.1 — 도트판에 한글이 없다). 두 언어에서 같고, 이 표를 거치지 않는다.
 *   · 개발자 진단(throw · console · 로드 실패 화면)은 번역하지 않는다 — 읽는 사람이 만드는 사람이다.
 *
 * ★ 한국어 화면은 ㊿-zn 까지와 **글자 하나 다르지 않다** — 한국어 값은 옮겨 온 원문 그대로다(테스트가 원문 문구로 본다).
 * ★ 언어 상태는 이 모듈이 하나 든다(getLang · setLang). 정하는 쪽은 main.js 다(URL `?lang=` → localStorage `nan2026.v1`.opts.lang → 기본 en, §14).
 *   이 파일은 순수하다 — DOM · localStorage 를 모른다(check.mjs · 테스트가 그대로 import 한다).
 * ★ 막는 곳: S71(두 언어의 키 · 콘텐츠 번역의 빈칸 · 영어 속 한글 · 화면 코드에 남은 한글) · S45(이름표 두 벌) · S59(흡혈 조건 — 두 언어) ·
 *   tests/i18n.test.mjs(두 언어로 그린 화면에 `{자리표시자}` 가 안 남는다 · 영어 카드·패널이 넘치지 않는다).
 */

export const LANGS = ['en', 'ko'];
export const DEFAULT_LANG = 'en';

let cur = DEFAULT_LANG;

/** 저장값 · URL 값 → 아는 언어 코드 | null. 'ko-KR' 같은 지역 꼬리도 받는다. */
export function normalizeLang(v) {
  if (typeof v !== 'string') return null;
  const k = v.trim().toLowerCase().split(/[-_]/)[0];
  return LANGS.indexOf(k) >= 0 ? k : null;
}

export function getLang() { return cur; }

/** 모르는 값이면 기본(영어)으로 — 조용한 «빈 화면»이 아니라 읽히는 화면이 남는다. 반환 = 실제로 걸린 언어. */
export function setLang(v) {
  const k = normalizeLang(v);
  cur = k === null ? DEFAULT_LANG : k;
  return cur;
}

/** 옵션 화면의 ← → — 지금 언어의 이웃(끝에서 돌아온다). 상태는 바꾸지 않는다. */
export function nextLang(dir) {
  const i = LANGS.indexOf(cur);
  const n = LANGS.length;
  return LANGS[((i + (dir < 0 ? -1 : 1)) % n + n) % n];
}

// ---------------------------------------------------------------------------
// UI 표 — 화면 틀의 문구. `{이름}` = 자리표시자(코드가 값을 넘긴다).
// ---------------------------------------------------------------------------
const UI_EN = {
  // 문서 — 탭 제목은 «이 게임을 찾는 사람이 읽는 줄»이라 장르를 말한다(문서 머리)
  'doc.title': 'PRISM WING — Vertical Scrolling Shooter',
  'doc.tutorial': 'Tutorial',

  // main.js — 시스템 글꼴 화면
  'small.title': 'Window too small',
  'small.sub': 'Minimum {w} × {h} — desktop keyboard only',
  'pause.title': 'PAUSED',
  'pause.sub': '[Esc] Resume   ·   [O] Options',
  'banner.stage': 'Stage {n} / {total}',
  'results.seed': 'Seed {seed}',
  'err.render': 'Render error {n} — {msg}',
  // ?perf 오버레이 — 좌 패널 폭(350) 안에 들게 짧게
  'perf.measuring': 'PERF — measuring',
  'perf.line1': 'PERF {fps}fps · p50 {p50} · p95 {p95} · max {max}ms',
  'perf.line2': 'Logic {la}(max {lm}) · Draw {ra}(max {rm}) ms',
  'perf.line3': 'Hitches {n} · Foes {e} · Bullets {eb}/{pb} · Orbs {o}',
  'perf.hitch': '#{n} {where} {ms}ms logic {st} draw {rd}{gc}',

  // 아레나 띠
  'band.crisis': 'CRISIS',
  'band.bossIncoming': '{name} approaching',

  // 패널
  'panel.matrix': 'Matchup Chart',
  'panel.traits': 'Boss Traits',
  'panel.stance': 'Stance',
  'panel.invest': 'Element Boosts',   // ㊿-zq 카드 칩 「Element boost」와 같은 말(원문은 둘 다 「속성 투자」)
  'panel.weapons': 'Weapon Slots',
  'panel.passives': 'Passive Slots',
  'trait.ready': 'Ready',
  'trait.charging': 'Charging',
  'invest.none': 'Not imbued',
  'invest.one': 'Imbues slot 1',
  'invest.many': 'Imbues slots 1–{n}',
  'slots.element': 'Element slots ({n})',
  'slots.neutral': 'Neutral slots ({n})',
  'slot.empty': 'Empty',

  // 무기 분류 칩 — 패시브 설명의 [Bullet] · [Beam] · [Area] · [Orbit] 과 같은 어휘(㊵)
  'class.bullet': 'Bullet',
  'class.beam': 'Beam',
  'class.area': 'Area',
  'class.orbital': 'Orbit',

  // 속성 이름 — 카드는 키 문자가 아니라 이름을 말한다(§11.1)
  'element.normal': 'Normal',
  'element.fire': 'Fire',
  'element.water': 'Water',
  'element.grass': 'Grass',

  // 패시브 카드의 «내 무기» 줄(㊸)
  'passive.affects': 'Affects: {list}',
  'passive.noEffect': 'No effect on your current weapons',

  // 드래프트
  'draft.hint': '1 / 2 / 3 Pick   ←→ Cursor   Space/Enter Confirm',   // ㊿-zq 원문 「커서」 — 「Move」는 기체 이동과 겹쳤다
  'draft.hintAuto': 'Demo — the bot is choosing',
  'draft.queued': 'Pending level-ups',
  'cat.newElement': 'New element weapon',
  'cat.newNeutral': 'New neutral weapon',
  'cat.lvElement': 'Element weapon level',
  'cat.lvNeutral': 'Neutral weapon level',
  'cat.evoElement': 'Element weapon evolution',
  'cat.evoNeutral': 'Neutral weapon evolution',
  'cat.element': 'Element boost',
  'cat.passive': 'Passive',
  'cat.resupply': 'Resupply',   // ㊿-zq 카드 제목(보급 카드 이름)과 같은 말
  'cat.trait': 'Boss trait',
  'card.evoOf': '{name} EVO · {range}',   // 무기 슬롯의 「EVO 3/4」와 같은 말 — 「… evolution · …」은 긴 이름에서 줄을 하나 더 먹었다
  'card.evoGains': 'Lv.{lv} level-up',
  'card.elemTitle': '{el} Boost',
  'card.elemSub.one': 'Your first element-slot weapon can turn {el}',
  'card.elemSub.many': 'Your first {n} element-slot weapons can turn {el}',
  'card.elemDesc.one': '{key} = {el} stance. While in it, your first weapon becomes {el}.',
  'card.elemDesc.many': '{key} = {el} stance. While in it, your first {n} weapons become {el}.',
  'card.new': 'New',
  'card.lvUp': 'Lv.{from} → {to}',
  'card.resupplyDesc': 'Fallback card when valid picks run out — restores HP.',
  'card.traitNew': 'Boss trait · lasts the whole run',
  'card.traitUp': 'Boss trait · Lv.{from} → {to}',

  // 증분 줄(§11.1.1)
  //   ㊿-zq «오버클럭이 줄이는 값»(그 무기의 rateKey)의 이름 — 새 무기 카드 · 레벨업 줄 · 오버클럭 설명이 전부 이 말을 쓴다.
  //   「Fire interval」이 아닌 이유: Fire 는 속성 이름이고(같은 화면에 「Fire Boost」), 오빗·노바는 쏘지 않는다.
  'stat.attackInterval': 'Attack interval',
  'gain.changed': '{label} changed',
  'gain.vsElement': '×{m} vs {el} enemies',
  'gain.dmg': 'Damage {v}',
  'gain.count': 'Projectiles {v}',
  'unit.sec': 's',
  'unit.degPerSec': '°/s',
  'trait.regen': '{v} HP/s',
  'trait.shield': 'every {v}s',
  'trait.lifestealCond': '{val} (HP ≤{hp}% · aimed weapons)',

  // 결과
  'res.clear': 'CLEAR!',
  'res.timeout': 'Time up',
  'res.clearTime': 'Clear time {t}',
  'res.kills': 'Kills',
  'res.bosses': 'Bosses defeated',
  'res.midBosses': 'Midbosses',
  'res.timeBonus': 'Time bonus',
  'res.runClear': 'Run clear',
  'res.noHit': 'No-hit {a}/{b}',
  'res.perfect': 'Perfect',
  'res.scoreMul': 'Score ×{m}',
  'res.total': 'Total',
  'res.keys': '[Space/Enter] Retry   ·   [Esc] Title',

  // 튜토리얼
  'tut.done': 'Tutorial complete',
  'tut.mult': 'Your weapon {a} → Target {b} = Damage {m}',
};

/** ★ 한국어 = ㊿-zn 까지 hud.js · main.js 에 박혀 있던 원문 그대로(글자 하나 바꾸지 않았다). */
const UI_KO = {
  'doc.title': 'PRISM WING — 종스크롤 비행 슈팅 게임',
  'doc.tutorial': '튜토리얼',

  'small.title': '창이 너무 작습니다',
  'small.sub': '최소 {w} × {h} — 데스크톱 키보드 전용',
  'pause.title': '일시정지',
  'pause.sub': '[Esc] 재개   ·   [O] 옵션',
  'banner.stage': '스테이지 {n} / {total}',
  'results.seed': '시드 {seed}',
  'err.render': '렌더 오류 {n} — {msg}',
  'perf.measuring': 'PERF — 측정 중',
  'perf.line1': 'PERF {fps}fps · p50 {p50} · p95 {p95} · 최대 {max}ms',
  'perf.line2': '로직 {la}(최대 {lm}) · 그리기 {ra}(최대 {rm}) ms',
  'perf.line3': '끊김 {n}회 · 적 {e} · 탄 {eb}/{pb} · 구슬 {o}',
  'perf.hitch': '#{n} {where} {ms}ms 로직{st} 그리기{rd}{gc}',

  'band.crisis': '위기',
  'band.bossIncoming': '{name} 강림',

  'panel.matrix': '상성표',
  'panel.traits': '보스 특성',
  'panel.stance': '스탠스',
  'panel.invest': '속성 투자',
  'panel.weapons': '무기 슬롯',
  'panel.passives': '패시브 슬롯',
  'trait.ready': '준비됨',
  'trait.charging': '충전 중',
  'invest.none': '부여 없음',
  'invest.one': '슬롯 1 부여',
  'invest.many': '슬롯 1~{n} 부여',
  'slots.element': '속성 {n}칸',
  'slots.neutral': '무속성 {n}칸',
  'slot.empty': '빈 슬롯',

  'class.bullet': '탄',
  'class.beam': '빔',
  'class.area': '범위',
  'class.orbital': '궤도',

  'element.normal': '노말',
  'element.fire': '불',
  'element.water': '물',
  'element.grass': '풀',

  'passive.affects': '내 무기: {list}',
  'passive.noEffect': '지금 내 무기엔 효과 없음',

  'draft.hint': '1 / 2 / 3 선택   ←→ 커서   Space/Enter 확정',
  'draft.hintAuto': '데모 — 봇이 고르는 중',
  'draft.queued': '대기 중인 레벨업',
  'cat.newElement': '새 속성 무기',
  'cat.newNeutral': '새 무속성 무기',
  'cat.lvElement': '속성 레벨',
  'cat.lvNeutral': '무속성 레벨',
  'cat.evoElement': '속성 진화',
  'cat.evoNeutral': '무속성 진화',
  'cat.element': '속성 투자',
  'cat.passive': '패시브',
  'cat.resupply': '보급',
  'cat.trait': '보스 특성',
  'card.evoOf': '{name} 진화 · {range}',
  'card.evoGains': 'Lv.{lv} 레벨업',
  'card.elemTitle': '{el} 강화',
  'card.elemSub.one': '속성 슬롯의 앞 {n}개 무기를 {el}속성으로 바꿀 수 있다',
  'card.elemSub.many': '속성 슬롯의 앞 {n}개 무기를 {el}속성으로 바꿀 수 있다',
  'card.elemDesc.one': '{key} 키 = {el} 스탠스. 그동안 앞 {n}개 무기가 {el}속성이 된다.',
  'card.elemDesc.many': '{key} 키 = {el} 스탠스. 그동안 앞 {n}개 무기가 {el}속성이 된다.',
  'card.new': '신규 획득',
  'card.lvUp': 'Lv.{from} → {to} 강화',
  'card.resupplyDesc': '유효한 후보가 부족할 때의 폴백 카드 — 회복.',
  'card.traitNew': '보스 특성 · 런 내내',
  'card.traitUp': '보스 특성 · Lv.{from} → {to} 강화',

  'stat.attackInterval': '공격 주기',
  'gain.changed': '{label} 변경',
  'gain.vsElement': '{el} 적에게 ×{m}',
  'gain.dmg': '피해 {v}',
  'gain.count': '발사체 수 {v}',
  'unit.sec': '초',
  'unit.degPerSec': '°/초',
  'trait.regen': '초당 {v} HP',
  'trait.shield': '{v}초마다',
  'trait.lifestealCond': '{val} (HP {hp}%↓ · 조준 무기)',

  'res.clear': '클리어!',
  'res.timeout': '시간 초과',
  'res.clearTime': '클리어 시간 {t}',
  'res.kills': '처치',
  'res.bosses': '보스 격파',
  'res.midBosses': '중간보스',
  'res.timeBonus': '시간 보너스',
  'res.runClear': '런 클리어',
  'res.noHit': '무피격 {a}/{b}',
  'res.perfect': '퍼펙트',
  'res.scoreMul': '점수 ×{m}',
  'res.total': '총점',
  'res.keys': '[Space/Enter] 재시작   ·   [Esc] 타이틀',

  'tut.done': '튜토리얼 완료',
  'tut.mult': '내 무기 {a} → 표적 {b} = 피해 {m}',   // ㊿-zq 속성은 속성 이름표 그대로(각인 없는 무기 = 「노말」 — 옛 「무」는 다른 곳의 「노말」과 갈렸다)
};

export const UI = { en: UI_EN, ko: UI_KO };

const SLOT = /\{(\w+)\}/g;

/**
 * UI 문구. 모르는 키는 **키 그대로** 돌려준다 — 빈칸으로 숨기지 않는다(S71 · 테스트가 키의 존재를 따로 막는다).
 * 넘기지 않은 자리표시자는 `{이름}` 그대로 남는다 — 화면에 보이므로 조용히 지나가지 않는다(tests/i18n.test.mjs 가 전 화면에서 본다).
 */
export function t(key, vars) {
  const table = UI[cur];
  const s = table[key] !== undefined ? table[key] : (UI_EN[key] !== undefined ? UI_EN[key] : key);
  if (vars === undefined || s.indexOf('{') < 0) return s;
  return s.replace(SLOT, (m, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m));
}

/** 속성 이름(노말 · 불 · 물 · 풀). 어휘 밖의 값은 원래 글자를 그대로 보인다. */
export function elementName(e) {
  const k = `element.${e}`;
  return UI[cur][k] !== undefined ? UI[cur][k] : String(e);
}

// ---------------------------------------------------------------------------
// 무기 파라미터 이름표(§11.1.1 증분 줄) — 두 벌. 없는 키는 원래 이름을 그대로 보인다(조용히 숨기지 않는다) — S45 가 빈칸을 막는다.
//   ★ ㊿-zo 전까지 hud.js 의 PARAM_KO 였다. 한국어 값은 옮겨 온 그대로다.
// ---------------------------------------------------------------------------
export const PARAM_KO = {
  dmg: '피해', cooldownSec: UI_KO['stat.attackInterval'], count: '발사체 수', spreadDeg: '산포',   // ㊿-zq 발사 주기 → 공격 주기(오버클럭이 줄이는 값의 이름 하나)
  burstCount: '연사', pierce: '관통', hitCooldownSec: '재타격 간격',
  projSpeed: '탄속', projRadius: '탄 크기', lifetimeSec: '지속',
  rangePx: '사거리', beamWidthPx: '빔 폭', arcDeg: '부채각', radius: '반경',
  blastRadius: '폭발 반경', intervalSec: '폭발 주기', telegraphSec: '예고',
  orbitRadius: '궤도 반경', angularSpeedDegSec: '공전 속도', bodyCount: '공전체 수',
  outRangePx: '사거리', returnSpeed: '귀환 속도', spacingDeg: '투척 간격',
  turnRateDegSec: '선회', acquireRadius: '포착 반경', retargetSec: '재조준',
  strikesPerVolley: '포격 수', strikeIntervalSec: '포격 간격', targetMode: '조준',
  droneCount: '위성 수', droneFireSec: '위성 주기', droneRangePx: '위성 사거리',
  anchorOffsets: '배치', actionSlowSec: '사격 감속', slowSec: '감속', bounceLeft: '벽 반사',   // ㊿-zq 행동 감속 → 사격 감속(노바 설명 「적의 사격을 늦춘다」와 같은 말 — 실제로 적의 발사 주기를 늦춘다)
  // ㉟ 신설 5종
  evoClusterCount: '자탄 수', evoClusterDmgMul: '자탄 피해', chainCount: '연쇄 수', chainRangePx: '연쇄 거리', chainDmgMul: '연쇄 감쇠',
  evoChainCountMul: '연쇄 배율', evoSplitCount: '갈래 수', evoSplitDmgMul: '갈래 피해', evoSplitRangePx: '갈래 거리',
  evoMaxBalls: '최대 공 수', launchDeg: '투척 각', ampPx: '나선 폭', freqHz: '나선 빠르기', evoAmpMul: '나선 폭 배율', evoLifetimeMul: '지속 배율',
  healCooldownSec: '회수 쿨다운', slowMul: '구역 속도',   // ㊿-q — ㊿-p 부터 탄만이 아니라 기체도 늦춘다 · 작을수록 느리다
  // 진화 파라미터 — 불리언은 «켜짐/꺼짐»이라 수치가 없다. desc 가 이미 그것을 말하므로 표기에서 뺀다.
  evoRampSec: '가속까지', evoRampFireRateMul: '가속 후 발사', evoBlastRadius: '폭발 반경',
  evoSecondaryDmgMul: '2차 피해', evoGuardBodies: '방패 공 수',
  evoPullForce: '흡인력', evoChainCount: '연쇄 수', evoRadiusMul: '반경 배수',   // ㊿-zq 체인 라이트닝의 연쇄 수와 같은 이름
  evoTrailDelaySec: '잔상 지연', evoTrailAnchor: '잔상 자리',
  evoRing2Radius: '2단 링', evoActionSlowSec: '사격 감속',
};

export const PARAM_EN = {
  dmg: 'Damage', cooldownSec: UI_EN['stat.attackInterval'], count: 'Projectiles', spreadDeg: 'Spread',
  burstCount: 'Burst', pierce: 'Pierce', hitCooldownSec: 'Re-hit interval',
  projSpeed: 'Bullet speed', projRadius: 'Bullet size', lifetimeSec: 'Duration',   // ㊿-zq 분류 칩 · 패시브의 「Bullet」과 같은 말
  rangePx: 'Range', beamWidthPx: 'Beam width', arcDeg: 'Fan angle', radius: 'Radius',
  blastRadius: 'Blast radius', intervalSec: 'Blast interval', telegraphSec: 'Warning',
  orbitRadius: 'Orbit radius', angularSpeedDegSec: 'Orbit speed', bodyCount: 'Orbs',
  outRangePx: 'Range', returnSpeed: 'Return speed', spacingDeg: 'Throw spacing',
  turnRateDegSec: 'Turn rate', acquireRadius: 'Lock-on radius', retargetSec: 'Retarget',
  strikesPerVolley: 'Strikes', strikeIntervalSec: 'Strike interval', targetMode: 'Targeting',
  droneCount: 'Satellites', droneFireSec: 'Satellite interval', droneRangePx: 'Satellite range',
  anchorOffsets: 'Formation', actionSlowSec: 'Attack slow', slowSec: 'Slow', bounceLeft: 'Wall bounces',
  evoClusterCount: 'Bomblets', evoClusterDmgMul: 'Bomblet damage', chainCount: 'Chain jumps', chainRangePx: 'Chain range', chainDmgMul: 'Chain falloff',
  evoChainCountMul: 'Chain multiplier', evoSplitCount: 'Forks', evoSplitDmgMul: 'Fork damage', evoSplitRangePx: 'Fork range',
  evoMaxBalls: 'Max balls', launchDeg: 'Launch angle', ampPx: 'Spiral width', freqHz: 'Spiral speed', evoAmpMul: 'Spiral width ×', evoLifetimeMul: 'Duration ×',
  healCooldownSec: 'Recovery cooldown', slowMul: 'Zone speed',
  evoRampSec: 'Time to ramp', evoRampFireRateMul: 'Ramped fire rate', evoBlastRadius: 'Blast radius',
  evoSecondaryDmgMul: 'Secondary damage', evoGuardBodies: 'Shield orbs',
  evoPullForce: 'Pull force', evoChainCount: 'Chain jumps', evoRadiusMul: 'Radius ×',
  evoTrailDelaySec: 'Trail delay', evoTrailAnchor: 'Trail position',
  evoRing2Radius: 'Second ring', evoActionSlowSec: 'Attack slow',
};

/** ㊿-r — 문자열 파라미터 값(조준 방식)의 이름. 없는 값은 원래 글자를 그대로 보인다. */
export const VALUE_KO = { forward: '정면', nearest: '가장 가까운 적', sweep: '훑기', randomInArena: '무작위', densest: '적이 몰린 곳' };
export const VALUE_EN = { forward: 'Forward', nearest: 'Nearest enemy', sweep: 'Sweep', randomInArena: 'Random', densest: 'Crowds' };

export function paramLabel(k) {
  const tb = cur === 'ko' ? PARAM_KO : PARAM_EN;
  return tb[k] || k;
}
export function valueLabel(v) {
  const tb = cur === 'ko' ? VALUE_KO : VALUE_EN;
  return tb[v] || v;
}

// ---------------------------------------------------------------------------
// 콘텐츠의 영어 — 데이터 id 로 든다. 한국어는 데이터의 원문을 그대로 쓴다(이 표에 한국어 사본을 두지 않는다 — 갈라질 자리가 없다).
//   범위 = **화면에 나오는 것 전부**: 무기(이름 · 설명 · 진화 이름 · 진화 설명) · 패시브 · 특성 · 스테이지/최종 보스 이름 ·
//   스테이지 이름 · 튜토리얼(제목 · 줄 — 줄 수는 원문과 같다) · 보급 카드. 화면에 안 나오는 이름(잡몹 · 중간보스 · 보스 부위)은 범위 밖이다.
//   설명의 「N」은 원문과 같은 뜻이다 — 구체적인 수는 카드의 증분 줄이 말한다(§11.1.1).
//   패시브 설명의 [분류] 꼬리표는 무기 분류 칩과 같은 어휘다(㊵) — [All] 공용 · [Bullet] · [Beam] · [Area] · [Orbit] · [Ship] 기체.
// ---------------------------------------------------------------------------
export const CONTENT_EN = {
  weapons: {
    forward: { name: 'Vulcan', desc: 'Fires straight ahead nonstop',
      evo: { name: 'Overdrive', desc: 'Fires faster the longer you go without getting hit' } },
    fan: { name: 'Fan-Out', desc: 'Sprays a wide fan of bullets ahead',
      evo: { name: 'Flare Fan', desc: 'Bullets burst in a small blast where they vanish' } },
    seeker: { name: 'Seeker', desc: 'Hunts down and hits the nearest enemy',
      evo: { name: 'Swarm', desc: 'Bullets pick separate targets and retarget on a kill' } },
    lance: { name: 'Lance', desc: 'Charges briefly, then pierces straight ahead',
      evo: { name: 'Railgun', desc: 'Pierces to the screen edge, skewering all in its path' } },
    orbit: { name: 'Orbit', desc: 'Orbs circle you and keep hitting anything they touch',
      evo: { name: 'Aegis', desc: 'One ringed orb erases enemy bullets it touches' } },
    aura: { name: 'Pulse Field', desc: 'Slows enemy bullets and grunts around you',
      evo: { name: 'Singularity', desc: 'Bullets and grunts crawl; small ones get pulled in' } },
    boomerang: { name: 'Return', desc: 'Throws a piercing bullet that flies back to you',
      evo: { name: 'Chain Return', desc: 'Visits nearby enemies on the way back' } },
    barrage: { name: 'Barrage', desc: 'Strikes rain down and slow the enemies they hit',
      evo: { name: 'Orbital Strike', desc: 'Aims at enemy crowds, with wider blasts' } },
    drone: { name: 'Option', desc: 'Satellites follow you and fire',
      evo: { name: 'Phantom Squad', desc: 'One more satellite trails behind the formation' } },
    nova: { name: 'Nova', desc: 'Now and then blasts the area around you, slowing enemy attacks',
      evo: { name: 'Supernova', desc: 'Blasts reach farther and slow enemy attacks longer' } },
    missile: { name: 'Missile', desc: 'Slow missiles explode on impact or when they expire',
      evo: { name: 'Cluster', desc: 'Blasts split into bomblets that explode again' } },
    chain: { name: 'Chain Lightning', desc: 'Lightning leaps from enemy to nearby enemy',
      evo: { name: 'Storm', desc: 'Chains run twice as long and fork in two on ×2 hits' } },
    beam: { name: 'Beam', desc: 'Keeps a beam locked on the nearest enemy',
      evo: { name: 'Prism Beam', desc: 'Forks off its target to scorch nearby enemies' } },
    pinball: { name: 'Pinball', desc: 'A heavy ball bounces off walls and lingers, hitting again and again',
      evo: { name: 'Multiball', desc: 'Splits off another ball at every wall bounce' } },
  },
  passives: {
    overclock: { name: 'Overclock', desc: '[All] Shorter attack interval for every weapon' },
    autoload: { name: 'Multi-Load', desc: '[Bullet] Bullet weapons fire +N projectiles' },
    coating: { name: 'Piercing Coat', desc: '[Bullet] Bullet weapons pierce +N (not Return, Missile, or Pinball)' },
    booster: { name: 'Booster', desc: '[Bullet] Bullets fly faster (Return also flies back faster)' },
    battery: { name: 'Long Battery', desc: '[Bullet] Bullets last +N% longer — they fly farther (Pinball bounces longer)' },
    highvolt: { name: 'High Voltage', desc: '[Beam] Beam weapons deal +N% damage' },
    lens: { name: 'Focus Lens', desc: '[Beam] Beam weapons get +N% width and range' },
    coil: { name: 'Expansion Coil', desc: '[Area] Area weapons get +N% radius · also widens XP pickup range' },
    shockwave: { name: 'Shockwave', desc: '[Area] Area weapons deal +N% damage' },
    orbitext: { name: 'Orbit Extender', desc: '[Orbit] Orbit weapons get +N% damage, orbit radius, and orbit speed' },
    bulkhead: { name: 'Reinforced Hull', desc: '[Ship] Max HP +N' },
    stabilizer: { name: 'Stabilizer', desc: '[Ship] Terrain effects (slow · inertia · heat) −N% (max level = immune)' },
    study: { name: 'Learning Circuit', desc: '[Ship] Gain more XP' },
    resonance: { name: 'Resonance', desc: '[Ship] Amplifies ×2 matchups up to ×3.0 (×1 and ×0.5 unchanged)' },
  },
  traits: {
    regen: { name: 'Regeneration', desc: 'Recover N HP per second' },
    // ★ S59 ②'' — 조건 둘(HP 비율 · 직접 조준하는 무기)을 영어 문장도 전부 말한다. 비율은 effect.hpRatio 와 같아야 한다
    lifesteal: { name: 'Lifesteal', desc: 'While HP is at 50% or less, N% of the damage you deal with weapons you aim yourself returns as HP' },
    shield: { name: 'Shield Generator', desc: 'Every N seconds, a shield forms that fully blocks one hit' },
  },
  bosses: {
    manta: { name: 'Steel Manta' },
    frostCrown: { name: 'Frost Crown' },
    kiln: { name: 'Furnace Colossus' },
    scarab: { name: 'Sun Scarab' },
    thornKing: { name: 'Thorn King' },
    mire: { name: 'Mire Lord' },
    tetrarch: { name: 'Tetrarch' },
  },
  stages: {
    sea: { name: 'Ocean' },
    glacier: { name: 'Glacier' },
    volcano: { name: 'Volcano' },
    desert: { name: 'Desert' },
    forest: { name: 'Forest' },
    bog: { name: 'Swamp' },
    finale: { name: 'Final' },
  },
  tutorial: {
    move: { title: 'Move with the arrow keys',
      lines: ['Try moving up, down, left, and right with the arrow keys.'] },
    autofire: { title: 'Auto attack',
      lines: ['Your ship attacks on its own — there is no fire button.', 'Destroy the 3 enemies ahead.'] },
    levelup: { title: 'Level up',
      lines: ["Move so the XP enemies drop falls inside the dotted circle — you'll absorb it.",
        'When you level up, pick a card to upgrade a weapon, add a new weapon, add a passive, or choose an element.'] },
    stance: { title: 'Switch elements',
      lines: ['Press Q W E R to switch elements and attack.', 'Use the matchup chart to hit enemies harder.'] },
    terrain: { title: 'Terrain effects',
      lines: ['Some terrain has special effects.', 'Try out the different kinds of terrain.'] },
    boss: { title: 'Shielded modules',
      lines: ['Some boss modules are shielded and take no damage.', 'Destroy the unshielded modules to drop the shields.'] },
  },
  fallback: {
    resupply: { name: 'Resupply' },
  },
};

/** 콘텐츠 한 칸 — ko 는 데이터 원문(source), en 은 번역. 번역이 비었으면 원문을 보인다(숨기지 않는다 — S71 이 빈칸을 막는다). */
function pick(source, row, field) {
  if (cur === 'ko' || row === undefined || row === null) return source;
  const v = row[field];
  return typeof v === 'string' && v !== '' ? v : source;
}
const rowOf = (group, id) => (CONTENT_EN[group] !== undefined ? CONTENT_EN[group][id] : undefined);
const evoRow = (def) => { const r = rowOf('weapons', def.id); return r === undefined ? undefined : r.evo; };

/** @param def weapons[] 의 한 행(id · name · desc · evolution) */
export function weaponName(def) { return pick(def.name, rowOf('weapons', def.id), 'name'); }
export function weaponDesc(def) { return pick(def.desc, rowOf('weapons', def.id), 'desc'); }
export function evoName(def) { return pick(def.evolution.name, evoRow(def), 'name'); }
export function evoDesc(def) { return pick(def.evolution.desc, evoRow(def), 'desc'); }
/** 슬롯의 «지금 이름» — 진화했으면 진화 이름 */
export function weaponNameAt(def, evolved) { return evolved ? evoName(def) : weaponName(def); }
/** @param def passives[] 의 한 행 */
export function passiveName(def) { return pick(def.name, rowOf('passives', def.id), 'name'); }
export function passiveDesc(def) { return pick(def.desc, rowOf('passives', def.id), 'desc'); }
/** @param def traits[] 의 한 행 — 또는 특성 카드에서 { id: traitId, name, desc } */
export function traitName(def) { return pick(def.name, rowOf('traits', def.id), 'name'); }
export function traitDesc(def) { return pick(def.desc, rowOf('traits', def.id), 'desc'); }
export function bossName(def) { return pick(def.name, rowOf('bosses', def.id), 'name'); }
export function stageName(def) { return pick(def.name, rowOf('stages', def.id), 'name'); }
/** 보급 카드 — 카드의 id 는 meta.draft.fallback.id */
export function fallbackName(card) { return pick(card.name, rowOf('fallback', card.id), 'name'); }
/** @param step tutorial.steps[] 의 한 행 */
export function tutorialTitle(step) { return pick(step.title, rowOf('tutorial', step.id), 'title'); }
export function tutorialLines(step) {
  const r = cur === 'ko' ? undefined : rowOf('tutorial', step.id);
  return r !== undefined && Array.isArray(r.lines) && r.lines.length > 0 ? r.lines : step.lines;
}
