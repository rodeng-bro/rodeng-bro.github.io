/*
 * 화면 담당. 계산은 calc.js (RankCalc) 가 한다.
 * 입력값은 이 페이지 안에서만 쓰고 어디에도 보내거나 저장하지 않는다.
 */
(function () {
  'use strict';
  var C = window.RankCalc;

  function $(id) { return document.getElementById(id); }

  var FIELDS = ['assets', 'debts'];

  function showError(name, text) {
    var p = $('err-' + name);
    p.textContent = text || '';
    p.hidden = !text;
    $(name).parentNode.classList.toggle('bad', !!text);
  }

  function hideResult() { $('result').hidden = true; }

  // 쉼표를 넣어도 커서는 같은 숫자 뒤에 둔다
  function formatInput(input) {
    var before = input.value;
    var after = C.withCommas(before);
    if (after !== before) {
      var digits = before.slice(0, input.selectionStart).replace(/,/g, '').length;
      digits -= before.replace(/,/g, '').length - after.replace(/,/g, '').length;
      var pos = 0;
      while (pos < after.length && digits > 0) {
        if (after.charAt(pos) !== ',') digits -= 1;
        pos += 1;
      }
      input.value = after;
      input.setSelectionRange(pos, pos);
    }
    $('amount-' + input.id).textContent = C.amountHint(input.value);
  }

  // 근거 표: calc.js 의 구간표를 그대로 그린다 (낮은 구간부터)
  function fillTable() {
    var rows = $('bins');
    C.BINS.slice().reverse().forEach(function (bin) {
      addRow(rows, [bin[0], (bin[2] / 10).toFixed(1) + '%']);
    });
    C.AGES.forEach(function (age) {
      addRow($('ages'), [age[1], C.manText(age[2])]);
    });
    addRow($('ages'), ['전체', C.manText(C.MEDIAN)]);
  }

  function addRow(rows, cells) {
    var tr = document.createElement('tr');
    cells.forEach(function (text) {
      var td = document.createElement('td');
      td.textContent = text;
      tr.appendChild(td);
    });
    rows.appendChild(tr);
  }

  function go() {
    var parsed = C.parseInputs({ assets: $('assets').value, debts: $('debts').value });
    FIELDS.forEach(function (name) { showError(name, parsed.errors[name]); });
    if (!parsed.ok) {
      hideResult();
      $(parsed.errors.assets ? 'assets' : 'debts').focus();
      return;
    }
    parsed.values.age = $('age').value;
    var r = C.calculate(parsed.values);
    $('r-age').textContent = r.ageText;
    $('r-age').hidden = !r.ageText;
    $('r-net').textContent = r.netText;
    $('r-rank').textContent = r.rankText;
    // 긴 안내 문장은 작은 글씨로
    $('r-rank').classList.toggle('msg', r.net < 0 || r.net >= 100000);
    $('r-median').textContent = r.medianText;
    ['profile', 'proud', 'surprise'].forEach(function (face) {
      $('face-' + face).hidden = face !== r.line.face;
    });
    $('r-line').textContent = '“' + r.line.text + '”';
    $('result').hidden = false;
    $('result').scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  $('go').addEventListener('click', go);

  FIELDS.forEach(function (name) {
    var input = $(name);
    input.addEventListener('input', function () {
      hideResult();
      showError(name, C.lengthError(input.value)); // 너무 길면 바로 안내, 고치면 지움
      formatInput(input);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); go(); }
    });
    formatInput(input);
  });

  $('age').addEventListener('change', hideResult);

  $('again').addEventListener('click', function () {
    hideResult();
    window.scrollTo(0, 0);
    $('assets').focus();
  });

  fillTable();
})();
