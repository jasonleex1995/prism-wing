/**
 * tests/attract-driver.test.mjs — §6.5(v1.10 ㊿-s) 어트랙트 «드라이버»(src/main.js)를 실제로 부팅해서 본다.
 *   core 판정(stage.attractOver)은 tests/attract.test.mjs, 설정값 · 키 읽힘 · 화면으로 안 보이는 배선 넷은 check.mjs S63 이 본다.
 *   이 파일은 그 사이 — 시작 · 끝(키 · 클릭 · 게임 키 조합) · 끝 깃발 · 무입력 시계 · blur · 수정 키 · 창 크기 · 일시정지 · 난이도 화면 ·
 *   사람 드래프트 · ?demo — 를 **화면에 그려진 것**으로 본다. 가짜 전역을 깔아야 하므로 tests/attract-driver.mjs 를 **자식 프로세스**로 돌린다.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { suite, test, assert, loadData, inLang } from '../tools/test.mjs';
import { unknownChars } from '../src/render/dotfont.js';   // ㊿-z 화면에 찍힌 글자가 「?」로 새지 않는지
import { t, UI, DEFAULT_LANG } from '../src/render/i18n.js';   // ㊿-zo 드라이버는 기본 언어(영어)로 부팅한다 — 기대 문구도 그 언어로 만든다

/** 기본 언어(영어)의 문구 — 이 프로세스의 언어 상태와 무관하게(드라이버는 자식 프로세스라 언제나 기본 언어로 부팅한다) */
const enT = (k, v) => inLang(DEFAULT_LANG, () => t(k, v))();

const DRIVER = fileURLToPath(new URL('./attract-driver.mjs', import.meta.url));

function drive(scenario, patch, extraEnv) {
  const env = { ...process.env };
  if (patch) env.PRISM_META_PATCH = JSON.stringify(patch);
  else delete env.PRISM_META_PATCH;
  for (const k of ['PRISM_STORAGE', 'PRISM_STORAGE_MODE', 'PRISM_SEARCH']) delete env[k];   // ㊿-zo 바깥 환경이 판에 새지 않게
  Object.assign(env, extraEnv || {});
  const r = spawnSync(process.execPath, [DRIVER, scenario], { encoding: 'utf8', env, timeout: 60000, maxBuffer: 1 << 24 });
  const line = (r.stdout || '').trim().split('\n').pop() || '';
  let out = null;
  try { out = JSON.parse(line); } catch { out = null; }
  assert.ok(out !== null && r.status === 0 && out.fatal === undefined,
    `드라이버(${scenario})가 끝까지 돌았다 — exit ${r.status} · ${line.slice(0, 300)} ${(r.stderr || '').slice(0, 300)}`);
  assert.eq(out.errors, 0, `드라이버(${scenario}) 프레임 오류 0 — ${JSON.stringify(out.errorSamples)}`);
  return out;
}

