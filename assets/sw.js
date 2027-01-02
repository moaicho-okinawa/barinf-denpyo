/* BAR INFINITY オーナー用・スタッフ専用・練習用レジ オフライン用（v159）
   assets/sw.js として置き、ホーム画面のアイコンからは
   assets/index.html（本体と同じ内容のコピー）を開く。
   一度開いて準備が終われば、電波が無くても開ける。
   保存する物は、このフォルダ（assets/）の中の物だけにそろえる。 */
var CACHE117 = 'barinf-denpyo-v159';
/* v122: レジ自身の保存はこの名前で始まる物だけ。同じドメインにある
   他のアプリ（模合帳など）の保存は、更新の掃除でも読み出しでも触らない。 */
var CACHE_PREFIX122 = 'barinf-denpyo-';
function ownMatch122(req, opts) {
  return caches.open(CACHE117).then(function (cache) {
    return cache.match(req, opts);
  });
}
function scopeUrl117(path) {
  return new URL(path, self.registration.scope).toString();
}
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE117).then(function (cache) {
      /* v117: 画面本体と manifest が保存できなければ準備完了にしない
         （「準備できています」と出たのにオフラインで開けないのを防ぐ）。
         アイコンだけは、無くても開けるので失敗を許す。 */
      /* v158: 配布用には owner.html が入っていない（スタッフに渡さないため）。
         owner.html を必須にすると配布先で準備が失敗するので、あれば保存する任意扱いにする。
         オーナー用入りで置いた場合は今までどおり保存される。 */
      var essential = ['./', 'index.html', 'manifest.json', 'staff.html', 'manifest-staff.json', 'practice.html', 'manifest-practice.json'].map(scopeUrl117); /* v152 スタッフ専用・練習用もオフラインで開けるように */
      var optional = ['owner.html', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon-staff-180.png', 'icon-staff-192.png', 'icon-staff-512.png', 'icon-staff-maskable-512.png', 'icon-practice-180.png', 'icon-practice-192.png', 'icon-practice-512.png', 'icon-practice-maskable-512.png']
        .map(scopeUrl117);
      return Promise.all(essential.map(function (u) { return cache.add(u); }))
        .then(function () {
          return Promise.all(optional.map(function (u) {
            return cache.add(u).catch(function () { /* owner.html・アイコンは無くても開ける */ });
          }));
        });
    }).then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      /* v122: 消すのはレジの古い版の保存だけ。他のアプリの保存は残す。 */
      return Promise.all(keys.map(function (k) {
        var mine122 = k.indexOf(CACHE_PREFIX122) === 0;
        return (mine122 && k !== CACHE117) ? caches.delete(k) : null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; /* LINEなど外部はそのまま */
  if (req.mode === 'navigate') {
    /* v152: オーナー用（owner.html）・スタッフ専用（staff.html）・練習用（practice.html）を混ぜない。
       保存もオフライン表示も、開いたページ自身の分だけを使う。 */
    var page124 = /\/practice\.html$/.test(url.pathname) ? 'practice.html'
      : /\/staff\.html$/.test(url.pathname) ? 'staff.html'
      : /\/owner\.html$/.test(url.pathname) ? 'owner.html' : 'index.html';
    /* 画面は新しい方を優先し、電波が無ければ保存済みを開く。
       v117: 電波が弱くて返事が遅いときは4秒で保存済みに切り替える
       （店の入口で真っ白のまま待たせない）。新しい画面の保存は
       waitUntil で、ページを閉じても最後まで書く。 */
    var net117 = fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        e.waitUntil(caches.open(CACHE117).then(function (cache) {
          return cache.put(scopeUrl117(page124), copy);
        }).catch(function () {}));
      }
      return res;
    }).catch(function () { return null; });
    var timeout117 = new Promise(function (resolve) {
      setTimeout(function () { resolve(null); }, 4000);
    });
    e.respondWith(
      Promise.race([net117, timeout117]).then(function (res) {
        if (res) return res;
        return ownMatch122(scopeUrl117(page124), { ignoreSearch: true })
          .then(function (hit) {
            return hit || (page124 === 'index.html' ? ownMatch122(scopeUrl117('./'), { ignoreSearch: true }) : null);
          })
          .then(function (hit) {
            return hit || ownMatch122(req, { ignoreSearch: true });
          })
          .then(function (hit) { return hit || net117; });
      })
    );
    return;
  }
  e.respondWith(
    ownMatch122(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          e.waitUntil(caches.open(CACHE117).then(function (cache) {
            return cache.put(req, copy);
          }).catch(function () {}));
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
