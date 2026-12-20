/*
 * 우리 집 순자산 순위 계산기 — 계산만 담당 (화면 코드 없음)
 * 금액은 모두 만 원 단위 정수.
 * 브라우저에서는 window.RankCalc, Node 테스트에서는 require('../calc.js')
 */
(function (root) {
  'use strict';

  var EOK = 10000;               // 1억 = 10,000만 원
  var MONEY_MAX = 100000000;     // 입력 상한 1조 원
  var MEDIAN = 24260;            // 중앙값 2억 4,260만 원
  var AVERAGE = 49799;           // 평균 4억 9,799만 원 (로뎅형 한마디에만 씀)
  var INPUT_MAX = 20;            // 입력 글자 수 상한

  // 국가데이터처·금융감독원·한국은행 「2026년 가계금융복지조사 결과」 <표 1-2>
  // [이름, 구간 아래 경계(만 원), 가구 비율(0.1% 단위 정수)] — 높은 구간부터
  var BINS = [
    ['10억 이상', 10 * EOK, 127],
    ['9~10억', 9 * EOK, 24],
    ['8~9억', 8 * EOK, 26],
    ['7~8억', 7 * EOK, 30],
    ['6~7억', 6 * EOK, 36],
    ['5~6억', 5 * EOK, 47],
    ['4~5억', 4 * EOK, 63],
    ['3~4억', 3 * EOK, 84],
    ['2~3억', 2 * EOK, 118],
    ['1~2억', 1 * EOK, 159],
    ['0~1억', 0, 259],
    ['-1억~0', -1 * EOK, 26],
    ['-1억 미만', -Infinity, 1]
  ];

  // 같은 조사 통계표 8: 가구주 연령대별 순자산 중앙값 [키, 이름, 만 원]
  var AGES = [
    ['20', '20대', 4600],
    ['30', '30대', 15460],
    ['40', '40대', 29686],
    ['50', '50대', 32320],
    ['60', '60세 이상', 25570]
  ];

  // 경계값 이상 가구 비율 (위에서부터 더한 값). 맨 아래 구간은 경계가 없어 뺀다.
  function atLeast() {
    var sum = 0;
    return BINS.slice(0, -1).map(function (b) {
      sum += b[2];
      return { floor: b[1], percent: sum / 10, tenths: sum };
    });
  }

  function comma(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  // 35000 → "3억 5,000만 원", -500 → "-500만 원", 0 → "0원"
  function manText(man) {
    if (man === 0) return '0원';
    var sign = man < 0 ? '-' : '';
    var a = Math.abs(man);
    var eok = Math.floor(a / EOK);
    var rest = a % EOK;
    if (eok === 0) return sign + comma(rest) + '만 원';
    if (rest === 0) return sign + comma(eok) + '억 원';
    return sign + comma(eok) + '억 ' + comma(rest) + '만 원';
  }

  // 상위 몇 %: 구간 [a, b) 안이면 "b 이상 비율 ~ a 이상 비율"
  function rankText(net) {
    if (net < 0) return '순자산이 마이너스인 가구는 약 3% (빚이 자산보다 많아요)';
    var list = atLeast();
    if (net >= list[0].floor) {
      return '상위 약 ' + Math.round(list[0].tenths / 10) + '% 안 (통계가 10억 이상은 더 나누지 않아요)';
    }
    for (var i = 1; i < list.length; i++) {
      if (net >= list[i].floor) {
        return '상위 약 ' + Math.round(list[i - 1].tenths / 10) + '~' + Math.round(list[i].tenths / 10) + '%';
      }
    }
  }

  function medianText(net) {
    var base = '한가운데 가구(중앙값) ' + manText(MEDIAN);
    var diff = net - MEDIAN;
    if (diff === 0) return base + '과 똑같아요';
    return base + '보다 ' + manText(Math.abs(diff)) + (diff > 0 ? ' 많아요' : ' 적어요');
  }

  // 또래(가구주 나이대) 중앙값 비교. 안 골랐으면 ''
  // 구간 분포가 없어 '상위 몇 %'는 말하지 않고, 중앙값 위·아래만 말한다
  function ageText(net, key) {
    var age = AGES.filter(function (a) { return a[0] === key; })[0];
    if (!age) return '';
    var base = '가구주 ' + age[1] + ' 딱 중간 가구(중앙값) ' + manText(age[2]);
    var diff = net - age[2];
    if (diff === 0) return base + '과 똑같아요 → 딱 중간!';
    return base + '보다 ' + manText(Math.abs(diff)) +
      (diff > 0 ? ' 많아요 → 또래 위쪽 절반' : ' 적어요 → 또래 아래쪽 절반');
  }

  function rodengLine(net) {
    if (net < 0) return { face: 'profile', text: '괜찮아요, 로뎅형도 카드값이랑 싸우는 중ㅋ' };
    if (net < 1 * EOK) return { face: 'profile', text: '출발선 동기 반가워요^^' };
    if (net < 2 * EOK) return { face: 'surprise', text: '중간까지 한 발 남았다' };
    if (net < 3 * EOK) return { face: 'surprise', text: '중간 가구 근처! 평범이 제일 어렵다는데ㅎㅎ' };
    if (net < AVERAGE) return { face: 'proud', text: '중간은 넘었다. 평균(4억 9,799만)이 다음 목표' };
    if (net < 5 * EOK) return { face: 'proud', text: '평균 돌파! 이제 5억이 코앞ㅎㅎ' };
    if (net < 10 * EOK) return { face: 'proud', text: '다섯 집 중 한 집 근처… 로뎅형이랑 밥 한번?ㅋ' };
    return { face: 'surprise', text: '…형님이라고 불러도 될까요' };
  }

  function cleanText(s) {
    return String(s == null ? '' : s).replace(/[,\s]/g, '');
  }

  // 너무 긴 입력은 쉼표 처리 같은 다른 작업 전에 걸러낸다 (자르지 않음: 다른 금액이 된다). 괜찮으면 ''
  function lengthError(s) {
    return String(s == null ? '' : s).length > INPUT_MAX
      ? INPUT_MAX + '자를 넘었어요. 금액 하나만 다시 넣어 주세요.' : '';
  }

  function parseMoney(s) {
    var long = lengthError(s);
    if (long) return { error: long };
    // 앞뒤 공백만 봐준다. 안쪽 공백·탭은 금액 두 개를 붙여 넣은 것일 수 있어 합치지 않는다
    if (/\d[,]*\s+[,]*\d/.test(String(s == null ? '' : s))) return { error: '한 칸에 금액 하나만 넣어 주세요' };
    var t = cleanText(s);
    if (t === '') return { error: '없으면 0을 적어 주세요.' };
    if (!/^\d+$/.test(t)) return { error: '0 이상의 숫자만 적어 주세요. (만 원 단위)' };
    var n = parseInt(t, 10);
    if (n > MONEY_MAX) return { error: '1조 원(100,000,000만 원) 이하로 적어 주세요.' };
    return { value: n };
  }

  // 입력 중 천 단위 쉼표. 숫자·쉼표가 아닌 글자가 있으면 손대지 않는다
  // (지워 버리면 "-500"이 500, "1.5"가 15로 바뀐다)
  function withCommas(s) {
    var text = String(s);
    if (lengthError(text) || !/^[\d,]*$/.test(text)) return text;
    return comma(text.replace(/,/g, '').replace(/^0+(?=\d)/, ''));
  }

  // 입력칸 아래 읽기 쉬운 금액. 틀린 글자면 ''
  function amountHint(s) {
    var p = parseMoney(s);
    return p.error ? '' : manText(p.value);
  }

  function parseInputs(raw) {
    var a = parseMoney(raw.assets);
    var d = parseMoney(raw.debts);
    var errors = {};
    if (a.error) errors.assets = a.error;
    if (d.error) errors.debts = d.error;
    var ok = !a.error && !d.error;
    return { ok: ok, values: ok ? { assets: a.value, debts: d.value } : null, errors: errors };
  }

  function calculate(v) {
    var net = v.assets - v.debts;
    return {
      net: net,
      netText: manText(net),
      rankText: rankText(net),
      medianText: medianText(net),
      ageText: ageText(net, v.age),
      line: rodengLine(net)
    };
  }

  var api = {
    MEDIAN: MEDIAN,
    MONEY_MAX: MONEY_MAX,
    BINS: BINS,
    AGES: AGES,
    ageText: ageText,
    atLeast: atLeast,
    manText: manText,
    rankText: rankText,
    medianText: medianText,
    rodengLine: rodengLine,
    lengthError: lengthError,
    withCommas: withCommas,
    amountHint: amountHint,
    parseInputs: parseInputs,
    calculate: calculate
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RankCalc = api;
})(this);
