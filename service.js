(function () {
  'use strict';
  var http = require('http');
  var origin = 'http://127.0.0.1:8081';

  function describe(error) {
    return [error && error.name, error && error.message].filter(Boolean).join(' — ') || String(error);
  }

  function listEntries(api, method) {
    return new Promise(function (resolve) {
      var timer = setTimeout(function () {
        resolve({error: 'нет ответа за 3 с'});
      }, 3000);
      function done(result) {
        clearTimeout(timer);
        resolve(result);
      }
      try {
        var manager = tizen[api];
        if (!manager || typeof manager[method] !== 'function') {
          return done({error: 'API недоступен этому модулю'});
        }
        manager[method](function (entries) { done({entries: entries}); },
          function (error) { done({error: describe(error)}); });
      } catch (error) { done({error: describe(error)}); }
    });
  }

  function matchingEntry(entry) {
    return /hyper|ambilight/i.test([entry.name, entry.id, entry.packageId]
      .concat(entry.appIds || []).join(' '));
  }

  function describeList(label, result, lines) {
    if (result.error) {
      lines.push(label + ': ' + result.error);
      return;
    }
    var matches = result.entries.filter(matchingEntry);
    lines.push(label + ': доступно ' + result.entries.length + ', совпадений ' + matches.length);
    matches.forEach(function (entry) {
      lines.push((entry.name || 'Без названия') + ' | ' + entry.id);
      if (entry.appIds && entry.appIds.length) {
        lines.push('  app IDs: ' + entry.appIds.join(', '));
      }
    });
  }

  function check(reply) {
    Promise.all([listEntries('application', 'getAppsInfo'), listEntries('package', 'getPackagesInfo')])
      .then(function (results) {
        var lines = [];
        describeList('Приложения', results[0], lines);
        describeList('Пакеты', results[1], lines);
        reply(lines);
      }).catch(function (error) { reply(['Ошибка чтения реестра: ' + describe(error)]); });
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
  }).listen(18387, '127.0.0.1');
}());
