(function () {
  'use strict';
  var http = require('http');
  var id = 'io.gh.reisxd.HyperTizen';
  var origin = 'http://127.0.0.1:8081';

  function describe(error) {
    return [error && error.name, error && error.message].filter(Boolean).join(' — ') || String(error);
  }

  function check(reply) {
    var lines = [];
    var manager;
    try {
      manager = tizen.application;
      var info = manager.getAppInfo(id);
      lines.push('Пакет найден: ' + info.id + ' (' + info.name + ')');
    } catch (error) {
      lines.push('Поиск пакета: ' + describe(error));
    }
    if (!manager) return reply(lines);
    var done = false;
    function finish(text) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      lines.push(text);
      reply(lines);
    }
    var timer = setTimeout(function () { finish('Tizen не ответил на запрос запуска за 5 с'); }, 5000);
    try {
      manager.launch(id, function () {
        finish('Tizen принял запуск службы');
      }, function (error) {
        finish('Ошибка запуска: ' + describe(error));
      });
    } catch (error) {
      finish('Ошибка запуска: ' + describe(error));
    }
  }

  http.createServer(function (req, res) {
    if (req.method !== 'POST' || req.url !== '/check' || req.headers.origin !== origin) {
      res.writeHead(403);
      return res.end();
    }
    res.writeHead(200, {'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': origin});
    check(function (lines) { res.end(JSON.stringify(lines)); });
  }).on('error', function (e) {
    console.log('HyperTizen Check: ' + describe(e));
  }).listen(18386, '127.0.0.1');
}());
