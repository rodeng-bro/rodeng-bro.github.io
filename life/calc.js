/*
 * 60세까지 소득 계산기 — 계산만 담당 (화면 코드 없음)
 * 금액은 모두 만 원 단위.
 * 브라우저에서는 window.LifeCalc, Node 테스트에서는 require('../calc.js')
 */
(function (root) {
  'use strict';

  var EOK = 10000;               // 1억 = 10,000만 원
  var INPUT_MAX = 20;            // 입력 글자 수 상한
  var SAVE_RATES = [10, 20, 30]; // 저축률 %

  var AGE = { min: 15, max: 79 };
  var SALARY_MAX = 100000;       // 10억 원
  var RETIRE_MAX = 80;
  var RATE = { min: -5, max: 15 };

  // 로뎅형 한마디: 총소득이 min(만 원) 이상이면 그 줄. 문구가 비어 있으면 화면에 안 나온다.
  // 구간 경계는 참고 박스의 중소기업 11억·대기업 24억에 맞췄다
  var LINES = [
    { min: 0, face: 'profile', text: '아직 벌지도 않았는데 뭐 살지 고민 중ㅋ' },
    { min: 11 * EOK, face: 'proud', text: '잠깐… 이거 한 번에 받으면 안 됨?' },
    { min: 24 * EOK, face: 'surprise', text: '이 정도면 선입금 좀 부탁드려도 될까요?_?' }
  ];

  function comma(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  // 분수 num/den 을 만 원 단위로 한 번만 반올림 (BigInt 라 소수 오차가 없다)
  function roundMan(num, den) {
    if (den < 0) { num = -num; den = -den; }
    var two = BigInt(2);
    return Number((num * two + den) / (den * two));
  }

  // 35000 → "3억 5,000만 원", 0 → "0원"
  function manText(man) {
    if (man === 0) return '0원';
    var eok = Math.floor(man / EOK);
    var rest = man % EOK;
    if (eok === 0) return comma(rest) + '만 원';
    if (rest === 0) return comma(eok) + '억 원';
    return comma(eok) + '억 ' + comma(rest) + '만 원';
  }

  // 너무 긴 입력은 쉼표 처리 같은 다른 작업 전에 걸러낸다 (자르지 않음: 다른 숫자가 된다). 괜찮으면 ''
  function lengthError(s) {
    return String(s).length > INPUT_MAX ? INPUT_MAX + '자를 넘었어요. 숫자 하나만 다시 넣어 주세요.' : '';
  }

  var INNER_SPACE = /\S\s+\S/; // 가운데 공백·탭·줄바꿈: 숫자 두 개를 붙여 넣은 것일 수 있다
  var ONE_ONLY = '한 칸에 숫자 하나만 넣어 주세요.';

  // 쉼표가 있으면 천 단위 자리여야 한다 ("30,40"은 숫자 두 개일 수 있어 3,040으로 합치지 않는다)
  function badCommas(s) {
    return /,/.test(s) && /^[\d,]+$/.test(s) && !/^\d{1,3}(,\d{3})+$/.test(s);
  }

  // 붙여넣은 글자에 숫자가 두 개면 안내. 칸에 들어가면 줄바꿈이 사라지고 쉼표가 정리되므로 그 전에 본다
  function pasteError(s) {
    return INNER_SPACE.test(s) || badCommas(String(s).trim()) ? ONE_ONLY : '';
  }

  // 공통 검사: 길이 → 숫자 두 개 붙여넣기 → 빈칸. 앞뒤 공백만 봐준다
  function check(s, emptyText) {
    var long = lengthError(s);
    if (long) return { error: long };
    if (INNER_SPACE.test(s)) return { error: ONE_ONLY };
    var t = String(s).trim();
    return t === '' ? { error: emptyText } : { text: t };
  }

  function parseAge(s) {
    var c = check(s, '현재 나이를 적어 주세요.');
    if (c.error) return c;
    var n = /^\d+$/.test(c.text) ? parseInt(c.text, 10) : NaN;
    if (!(n >= AGE.min && n <= AGE.max)) {
      return { error: '현재 나이는 ' + AGE.min + '~' + AGE.max + ' 사이 숫자로 적어 주세요.' };
    }
    return { value: n };
  }

  function parseSalary(s) {
    var c = check(s, '세전 연봉을 적어 주세요.');
    if (c.error) return c;
    if (badCommas(c.text)) return { error: ONE_ONLY };
    var t = c.text.replace(/,/g, '');
    if (!/^\d+$/.test(t)) return { error: '숫자만 적어 주세요. (만 원 단위)' };
    var n = parseInt(t, 10);
    if (n === 0) return { error: '연봉은 0보다 커야 해요.' };
    if (n > SALARY_MAX) return { error: '10억 원(100,000만 원) 이하로 적어 주세요.' };
    return { value: n };
  }

  // age: 올바른 현재 나이. 현재 나이가 틀렸으면 null (범위만 본다)
  function parseRetire(s, age) {
    var c = check(s, '은퇴 나이를 적어 주세요.');
    if (c.error) return c;
    var n = /^\d+$/.test(c.text) ? parseInt(c.text, 10) : NaN;
    if (!(n > AGE.min && n <= RETIRE_MAX)) {
      return { error: '은퇴 나이는 ' + (AGE.min + 1) + '~' + RETIRE_MAX + ' 사이 숫자로 적어 주세요.' };
    }
    if (age !== null && n <= age) return { error: '은퇴 나이는 현재 나이(' + age + '세)보다 커야 해요.' };
    return { value: n };
  }

  // 소수 둘째 자리까지 (calculate 가 0.01% 단위 정수로 계산한다)
  function parseRate(s) {
    var c = check(s, '연봉 상승률을 적어 주세요. 안 오르면 0');
    if (c.error) return c;
    var t = c.text.replace(/^[−–]/, '-'); // 휴대폰 자판의 다른 빼기 기호
    if (!/^-?(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(t)) {
      return { error: '숫자로 적어 주세요. 소수는 둘째 자리까지 (예: 2.5)' };
    }
    var n = parseFloat(t);
    if (n < RATE.min || n > RATE.max) return { error: '연봉 상승률은 ' + RATE.min + '~' + RATE.max + '% 사이로 적어 주세요.' };
    return { value: n };
  }

  function parseInputs(raw) {
    var age = parseAge(raw.age);
    var parsed = {
      age: age,
      salary: parseSalary(raw.salary),
      retire: parseRetire(raw.retire, age.error ? null : age.value),
      rate: parseRate(raw.rate)
    };
    var values = {};
    var errors = {};
    Object.keys(parsed).forEach(function (name) {
      if (parsed[name].error) errors[name] = parsed[name].error;
      else values[name] = parsed[name].value;
    });
    var ok = Object.keys(errors).length === 0;
    return { ok: ok, values: ok ? values : null, errors: errors };
  }

  // 입력 중 천 단위 쉼표. 숫자·쉼표가 아닌 글자가 있으면 손대지 않는다
  // (지워 버리면 "-500"이 500, "1.5"가 15로 바뀐다)
  function withCommas(s) {
    var text = String(s);
    if (lengthError(text) || !/^[\d,]*$/.test(text)) return text;
    return comma(text.replace(/,/g, '').replace(/^0+(?=\d)/, ''));
  }

  // 연봉 칸 아래 읽기 쉬운 금액. 틀린 입력이면 ''
  function amountHint(s) {
    var p = parseSalary(s);
    return p.error ? '' : manText(p.value);
  }

  // 버튼 글자. 은퇴 나이가 입력 중이라 아직 틀린 값이면 null
  function buttonText(s) {
    var p = parseRetire(s, null);
    return p.error ? null : p.value + '세까지 벌 돈 보기';
  }

  function rodengLine(total) {
    return LINES.filter(function (l) { return total >= l.min; }).pop();
  }

  // 총소득 = 연봉 × ((1 + r)^n − 1) / r  (r = 0 이면 연봉 × n)
  // 은퇴 직전 연봉 = 연봉 × (1 + r)^(n − 1)
  // r = p / 10000 (p 는 정수)로 놓고 분자·분모를 따로 정수로 계산한다
  function calculate(v) {
    var n = v.retire - v.age;    // 올해부터 은퇴 직전 해까지
    var salary = BigInt(v.salary);
    var one = BigInt(10000);
    var p = BigInt(Math.round(v.rate * 100));
    var up = (one + p) ** BigInt(n);
    var base = one ** BigInt(n);
    var flat = v.rate === 0;
    var num = flat ? salary * BigInt(n) : salary * (up - base) * one;
    var den = flat ? BigInt(1) : base * p;
    var total = roundMan(num, den);
    var last = roundMan(salary * (one + p) ** BigInt(n - 1), one ** BigInt(n - 1));
    return {
      years: n,
      total: total,
      totalText: manText(total),
      lastText: manText(last),
      saves: SAVE_RATES.map(function (s) {
        return { label: s + '%씩 모으면', text: manText(roundMan(num * BigInt(s), den * BigInt(100))) };
      }),
      line: rodengLine(total)
    };
  }

  var api = {
    LINES: LINES,
    manText: manText,
    lengthError: lengthError,
    pasteError: pasteError,
    withCommas: withCommas,
    amountHint: amountHint,
    buttonText: buttonText,
    rodengLine: rodengLine,
    parseInputs: parseInputs,
    calculate: calculate
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LifeCalc = api;
})(this);