suite('attract/드라이버(main.js 부팅) §6.5 ㊿-s', () => {
  test('시작 · 드래프트 · 끝 — 20초 무입력 → 데모 · 체류 = draftDwellSec ÷ 배속 · 사람이 안 누른 입력은 못 끝낸다 · 키 · 클릭 · Ctrl+Esc = 타이틀 · 다음 데모는 다시 20초 뒤 · 스스로 끝나면 결과 화면 없이 타이틀 · 난이도 화면 · 일시정지는 데모로 안 바뀐다', () => {
    const d = loadData();
    // 체류를 알아볼 수 있게 설정을 바꿔 돌린다: 하드(배속 1.1) · 0.5 게임초 → 실시간 454.5ms. 노멀(500) · 헬(400) · 1200 고정 · ÷배속 누락(500)과 모두 다르다
    // ㊿-u 검토: 적 공격 배율과 점수 배율이 세 난이도 모두 같아서(1 · 1.2 · 1.5) «점수 배율을 적 공격이라 쓴» 메뉴가 초록이었다 —
    //   점수 배율만 달리 덮어써 둘을 구별한다(점수 배율은 이 판의 흐름에 영향이 없다).
    const DIFF_PATCH = { hard: { scoreMul: 1.3 }, hell: { scoreMul: 1.7 } };
    const o = drive('flow', { flow: { attract: { difficulty: 'hard', draftDwellSec: 1.2 } }, difficulty: DIFF_PATCH });
    const idleMs = d.meta.flow.attractIdleSec * 1000;
    const wantDwell = (1.2 * 1000) / d.meta.difficulty.hard.speed;   // ㊿-x: 깜빡임 주기(1초)보다 긴 창이라 위상과 무관하게 양쪽이 잡힌다
    const aboutIdle = (v) => v >= idleMs - 50 && v <= idleMs + o.fastMs + 50;
    assert.ok(o.bootTitle, '부팅 = 타이틀');
    assert.ok(o.demoStartMs >= idleMs && o.demoStartMs <= idleMs + o.fastMs + 20, `무입력 ${idleMs}ms 에 데모가 뜬다 — 그 전엔 안 뜬다 (${o.demoStartMs.toFixed(0)}ms)`);
    assert.ok(o.demoTabTitleClean, '데모 중 탭 제목에 시드가 안 붙는다 — 사람의 판이 아니다');
    assert.lte(Math.abs(o.dwellMs - wantDwell), 12, `데모 드래프트 체류 = draftDwellSec ÷ attract.difficulty 배속 (${o.dwellMs}ms · 기대 ${wantDwell.toFixed(1)}ms)`);
    assert.ok(o.cursorShown, '데모 드래프트에 커서(3px 테두리)가 딱 한 장에 있다');
    assert.ok(o.tagOverDraft, '데모 표시가 드래프트 오버레이 «위»에 그려진다');
    // ㊿-z4 사용자 「부수적인 설명들을 모두 제거해줘」 — 좌 패널은 «지금 상태»만 말한다(§5.6).
    //   표와 보스 특성 칸은 남아야 하므로, 사라진 것과 남은 것을 같이 못 박는다(둘 다 없으면 패널이 통째로 빈 것이다).
    assert.ok(o.playTexts.length > 0, '전제: 플레이 중 한 프레임의 글자를 받았다');
    assert.ok(o.playTexts.includes(enT('panel.matrix')) && o.playTexts.includes(enT('panel.traits')), '좌 패널의 표와 보스 특성 칸은 남는다(기본 언어 = 영어, ㊿-zo)');
    for (const gone of ['세로 = 내 스탠스 / 가로 = 적', '적 속성 키의 오른쪽 이웃이 정답 키',
      'W(불) → E · E(물) → R · R(풀) → W', '보스를 잡으면 금색 구슬이 나온다']) {
      assert.eq(o.playTexts.includes(gone), false, `좌 패널이 「${gone}」를 설명하지 않는다`);
    }
    // ㊿-x 「PRESS ANY KEY」는 실시간으로 깜빡인다 — 월드 시계가 멈추는 드래프트 체류 중에도(양쪽 상태가 다 나온다)
    assert.ok(o.blinkOn > 0 && o.blinkOff > 0, `PRESS ANY KEY 가 깜빡인다 (보인 프레임 ${o.blinkOn} · 안 보인 프레임 ${o.blinkOff})`);
    assert.eq(o.humanDraftInDemo, false, '데모 드래프트에 «1 / 2 / 3 선택» 안내가 안 뜬다');
    assert.ok(o.modifierKeepsDemo, '수정 키 단독 · 게임이 안 쓰는 키와의 조합(Cmd+Shift+4)은 데모를 끝내지도 일시정지하지도 않는다');
    assert.ok(o.blurKeepsDemo, 'blur 는 데모를 끝내지도 일시정지하지도 않는다');
    assert.ok(o.returnKeepsDemo, 'focus · 탭 숨김/복귀는 데모를 끝내지 않는다');
    assert.ok(o.keyExitsToTitle, '아무 키 = 다음 프레임에 타이틀');
    assert.ok(aboutIdle(o.nextDemoAfterMs), `끝난 뒤 다음 데모는 다시 ${idleMs}ms 뒤 — 곧바로 이어지지 않는다 (${o.nextDemoAfterMs.toFixed(0)}ms)`);
    assert.ok(o.demoSurvives3s, '새 데모는 스스로 금방 끝나지 않는다(끝 깃발이 남아 있지 않다)');
    assert.ok(o.clickExitsToTitle, '클릭 = 타이틀');
    assert.ok(o.ctrlAloneKeepsDemo, 'Ctrl 단독은 입력이 아니다');
    assert.ok(o.ctrlEscExitsToTitle, '게임 키가 섞인 조합(Ctrl+Esc)은 입력 — «일시정지»가 아니라 타이틀');
    assert.ok(o.ctrlSpaceExitsToTitle, '게임 키는 물리 키(e.code)로 가른다 — Ctrl+Space(key « » · code Space)도 타이틀(배너 건너뛰기 · 난이도 화면이 아니다)');
    assert.ok(o.heldSpaceStaysTitle, '데모를 끝낸 Space 를 누르고 있어도 타이틀에서 «시작»으로 새지 않는다');
    assert.ok(o.freshSpaceOpensDifficulty, '새로 누른 Space = 난이도 화면');
    // ㊿-z6 난이도 메뉴 = ×속도 · ×점수 «둘뿐» (사용자 「그냥 속도랑 score 만 보여지면 좋을것 같아」).
    //   값은 meta.difficulty 가 소유한다. 적의 세기(체력·공격력·발사 주기)는 셋 다 화면에 없다.
    for (const [id, name] of [['normal', 'NORMAL'], ['hard', 'HARD'], ['hell', 'HELL']]) {   // ㊿-z 영어 표기
      const t = { ...d.meta.difficulty[id], ...(DIFF_PATCH[id] || {}) };
      if (id !== 'normal') assert.ok(t.speed !== t.scoreMul, `전제: ${name} 의 속도 ×${t.speed} ≠ 점수 ×${t.scoreMul} (두 칸이 서로를 가장할 수 없다)`);
      //   ㊿-z — 이름과 배율이 두 열로 갈라졌다. 둘 다 화면에 있어야 한다(이름만 있고 배율이 빠지면 메뉴가 아무 말도 안 한다).
      const want = `×${t.speed} SPEED · ×${t.scoreMul} SCORE`;
      assert.ok(o.difficultyTexts.includes(name), `난이도 메뉴에 「${name}」 (${o.difficultyTexts.join(' | ')})`);
      assert.ok(o.difficultyLines.includes(want), `난이도 메뉴에 「${want}」 (${o.difficultyLines.join(' | ')})`);
    }
    // ㊿-z6 — 적의 «세기»는 셋 다 숨긴다. 하나만 적으면 거짓이 되기 때문이다(공격력만 적고 발사 주기를 빼면 헬이 하드와 같아 보인다).
    for (const gone of ['ENEMY ATK', 'FIRE', 'HP']) {
      assert.eq(o.difficultyTexts.some((s) => s.includes(gone)), false, `난이도 화면에 「${gone}」 이 없다`);
    }
    // 체력 배율은 난이도 화면 «어디에도» 없다 — 메뉴 줄만 보면 따로 그린 줄(예: 「체력 ×0.81」)을 놓친다(검토)
    assert.eq(o.difficultyTexts.some((s) => s.includes('HP')), false, '체력 배율은 난이도 화면 어디에도 안 보인다(㊿-z 영어 표기에서도)');
    for (const id of ['normal', 'hard']) {
      const hp = d.meta.difficulty[id].hpMul;
      assert.eq(o.difficultyTexts.some((s) => s.includes(`×${hp}`)), false, `${id} 체력 배율 ×${hp} 가 화면에 안 보인다`);
    }
    assert.ok(o.difficultyIdleNoDemo, '난이도 화면에선 25초 무입력에도 데모가 안 뜬다 — 데모는 타이틀에서만');
    // ㊿-z 도트로 찍은 문구 전수 — 글자판에 없는 글자는 「?」로 나가고 화면을 봐야만 알게 된다(§7.9.1).
    //   타이틀 · 어트랙트 · 난이도 · 옵션을 다 거친 뒤라 이 판에 나오는 문구가 여기 다 모여 있다.
    assert.ok(o.optionsShown && o.optionsEscBackToTitle, '전제: 옵션 화면까지 들렀다 왔다(그 화면 문구도 전수에 든다)');
    assert.gte(o.dotStrings.length, 15, `도트로 찍은 문구가 모였다 (${o.dotStrings.length}개)`);
    for (const line of o.dotStrings) {
      assert.deepEq(unknownChars(line), [], `「${line}」 — 도트 글자판에 없는 글자가 없다`);
    }
    //   ㊿-zp 타이틀 맨 아래 제작 크레딧 — 소스 조각(S70 ⑥)만이 아니라 «실제로 그려진 문구»로도 본다
    assert.ok(o.dotStrings.includes('PRESENTED BY JASON LEE'), `타이틀 크레딧 = 「PRESENTED BY JASON LEE」 (${o.dotStrings.filter((t) => t.startsWith('PRESENTED')).join(' | ')})`);
    assert.ok(o.escBackToTitle, '난이도 화면에서 Esc = 타이틀');
    const maxEnd = (d.meta.flow.themeBannerSec + d.stages.phase.mobPhaseSec) * 1000 * 1.35;
    assert.ok(o.naturalEndMs >= 0 && o.naturalEndMs <= maxEnd && o.naturalEndTitle,
      `데모가 스스로 끝나면(사망 · 잡몹 페이즈 끝) 결과 화면 없이 타이틀 — 보스전까지 이어지지 않는다 (${o.naturalEndMs.toFixed(0)}ms ≤ ${maxEnd.toFixed(0)}ms)`);
    assert.ok(aboutIdle(o.afterEndNextDemoMs), `입력 없이 끝났어도 다음 데모는 다시 ${idleMs}ms 뒤 — 타이틀에 올 때마다 무입력 시계를 새로 잰다 (${o.afterEndNextDemoMs.toFixed(0)}ms)`);
    assert.ok(o.humanDraftSeen, '사람 판의 드래프트 = «1 / 2 / 3 선택» 안내(데모 안내가 새지 않는다)');
    assert.ok(o.humanDraftWaits, '사람 드래프트는 입력을 기다린다(스스로 고르지 않는다)');
    assert.ok(o.pauseShown && o.pauseHolds25s, '사람 판의 일시정지는 25초 무입력에도 데모로 바뀌지 않는다');
  });

  test('사망으로 끝난 데모도 결과 화면 없이 타이틀 — 다음 데모도 다시 20초 뒤', () => {
    const d = loadData();
    // 한 번 맞으면 죽게 해서 «사망» 길을 확실히 탄다(잡몹 페이즈 끝 길은 위 흐름 테스트가 탄다)
    const o = drive('death', { flow: { attract: { difficulty: 'normal' } }, difficulty: { normal: { enemyDmgMul: 1000000 } } });
    const idleMs = d.meta.flow.attractIdleSec * 1000;
    assert.ok(o.endMs >= 0 && o.endMs < d.stages.phase.mobPhaseSec * 1000, `잡몹 페이즈가 끝나기 전에(= 사망으로) 끝났다 (${o.endMs.toFixed(0)}ms)`);
    assert.ok(o.endTitle, '사망 → 결과 화면이 아니라 타이틀');
    assert.ok(o.afterEndNextDemoMs >= idleMs - 50 && o.afterEndNextDemoMs <= idleMs + o.fastMs + 50,
      `사망 뒤 다음 데모도 다시 ${idleMs}ms 뒤 (${o.afterEndNextDemoMs.toFixed(0)}ms)`);
  });

  test('데모 중 창이 최소 크기 밑으로 줄면 데모를 끝낸다 — 돌아오면 타이틀(일시정지 · 드래프트가 남지 않는다)', () => {
    const o = drive('small');
    assert.ok(o.demoRunning, '전제: 데모가 돌고 있다');
    assert.ok(o.smallShown, '창이 작으면 «창이 너무 작습니다»');
    assert.ok(o.restoredTitle, '창이 돌아오면 타이틀');
    assert.ok(o.stillTitle3s, '3초 뒤에도 타이틀(일시정지 · 드래프트 아님)');
  });

  test('?demo 는 그대로 — 고정 시드 · 카드 1.2초 · 데모 표시 없음 · 드래프트는 «봇이 고르는 중»', () => {
    const o = drive('demo');
    assert.eq(o.tagSeen, false, '?demo 에는 어트랙트 표시가 없다');
    assert.ok(o.autoDraftDwellMs >= 1200 && o.autoDraftDwellMs <= 1212, `?demo 드래프트 체류 1200ms (${o.autoDraftDwellMs}ms)`);
    assert.ok(/— 00000008$/.test(o.tabTitle), `?demo = 고정 시드 00000008 — 탭 제목 (${o.tabTitle})`);
    assert.eq(o.humanDraftSeen, false, '?demo 드래프트에 «1 / 2 / 3 선택» 안내가 없다');
    assert.ok(o.perfOff, '?perf 없이는 끊김 기록기도 오버레이도 없다 (㊿-zl)');
  });

  test('㊿-zl ?perf — 오버레이를 그리고 · 끊긴 프레임만 그 순간과 함께 기록하고 · 패널은 캐시를 거친다', () => {
    const o = drive('perf');
    assert.ok(o.perfObj, 'window.__perf 가 있다(테스터가 콘솔에서 기록을 꺼낼 수 있다)');
    assert.eq(o.hitchesAtSmooth, 0, '16ms 간격만 흐른 동안 끊김 0');
    assert.ok(o.hitchRecorded, '90ms 간격 한 번 = 끊김 한 건');
    const h = o.lastHitch;
    assert.ok(h !== null && h.intervalMs === 90 && h.state === 'PLAY' && /^s1:/.test(h.where) && h.enemies >= 0,
      `끊김 기록에 그 순간의 상황이 붙는다 (${JSON.stringify(h)})`);
    const hitch1 = enT('perf.line3', { n: 1 }).split(' · ')[0];   // ㊿-zo 「Hitches 1」(한국어 「끊김 1회」)
    assert.ok(o.perfLines.some((t) => t.startsWith('PERF ')) && o.perfLines.some((t) => t.startsWith(hitch1)),
      `오버레이가 그려진다 (${o.perfLines.join(' | ')})`);
    assert.ok(o.perfLines.some((t) => t.startsWith('#1 ')), '최근 끊김 줄이 오버레이에 보인다');
    assert.eq(o.layerCanvases, 1, '패널 캐시 캔버스 한 장(본 캔버스와 같은 크기)');
    assert.ok(o.layerPanelText && !o.screenPanelText, '패널 글자는 캐시에 그려지고, 본 화면에는 찍힌다(drawImage)');
    assert.gt(o.drawImages, 300, `프레임마다 캐시를 찍는다 (${o.drawImages}회)`);
  });
});

