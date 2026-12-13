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

  // 글 본문: 마감이 지난 글에는 안내를 붙임 (위 배지 처리에서 past가 붙은 것만)
  [].forEach.call(document.querySelectorAll('.post-meta .due.past'), function (b) {
    var d = parse(b.dataset.due), meta = b.parentNode;
    var p = document.createElement('p');
    p.setAttribute('role', 'note');
    p.style.cssText = 'border:2px solid currentColor;border-radius:6px;padding:10px 14px;font-weight:700';
    p.textContent = '이 글에 적힌 마감일(' + d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일)이 지났습니다. 지금은 조건이 달라졌을 수 있으니 공식 안내를 확인하세요.';
    meta.parentNode.insertBefore(p, meta.nextSibling);
  });

  // 보관함·관심 키워드 (이 기기의 localStorage에만 저장)
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } }
  function keep(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var saved = load('mh.saved'), kws = load('mh.kw');
  function paintSave() {
    [].forEach.call(document.querySelectorAll('.save'), function (b) {
      var on = saved.indexOf(b.dataset.slug) >= 0;
      b.setAttribute('aria-pressed', String(on));
      if (b.classList.contains('save-post')) b.textContent = on ? '★ 보관함에 저장됨' : '☆ 보관함에 저장';
      else b.textContent = on ? '★' : '☆';
    });
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.save');
    if (!b) return;
    var s = b.dataset.slug, i = saved.indexOf(s);
    if (i >= 0) saved.splice(i, 1); else saved.unshift(s);
    keep('mh.saved', saved); paintSave(); paintBox();
  });
  var box = document.getElementById('saved');
  function paintBox() {
    if (!box) return;
    box.innerHTML = '';
    saved.forEach(function (s) {
      var src = document.querySelector('#rows .row[data-slug="' + s + '"]');
      if (src) { var c = src.cloneNode(true); c.hidden = false; box.appendChild(c); }
    });
    box.hidden = !box.children.length;
    document.getElementById('saved-empty').hidden = !!box.children.length;
    paintSave();
  }
  paintSave();

  // 글 공유: 기기의 공유창을 열고, 없거나 실패하면 주소 복사
  [].forEach.call(document.querySelectorAll('.post-meta .save-post'), function (save) {
    var link = document.querySelector('link[rel="canonical"]');
    var url = link ? link.href : location.href.split('#')[0];
    var label = '↗ 공유하기', timer;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'share-post'; b.textContent = label;
    b.setAttribute('aria-live', 'polite');
    function done() {
      b.textContent = '✓ 주소를 복사했습니다';
      clearTimeout(timer);
      timer = setTimeout(function () { b.textContent = label; }, 2500);
    }
    function copy() {
      function manual() { window.prompt('아래 주소를 복사해 보내 주세요.', url); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, manual);
      else manual();
    }
    b.addEventListener('click', function () {
      if (!navigator.share) { copy(); return; }
      var h = document.querySelector('h1');
      navigator.share({ title: h ? h.textContent : document.title, url: url })
        .catch(function (e) { if (!e || e.name !== 'AbortError') copy(); });
    });
    save.parentNode.insertBefore(b, save.nextSibling);
  });

  // 첫 화면 거르기·찾기
  var rows = document.getElementById('rows');
  if (!rows) return;
  var last = '';
  try { last = localStorage.getItem('mh.last') || ''; localStorage.setItem('mh.last', new Date().toISOString().slice(0, 10)); } catch (e) {}
  [].forEach.call(rows.children, function (li, i) { li.dataset.i = i; });
  function paintKw() {
    [].forEach.call(document.querySelectorAll('.kw'), function (b) {
      b.setAttribute('aria-pressed', String(kws.indexOf(b.dataset.kw) >= 0));
    });
    var list = [].slice.call(rows.children);
    list.forEach(function (li) {
      var hit = kws.length > 0 && li.dataset.kw.split(',').some(function (k) { return kws.indexOf(k) >= 0; });
      li.classList.toggle('pick', hit);
      var meta = li.querySelector('.row-meta'), nb = meta.querySelector('.new');
      var isNew = hit && last && li.dataset.date > last;
      if (isNew && !nb) { nb = document.createElement('span'); nb.className = 'new'; nb.textContent = '새 글'; meta.insertBefore(nb, meta.firstChild); }
      if (!isNew && nb) nb.parentNode.removeChild(nb);
    });
    list.sort(function (a, b) {
      return (b.classList.contains('pick') - a.classList.contains('pick')) || (a.dataset.i - b.dataset.i);
    }).forEach(function (li) { rows.appendChild(li); });
  }
  [].forEach.call(document.querySelectorAll('.kw'), function (b) {
    b.addEventListener('click', function () {
      var i = kws.indexOf(b.dataset.kw);
      if (i >= 0) kws.splice(i, 1); else kws.push(b.dataset.kw);
      keep('mh.kw', kws); paintKw();
    });
  });
  paintKw(); paintBox();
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
