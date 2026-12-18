/*
 * 화면 담당. 계산은 calc.js (RodengCalc) 가 한다.
 * 입력값은 이 페이지 안에서만 쓰고 어디에도 보내거나 저장하지 않는다.
 */
(function () {
  'use strict';
  var C = window.RodengCalc;

  function $(id) { return document.getElementById(id); }

  var FIELDS = ['age', 'saved', 'monthly'];

  // ── 버튼 묶음 (목표 금액·수익률): 고른 값, '직접 입력'이면 입력칸을 보임 ──
  function makePicker(attr, initial, boxId, inputId, errName) {
    var buttons = document.querySelectorAll('[' + attr + ']');
    var picker = { choice: initial };
    picker.select = function (choice) {
      picker.choice = choice;
      for (var i = 0; i < buttons.length; i++) {
        var b = buttons[i];
        b.setAttribute('aria-pressed', b.getAttribute(attr) === choice ? 'true' : 'false');
      }
      $(boxId).hidden = choice !== 'custom';
      if (choice !== 'custom') showError(errName, null);
      hideResult();
    };
    picker.value = function () {
      return picker.choice === 'custom' ? $(inputId).value : picker.choice;
    };
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function () {
        var choice = this.getAttribute(attr);
        picker.select(choice);
        if (choice === 'custom') $(inputId).focus();
      });
    }
    return picker;
  }

  // ── 오류 표시 ──
  var BOX_OF = { rate: 'custom-box', target: 'target-box' };
  var INPUT_OF = { rate: 'custom-rate', target: 'custom-target' };
  function showError(name, text) {
    var p = $('err-' + name);
    var box = BOX_OF[name] ? $(BOX_OF[name]) : $(name).parentNode;
    if (text) {
      p.textContent = text;
      p.hidden = false;
      box.classList.add('bad');
    } else {
      p.textContent = '';
      p.hidden = true;
      box.classList.remove('bad');
    }
  }

  function hideResult() { $('result').hidden = true; }

  var target = makePicker('data-target', '1', 'target-box', 'custom-target', 'target');
  var rate = makePicker('data-rate', '4', 'custom-box', 'custom-rate', 'rate');

  // ── 입력칸 아래 읽기 쉬운 금액 ──
  function showAmount(id) { $('amount-' + id).textContent = C.amountHint($(id).value); }

  // ── 계산 ──
  function readRaw() {
    return {
      age: $('age').value,
      saved: $('saved').value,
      monthly: $('monthly').value,
      targetEok: target.value(),
      rate: rate.value()
    };
  }

  function rateText(p) { return String(p) + '%'; }

  function setText(id, text) { $(id).textContent = text; }

  function render(v, r) {
    var main = r.main;
    var big = $('r-big');
    big.classList.remove('msg');
    $('r-after').hidden = false;

    if (main.status === 'ok' && r.ageOver100) {
      big.classList.add('msg');
      setText('r-big', '100세가 넘어요. 매달 조금만 늘려 볼까요?');
      setText('r-after', C.afterText(v.targetMan, main.months));
    } else if (main.status === 'ok') {
      setText('r-big', r.ageText);
      setText('r-after', C.afterText(v.targetMan, main.months));
    } else if (main.status === 'already') {
      big.classList.add('msg');
      setText('r-big', C.targetText(v.targetMan) + '에 이미 도착했어요.');
      $('r-after').hidden = true;
    } else if (main.status === 'never') {
      big.classList.add('msg');
      setText('r-big', '이대로는 도착하지 않아요.');
      setText('r-after', '매달 조금이라도 넣어 보세요.');
    } else {
      big.classList.add('msg');
      setText('r-big', '100년 넘게 걸려요.');
      setText('r-after', '매달 저축을 조금 늘려 보면 어때요?');
    }

    // 이자 없이 모으면 (수익률 0%면 숨김)
    var plain = r.noInterest;
    $('r-compare').hidden = !plain;
    $('r-faster').hidden = true;
    if (plain) {
      if (plain.status === 'ok') {
        setText('r-plain', C.durationText(plain.months));
        if (r.fasterMonths > 0) {
          setText('r-faster', C.durationText(r.fasterMonths) + ' 빨라져요');
          $('r-faster').hidden = false;
        }
      } else if (plain.status === 'never') {
        setText('r-plain', '도착하지 않아요');
      } else {
        setText('r-plain', '100년 넘게 걸려요');
      }
    }

    // 지금 모은 돈(0이면 숨김) / 앞으로 넣을 돈(매달 × 개월) / 불어난 돈 / 그때 예상 금액
    $('r-money').hidden = main.status !== 'ok';
    if (main.status === 'ok') {
      var savedWon = v.savedMan * C.MAN;
      var monthlyWon = v.monthlyMan * C.MAN;
      $('r-saved-row').hidden = savedWon === 0;
      setText('r-saved', C.wonText(savedWon));
      setText('r-future', C.wonText(monthlyWon * main.months));
      setText('r-future-calc', monthlyWon > 0 ? '매달 ' + C.wonText(monthlyWon) + ' × ' + main.months + '개월' : '');
      setText('r-interest', C.wonText(main.interest));
      setText('r-final', C.wonText(main.finalAmount));
    }

    // 로뎅형 한마디
    var faces = ['proud', 'resolve', 'surprise'];
    for (var i = 0; i < faces.length; i++) $('face-' + faces[i]).hidden = faces[i] !== r.line.face;
    setText('r-line', '“' + r.line.text + '”');

    setText('r-note',
      '연 ' + rateText(v.ratePercent) + ' 가정 · 세금 전 · 매월 말 저축 · 실제 금리·세금에 따라 달라져요 · ' +
      '투자 권유가 아닙니다 · 나이는 만 나이 기준 대략값');
  }

  function go() {
    var parsed = C.parseInputs(readRaw());
    var names = FIELDS.concat(['target', 'rate']);
    for (var i = 0; i < names.length; i++) showError(names[i], parsed.errors[names[i]] || null);
    if (!parsed.ok) {
      hideResult();
      var first = null;
      for (var j = 0; j < names.length; j++) if (parsed.errors[names[j]]) { first = names[j]; break; }
      $(INPUT_OF[first] || first).focus();
      return;
    }
    render(parsed.values, C.calculate(parsed.values));
    $('result').hidden = false;
    $('result').scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  $('go').addEventListener('click', go);

  // 입력을 바꾸면 옛 결과는 숨김, Enter 로도 계산
  var inputs = FIELDS.concat(['custom-target', 'custom-rate']);
  for (var k = 0; k < inputs.length; k++) {
    $(inputs[k]).addEventListener('input', hideResult);
    $(inputs[k]).addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); go(); }
    });
  }
  ['saved', 'monthly'].forEach(function (id) {
    $(id).addEventListener('input', function () { showAmount(id); });
    showAmount(id);
  });

  $('again').addEventListener('click', function () {
    hideResult();
    window.scrollTo(0, 0);
    $('age').focus();
  });
})();
