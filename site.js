(function () {
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var DAY = 86400000;
  function parse(s) { var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function left(s) { return Math.round((parse(s) - today) / DAY); }

  // 일력: 오늘 날짜
  var W = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  var ym = document.getElementById('il-ym');
  if (ym) {
    ym.textContent = today.getFullYear() + '년 ' + (today.getMonth() + 1) + '월';
    document.getElementById('il-d').textContent = today.getDate();
    var w = document.getElementById('il-w');
    w.textContent = W[today.getDay()];
    var il = ym.parentNode;
    il.classList.toggle('sun', today.getDay() === 0);
    il.classList.toggle('sat', today.getDay() === 6);
  }

  // 마감 목록: 남은 날 표시, 지난 것은 숨김
  var shown = 0;
  [].forEach.call(document.querySelectorAll('.dl'), function (li) {
    var n = left(li.dataset.due), f = li.dataset.from ? left(li.dataset.from) : null;
    var tag = li.querySelector('.dl-d');
    if (n < 0) { li.hidden = true; return; }
    shown++;
    if (f !== null && f > 0) { tag.textContent = f + '일 뒤 시작'; li.classList.add('later'); }
    else if (n === 0) { tag.textContent = '오늘 마감'; li.classList.add('soon'); }
    else { tag.textContent = 'D-' + n; if (n <= 7) li.classList.add('soon'); }
  });
  var dlist = document.querySelector('.dlist');
  if (dlist && !shown) {
    var p = document.createElement('p');
    p.className = 'dl-none';
    p.textContent = '지금 다가오는 마감이 없습니다. 아래 분류에서 필요한 글을 골라 보세요.';
    dlist.replaceWith(p);
  }

  // 글 목록·글 정보의 마감 배지
  [].forEach.call(document.querySelectorAll('.due'), function (b) {
    var n = left(b.dataset.due);
    if (n < 0) { b.textContent = '마감 지남'; b.classList.add('past'); }
    else if (b.dataset.from && left(b.dataset.from) > 0) { /* 아직 시작 전: 날짜만 */ }
    else if (n <= 7) { b.textContent += ' (D-' + n + ')'; b.classList.add('soon'); }
  });

  // 첫 화면 거르기·찾기
  var rows = document.getElementById('rows');
  if (!rows) return;
  var items = [].slice.call(rows.children);
  var chips = [].slice.call(document.querySelectorAll('.chip'));
  var q = document.getElementById('q');
  var count = document.getElementById('count'), empty = document.getElementById('empty');
  var f = 'all';
  var params = new URLSearchParams(location.search);
  if (params.get('q')) q.value = params.get('q');

  function apply() {
    var words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean), n = 0;
    items.forEach(function (li) {
      var ok = f === 'all' || li.dataset.cat === f ||
        (f === 'due' && li.dataset.due && left(li.dataset.due) >= 0) ||
        (f === 'tool' && li.dataset.kind === '계산기');
      var text = li.textContent.toLowerCase();
      ok = ok && words.every(function (w) { return text.indexOf(w) >= 0; });
      li.hidden = !ok; if (ok) n++;
    });
    count.textContent = n + '편';
    empty.hidden = n > 0;
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      f = c.dataset.f;
      chips.forEach(function (x) { x.setAttribute('aria-pressed', String(x === c)); });
      apply();
    });
  });
  q.form.addEventListener('submit', function (ev) {
    ev.preventDefault(); apply();
    document.getElementById('board-h').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  q.addEventListener('input', apply);
  if (q.value) { apply(); document.getElementById('board-h').scrollIntoView({ block: 'start' }); }
})();