// ─────────────────────────────────────────────────────────────────────────
// §7.9.3(v1.10 ㊿-zo) 화면 언어 — 기본 영어 · 옵션의 ← → · 저장(§14 opts.lang) · ?lang= · 상위 v · 막힌 저장소
//   사용자(2026-12-01) 「영어가 default가 되게끔」. main.js 를 실제로 부팅해 탭 제목 · <html lang> · 저장소 · 그려진 글자로 본다.
// ─────────────────────────────────────────────────────────────────────────
const KEY_STORE = (lang, extra) => JSON.stringify({ v: 1, opts: { lang, ...(extra || {}) } });
let langRun = null;                                   // lang 판은 한 번만 돌리고 두 검사가 나눠 본다(자식 프로세스 한 번)
const runLang = () => (langRun === null ? (langRun = drive('lang')) : langRun);

suite('attract/드라이버 — §7.9.3 ㊿-zo 화면 언어', () => {
  test('저장값이 없으면 영어 · 옵션에 언어 줄(ENGLISH · KOREAN) · → 로 한국어 = 탭 제목 · <html lang> · 저장 · 끝에서 돌아온다', () => {
    const o = runLang();
    assert.eq(o.bootLang, 'en', '부팅 = 영어(<html lang>)');
    assert.eq(o.bootTitle, UI.en['doc.title'], '부팅 탭 제목 = 영어');
    assert.ok(o.bootTitleScreen, '부팅 = 타이틀');
    assert.eq(o.storedAtBoot, null, '부팅은 저장소에 아무것도 쓰지 않는다');
    for (const want of ['LANGUAGE', 'ENGLISH', 'KOREAN', '[LEFT/RIGHT] LANGUAGE']) {
      assert.ok(o.optionsTexts.includes(want), `옵션 화면에 「${want}」 (${o.optionsTexts.join(' | ')})`);
    }
    assert.eq(o.afterRightLang, 'ko', '→ = 한국어');
    assert.eq(o.afterRightTitle, UI.ko['doc.title'], '탭 제목도 한국어');
    assert.eq(o.storedAfterRight, KEY_STORE('ko'), `저장 = §14 단일 키 nan2026.v1 · opts.lang (${o.storedAfterRight})`);
    assert.eq(o.afterWrapLang, 'en', '마지막 언어에서 → = 처음으로 돌아온다');
    assert.eq(o.afterLeftLang, 'ko', '← = 앞 언어');
    assert.ok(o.backToTitle, 'Esc = 타이틀');
  });

  test('한국어로 연 사람 판 — 배너 · 패널 · 일시정지가 한국어 · 일시정지 위 옵션에서 영어로 바꾸면 같은 판의 패널 · 일시정지 · 탭 제목이 곧바로 영어', () => {
    const o = runLang();
    assert.ok(o.bannerKo, '스테이지 배너 = 「스테이지 1 / N」');
    assert.ok(o.playPanelKo, '플레이 중 패널 = 「상성표」 · 「무기 슬롯」 (영어가 섞이지 않는다)');
    assert.ok(o.runTitleKo.startsWith(`${UI.ko['doc.title']} — `), `판의 탭 제목 = 한국어 제목 — 시드 (${o.runTitleKo})`);
    assert.ok(o.pauseKo, '일시정지 = 「일시정지」');
    assert.eq(o.storedAfterLeftInRun, KEY_STORE('en'), '판 중에 바꿔도 저장된다');
    assert.ok(o.pauseEn, '옵션에서 돌아온 일시정지 = 「PAUSED」');
    assert.ok(o.panelEnAfterSwitch, '패널도 영어로 다시 그려졌다(패널 캐시의 서명에 언어가 들어 있다)');
    assert.eq(o.runTitleEn, o.runTitleKo.replace(UI.ko['doc.title'], UI.en['doc.title']), `탭 제목의 시드 꼬리는 그대로 · 제목만 영어 (${o.runTitleEn})`);
  });

  test('저장된 한국어로 부팅 · 영어로 바꿔도 다른 칸(opts.volume)은 지우지 않는다', () => {
    const o = drive('lang-saved', null, { PRISM_STORAGE: KEY_STORE('ko', { volume: 0.5 }) });
    assert.eq(o.bootLang, 'ko', '저장값 = 한국어 → 한국어로 부팅');
    assert.eq(o.bootTitle, UI.ko['doc.title'], '탭 제목 = 한국어');
    assert.eq(o.afterRightLang, 'en', '→ = 영어');
    assert.eq(o.storedAfterRight, KEY_STORE('en', { volume: 0.5 }), `한 칸만 바꾼다 (${o.storedAfterRight})`);
  });

  test('?lang=ko 는 저장값을 이긴다 — 그리고 저장하지 않는다(이번 방문만)', () => {
    const preset = KEY_STORE('en');
    const o = drive('lang-url', null, { PRISM_STORAGE: preset, PRISM_SEARCH: '?lang=ko' });
    assert.eq(o.bootLang, 'ko', 'URL = 한국어 → 한국어로 부팅');
    assert.eq(o.storedAtBoot, preset, 'URL 언어는 저장소에 쓰지 않는다');
  });

  test('상위 v 의 저장값은 읽지도 덮어쓰지도 않는다 (§14 멀티탭 안전) — 영어로 시작해도 바꾸기는 된다(메모리)', () => {
    const preset = JSON.stringify({ v: 2, opts: { lang: 'ko' }, future: true });
    const o = drive('lang-v2', null, { PRISM_STORAGE: preset });
    assert.eq(o.bootLang, 'en', 'v 불일치 = 저장값 없음 → 영어');
    assert.eq(o.afterRightLang, 'ko', '바꾸기는 된다');
    assert.eq(o.storedAfterRight, preset, '상위 v 데이터는 그대로');
  });

  test('저장소가 막혀 있어도(접근이 던진다) 영어로 시작하고 언어를 바꿀 수 있다 — 프레임 오류 0', () => {
    const o = drive('lang-broken', null, { PRISM_STORAGE_MODE: 'throw' });
    assert.eq(o.bootLang, 'en', '저장소 없음 → 영어');
    assert.eq(o.afterRightLang, 'ko', '메모리로 바꾼다');
    assert.eq(o.storedAfterRight, null, '쓸 곳이 없다 — 조용히 넘어간다(§14 메모리 폴백)');
  });
});
