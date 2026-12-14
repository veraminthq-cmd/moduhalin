(function () {
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var DAY = 86400000;
  function parse(s) { var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function left(s) { return Math.round((parse(s) - today) / DAY); }

  // 일력: 오늘 날짜
  var W = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  var ym = document.getElementById('il-ym');
  if (ym) {
    var y = today.getFullYear(), m = today.getMonth() + 1, d = today.getDate(), wd = W[today.getDay()];
    ym.textContent = y + '년 ' + m + '월';
    document.getElementById('il-d').textContent = d;
    document.getElementById('il-w').textContent = wd;
    var sr = document.getElementById('il-sr');
    if (sr) sr.textContent = '오늘은 ' + y + '년 ' + m + '월 ' + d + '일 ' + wd + '입니다.';
    var il = document.getElementById('ilryeok');
    il.classList.toggle('sun', today.getDay() === 0);
    il.classList.toggle('sat', today.getDay() === 6);
  }

  // 마감 목록: 남은 날 표시, 지난 것은 숨김
  function dtag(dueS, fromS) {
    var n = left(dueS), f = fromS ? left(fromS) : null;
    if (n < 0) return null;
    if (f !== null && f > 0) return { t: f + '일 뒤 시작', c: 'later' };
    if (n === 0) return { t: '오늘 마감', c: 'soon' };
    return { t: 'D-' + n, c: n <= 7 ? 'soon' : '' };
  }
  var firstDue = null;
  [].forEach.call(document.querySelectorAll('.dlist'), function (list) {
    var shown = 0;
    [].forEach.call(list.querySelectorAll('.dl'), function (li) {
      var r = dtag(li.dataset.due, li.dataset.from);
      if (!r) { li.hidden = true; return; }
      shown++;
      li.querySelector('.dl-d').textContent = r.t;
      if (r.c) li.classList.add(r.c);
      if (!firstDue) firstDue = { li: li, r: r };
    });
    if (!shown) {
      var p = document.createElement('p');
      p.className = 'dl-none';
      p.textContent = '지금 다가오는 마감이 없습니다. 위 게시판에서 필요한 글을 골라 보세요.';
      list.replaceWith(p);
    }
  });

  // 일력 아래 표: 가장 가까운 마감(이 기기 날짜 기준으로 다시 고름)
  var lead = document.getElementById('lead');
  if (lead) {
    var lw = lead.querySelector('.lt-when');
    if (firstDue) {
      var a = firstDue.li.querySelector('a');
      lead.href = a.getAttribute('href');
      lead.querySelector('.lt-what').textContent = a.querySelector('.dl-what').textContent;
      lead.querySelector('.lt-day').textContent = a.querySelector('.dl-day').textContent + '까지';
      lead.querySelector('.lt-d').textContent = firstDue.r.t;
      lw.hidden = false;
    } else {
      lead.href = '#deadlines';
      lead.querySelector('.lt-what').textContent = '지금 다가오는 마감이 없습니다';
      lw.hidden = true;
    }
  }

  // '지금 챙겨 볼 정보'(조회수 자료가 없을 때): 마감 지난 글은 빼고 5개만
  var pick = document.getElementById('pick');
  if (pick && pick.dataset.mode === 'edit') {
    var k = 0;
    [].forEach.call(pick.querySelectorAll('.pick-list > li'), function (li) {
      var past = li.dataset.due && left(li.dataset.due) < 0;
      li.hidden = past || k >= 5;
      if (!li.hidden) k++;
    });
  }

  // 글 목록·글 정보의 마감 배지
  [].forEach.call(document.querySelectorAll('.due'), function (b) {
    var n = left(b.dataset.due);
    if (n < 0) { b.textContent = '마감 지남'; b.classList.add('past'); }
    else if (b.dataset.from && left(b.dataset.from) > 0) { /* 아직 시작 전: 날짜만 */ }
    else if (n <= 7) { b.textContent += n === 0 ? ' (오늘까지)' : ' (D-' + n + ')'; b.classList.add('soon'); }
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
  // 방문일은 기기 시간 기준 (toISOString은 UTC라 한국 오전 9시 전에는 어제가 됨)
  var ymd = today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);
  try { last = localStorage.getItem('mh.last') || ''; localStorage.setItem('mh.last', ymd); } catch (e) {}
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
      keep('mh.kw', kws); paintKw(); apply();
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
    // 아무것도 거르지 않았을 때는 첫 화면이 너무 길지 않게 앞 12편만 보여 주고 '모두 보기'를 둔다
    var folded = !open && f === 'all' && !words.length && n > FOLD;
    if (folded) [].slice.call(rows.children).forEach(function (li, i) { if (i >= FOLD) li.hidden = true; });
    if (more) { more.hidden = !folded; more.textContent = '전체 글 ' + n + '편 모두 보기'; }
  }
  var FOLD = 12, open = false, more = document.getElementById('more');
  if (more) more.addEventListener('click', function () { open = true; apply(); });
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
  apply();
  if (q.value) { document.getElementById('board-h').scrollIntoView({ block: 'start' }); }
})();
