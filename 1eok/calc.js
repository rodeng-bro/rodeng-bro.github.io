/*
 * 로뎅형의 1억 달성 계산기 — 계산만 담당 (화면 코드 없음)
 * 모든 계산은 원 단위. 입력은 만 원 단위로 받아 10,000을 곱한다.
 * 브라우저에서는 window.RodengCalc, Node 테스트에서는 require('../calc.js')
 */
(function (root) {
  'use strict';

  var MAN = 10000;          // 만 원 → 원
  var MAX_MONTHS = 1200;    // 100년
  var AGE_MIN = 15;
  var AGE_MAX = 80;
  var RATE_MAX = 15;        // 직접 입력 상한 (%)
  var MONEY_MAX = 1000000;  // 100억 원 (만 원 단위) — 입력 상한
  var EOK_MIN = 0.5;        // 목표 직접 입력 (억 원)
  var EOK_MAX = 100;

  // 월 등가 수익률: r = (1+R)^(1/12) - 1
  function monthlyRate(annualPercent) {
    return Math.pow(1 + annualPercent / 100, 1 / 12) - 1;
  }

  /*
   * 목표까지 걸리는 개월 수 (매월 말 저축)
   * P, M, T: 원 / annualPercent: 연 수익률 % (예: 4)
   * 결과 status:
   *   'already' — 지금 모은 돈 ≥ 목표 (months 0)
   *   'never'   — 늘어날 방법이 없음 (매달 0 + 수익률 0, 또는 모은 돈·매달 둘 다 0)
   *   'over100' — 1,200개월을 넘음
   *   'ok'      — months, finalAmount, principal, interest
   */
  function monthsToTarget(P, M, T, annualPercent) {
    if (P >= T) {
      return { status: 'already', months: 0, finalAmount: P, principal: P, interest: 0 };
    }
    if (M <= 0 && (annualPercent <= 0 || P <= 0)) {
      return { status: 'never' };
    }

    var n, a;
    if (annualPercent <= 0) {
      // 수익률 0%: 정수 계산 (실수 오차 없음)
      n = Math.ceil((T - P) / M);
      if (n > MAX_MONTHS) return { status: 'over100' };
      a = P + M * n;
    } else {
      // 공식 대신 한 달씩 더해 가며 센다
      var r = monthlyRate(annualPercent);
      a = P;
      n = 0;
      while (a < T) {
        if (n >= MAX_MONTHS) return { status: 'over100' };
        a = a * (1 + r) + M;
        n += 1;
      }
    }
    var principal = P + M * n;
    return {
      status: 'ok',
      months: n,
      finalAmount: a,
      principal: principal,
      interest: a - principal
    };
  }

  // 화면에 필요한 결과 전체 (만 원 단위 입력)
  function calculate(input) {
    var P = input.savedMan * MAN;
    var M = input.monthlyMan * MAN;
    var T = input.targetMan * MAN;
    var main = monthsToTarget(P, M, T, input.ratePercent);
    var result = { main: main, noInterest: null, fasterMonths: null, ageText: null };

    if (input.ratePercent > 0 && main.status === 'ok') {
      var plain = monthsToTarget(P, M, T, 0);
      result.noInterest = plain;
      if (plain.status === 'ok') result.fasterMonths = plain.months - main.months;
    }
    if (main.status === 'ok' || main.status === 'already') {
      result.ageText = ageText(input.age, main.months);
    }
    // 달성 나이 100세 이상: 나이 대신 안내 문장, 한마디는 '도착 안 함'과 같게
    result.ageOver100 = main.status === 'ok' && input.age * 12 + main.months >= 100 * 12;
    result.line = result.ageOver100 ? rodengLine({ status: 'never' }) : rodengLine(main);
    return result;
  }

  // ── 표시용 글 ──────────────────────────────

  // 87 → "7년 3개월", 12 → "1년", 5 → "5개월", 0 → "0개월"
  function durationText(months) {
    var y = Math.floor(months / 12);
    var m = months % 12;
    if (y === 0) return m + '개월';
    if (m === 0) return y + '년';
    return y + '년 ' + m + '개월';
  }

  // 27세 + 87개월 → "약 34세 3개월"
  function ageText(age, months) {
    var total = age * 12 + months;
    var y = Math.floor(total / 12);
    var m = total % 12;
    return '약 ' + y + '세' + (m ? ' ' + m + '개월' : '');
  }

  function comma(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  // 원 → "1억 31만 원", "8,460만 원", "3,000원" (만 원 아래는 반올림)
  function wonText(won) {
    var w = Math.round(won);
    if (w < MAN) return comma(w) + '원';
    var man = Math.round(w / MAN);
    var eok = Math.floor(man / 10000);
    var rest = man % 10000;
    if (eok === 0) return comma(rest) + '만 원';
    if (rest === 0) return comma(eok) + '억 원';
    return comma(eok) + '억 ' + comma(rest) + '만 원';
  }

  // ── 로뎅형 한마디 ──────────────────────────

  function rodengLine(main) {
    if (main.status === 'already') return { face: 'proud', text: '…흠. 나보다 먼저 왔네.' };
    if (main.status !== 'ok') return { face: 'surprise', text: '일단 시작한 나를 칭찬한다.' };
    if (main.months <= 60) return { face: 'proud', text: '생각보다 미래가 가깝네.' };
    if (main.months <= 180) return { face: 'resolve', text: '계산은 끝났다. 이제 실행만 남았다.' };
    return { face: 'surprise', text: '돈도 출근을 시켜야겠군.' };
  }

  // ── 입력 검사 (글자 → 숫자). 틀리면 errors[칸 이름] = 안내 문장 ──

  function cleanText(s) {
    return String(s == null ? '' : s).replace(/[,\s]/g, '');
  }

  function parseWhole(s) {
    var t = cleanText(s);
    if (!/^\d+$/.test(t)) return null;
    return parseInt(t, 10);
  }

  function parseRate(s) {
    var t = cleanText(s).replace(/%$/, '');
    if (!/^\d+(\.\d)?$/.test(t)) return null;
    return parseFloat(t);
  }

  // 억 단위 글자 → 0.1억 개수 (정수). "1.5" → 15, "2" → 20. 틀리면 null
  function parseEok(s) {
    var t = cleanText(s).replace(/억(원)?$/, '');
    var m = /^(\d+)(?:\.(\d))?$/.exec(t);
    if (!m) return null;
    return parseInt(m[1], 10) * 10 + (m[2] ? parseInt(m[2], 10) : 0);
  }

  // 입력칸 아래 읽기 쉬운 금액: "1500" → "1,500만 원", "12000" → "1억 2,000만 원". 틀린 글자면 ''
  function amountHint(s) {
    var n = parseWhole(s);
    if (n === null || n > MONEY_MAX) return '';
    return wonText(n * MAN);
  }

  // 목표 이름: 10000 → "1억", 15000 → "1.5억", 5000 → "5,000만 원"
  function targetText(targetMan) {
    if (targetMan >= 10000 && targetMan % 1000 === 0) {
      var tenths = targetMan / 1000;
      return Math.floor(tenths / 10) + (tenths % 10 ? '.' + (tenths % 10) : '') + '억';
    }
    return wonText(targetMan * MAN);
  }

  // "1억까지 앞으로 7년 3개월"
  function afterText(targetMan, months) {
    return targetText(targetMan) + '까지 앞으로 ' + durationText(months);
  }

  function parseInputs(raw) {
    var errors = {};
    var v = {};
    var t;

    t = parseWhole(raw.age);
    if (cleanText(raw.age) === '') errors.age = '나이를 적어 주세요.';
    else if (t === null) errors.age = '숫자만 적어 주세요. (예: 27)';
    else if (t < AGE_MIN || t > AGE_MAX) errors.age = AGE_MIN + '~' + AGE_MAX + '세 사이로 적어 주세요.';
    else v.age = t;

    t = parseWhole(raw.saved);
    if (cleanText(raw.saved) === '') errors.saved = '없으면 0을 적어 주세요.';
    else if (t === null) errors.saved = '0 이상의 숫자만 적어 주세요. (만 원 단위)';
    else if (t > MONEY_MAX) errors.saved = '100억 원(1000000만 원) 이하로 적어 주세요.';
    else v.savedMan = t;

    t = parseWhole(raw.monthly);
    if (cleanText(raw.monthly) === '') errors.monthly = '없으면 0을 적어 주세요.';
    else if (t === null) errors.monthly = '0 이상의 숫자만 적어 주세요. (만 원 단위)';
    else if (t > MONEY_MAX) errors.monthly = '100억 원(1000000만 원) 이하로 적어 주세요.';
    else v.monthlyMan = t;

    if (raw.targetEok !== undefined) {
      // 화면: 목표 금액은 억 단위 (버튼 1·2·3·5 또는 직접 입력 0.5~100, 소수 한 자리)
      t = parseEok(raw.targetEok);
      if (cleanText(raw.targetEok) === '') errors.target = '목표 금액을 적어 주세요. (억 원 단위, 예: 1.5)';
      else if (t === null) errors.target = '숫자만, 소수는 한 자리까지 적어 주세요. (예: 1.5)';
      else if (t < EOK_MIN * 10 || t > EOK_MAX * 10) errors.target = EOK_MIN + '~' + EOK_MAX + '억 원 사이로 적어 주세요.';
      else v.targetMan = t * 1000;
    } else {
      t = parseWhole(raw.target);
      if (cleanText(raw.target) === '') errors.target = '목표 금액을 적어 주세요. (1억 = 10000)';
      else if (t === null || t < 1) errors.target = '1 이상의 숫자만 적어 주세요. (만 원 단위)';
      else if (t > MONEY_MAX) errors.target = '100억 원(1000000만 원) 이하로 적어 주세요.';
      else v.targetMan = t;
    }

    t = parseRate(raw.rate);
    if (cleanText(raw.rate) === '') errors.rate = '수익률을 적어 주세요.';
    else if (t === null) errors.rate = '숫자만, 소수는 한 자리까지 적어 주세요. (예: 4.5)';
    else if (t > RATE_MAX) errors.rate = '0~' + RATE_MAX + '% 사이로 적어 주세요.';
    else v.ratePercent = t;

    var ok = Object.keys(errors).length === 0;
    return { ok: ok, values: ok ? v : null, errors: errors };
  }

  var api = {
    MAN: MAN,
    MAX_MONTHS: MAX_MONTHS,
    monthlyRate: monthlyRate,
    monthsToTarget: monthsToTarget,
    calculate: calculate,
    durationText: durationText,
    ageText: ageText,
    wonText: wonText,
    rodengLine: rodengLine,
    amountHint: amountHint,
    targetText: targetText,
    afterText: afterText,
    parseInputs: parseInputs
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RodengCalc = api;
})(this);
