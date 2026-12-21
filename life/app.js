/*
 * 화면 담당. 계산은 calc.js (LifeCalc) 가 한다.
 * 입력값은 이 페이지 안에서만 쓰고 어디에도 보내거나 저장하지 않는다.
 */
(function () {
  'use strict';
  var C = window.LifeCalc;

  function $(id) { return document.getElementById(id); }

  var FIELDS = ['age', 'salary', 'retire', 'rate'];

  function showError(name, text) {
    var p = $('err-' + name);
    p.textContent = text || '';
    p.hidden = !text;
    $(name).setAttribute('aria-invalid', String(!!text));
    $(name).parentNode.classList.toggle('bad', !!text);
  }

  function hideResult() { $('result').hidden = true; }

  // 쉼표를 넣어도 커서는 같은 숫자 뒤에 둔다
  function formatSalary() {
    var input = $('salary');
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
  }

  function showAmount() { $('amount-salary').textContent = C.amountHint($('salary').value); }

  // 은퇴 나이를 바꾸면 버튼도 "○○세까지". 지우고 다시 쓰는 동안은 그대로 둔다
  function updateButton() {
    var text = C.buttonText($('retire').value);
    if (text) $('go').textContent = text;
  }

  function drawSaves(saves) {
    var box = $('r-saves');
    box.textContent = '';
    saves.forEach(function (s) {
      var row = document.createElement('div');
      var dt = document.createElement('dt');
      var dd = document.createElement('dd');
      dt.textContent = s.label;
      dd.textContent = s.text;
      row.appendChild(dt);
      row.appendChild(dd);
      box.appendChild(row);
    });
  }

  function parse() {
    var raw = {};
    FIELDS.forEach(function (name) { raw[name] = $(name).value; });
    return C.parseInputs(raw);
  }

  function go() {
    var parsed = parse();
    FIELDS.forEach(function (name) { showError(name, parsed.errors[name]); });
    if (!parsed.ok) {
      hideResult();
      $(FIELDS.filter(function (name) { return parsed.errors[name]; })[0]).focus();
      return;
    }
    var r = C.calculate(parsed.values);
    $('r-head').textContent = parsed.values.retire + '세까지 벌 돈';
    $('r-total').textContent = '약 ' + r.totalText;
    $('r-last').textContent = r.lastText;
    $('r-years').textContent = r.years + '년';
    drawSaves(r.saves);
    ['profile', 'proud', 'surprise'].forEach(function (face) {
      $('face-' + face).hidden = face !== r.line.face;
    });
    $('r-line').textContent = '“' + r.line.text + '”';
    $('r-talk').hidden = !r.line.text;
    $('result').hidden = false;
    $('result').focus({ preventScroll: true }); // 화면 낭독기가 결과를 읽게
    $('result').scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  $('go').addEventListener('click', go);

  FIELDS.forEach(function (name) {
    var input = $(name);
    input.addEventListener('paste', function (e) {
      var text = e.clipboardData.getData('text');
      var error = C.pasteError(text);
      if (!error) return;
      // 붙여넣은 글자를 그대로 보여 준다. 이전 값을 남겨 두면 그 값으로 계산돼 버린다
      e.preventDefault();
      hideResult();
      input.value = text.trim().replace(/\s+/g, ' ');
      showError(name, C.lengthError(input.value) || error);
      if (name === 'salary') showAmount();
    });
    input.addEventListener('input', function (e) {
      hideResult();
      // 휴대폰 자판의 붙여넣기는 paste 없이 한 번에 들어오기도 한다. 이때는 쉼표를 정리하지 않고 그대로 둔다
      var pasted = e.data && e.data.length > 1 ? C.pasteError(e.data) : '';
      showError(name, C.lengthError(input.value) || pasted); // 바로 안내, 고치면 지움
      // "은퇴 나이는 현재 나이보다" 안내가 떠 있으면 현재 나이를 고칠 때 다시 본다
      if (name === 'age' && !$('err-retire').hidden) showError('retire', parse().errors.retire);
      if (name === 'salary') {
        if (!pasted) formatSalary();
        showAmount();
      }
      if (name === 'retire') updateButton();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); go(); }
      // 연봉 쉼표 앞에서 Delete: 쉼표는 다시 생기므로 건너뛰고 다음 숫자를 지운다
      var pos = input.selectionStart;
      if (name === 'salary' && e.key === 'Delete' && pos === input.selectionEnd && input.value.charAt(pos) === ',') {
        input.setSelectionRange(pos + 1, pos + 1);
      }
    });
  });

  $('again').addEventListener('click', function () {
    hideResult();
    window.scrollTo(0, 0);
    $('age').focus();
  });

  formatSalary();
  showAmount();
  updateButton();
})();
