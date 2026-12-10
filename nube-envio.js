/* Envío automático a la nube (buzón de Supabase).
   Cuando el teléfono tiene señal, lo capturado se deposita solo en el buzón y el ERP del supervisor lo recibe y lo importa.
   Sin señal no pasa nada: queda pendiente en el teléfono y se manda después. Los botones de exportar siguen funcionando igual. */
(function () {
  var URL0 = 'https://wadxvywmuwmniuaqqdku.supabase.co', KEY0 = 'sb_publishable_giyrrq2BmwYuPg4GW4lhWg_wvGZSrJ6', MAX = 11e6;
  function estado(txt, mal) {
    var e = document.getElementById('nubeEnvioEst');
    if (!e) { e = document.createElement('div'); e.id = 'nubeEnvioEst'; e.style.cssText = 'position:fixed;bottom:6px;right:8px;font:12px sans-serif;color:#fff;padding:5px 11px;border-radius:12px;z-index:9999;cursor:pointer'; e.title = 'Toque para enviar ahora'; e.onclick = function () { if (window.NUBE_ENVIO && NUBE_ENVIO.ahora) { estado('Enviando…'); NUBE_ENVIO.ahora(); } }; (document.body || document.documentElement).appendChild(e); }
    e.textContent = '☁ ' + txt; e.style.background = mal ? 'rgba(160,50,40,.9)' : 'rgba(0,0,0,.55)';
  }
  function enviar(app, payload) {
    var cuerpo = JSON.stringify({ app: app, payload: payload });
    if (cuerpo.length > MAX + 200) return Promise.reject(new Error('demasiado grande'));
    var ac = new AbortController(), tm = setTimeout(function () { ac.abort(); }, 120000); // sin límite, una conexión colgada dejaba el envío detenido
    return fetch(URL0 + '/rest/v1/buzon', { method: 'POST', headers: { apikey: KEY0, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: cuerpo, signal: ac.signal })
      .then(function (r) { clearTimeout(tm); if (!r.ok) return r.text().then(function (t) { throw new Error(r.status + ' ' + t.slice(0, 120)); }); return true; });
  }
  // quita el contenido de las fotos (solo si un envío pesa demasiado para el buzón)
  function sinFotos(o) { return JSON.parse(JSON.stringify(o, function (k, v) { return typeof v === 'string' && v.indexOf('data:') === 0 && v.length > 200 ? 'data:omitido' : v; })); }
  // reduce las fotos (1280 px, calidad 0.65) para que el envío pese poco y no se quede sin fotos
  function reducirUna(u) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () { try { var k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); var d = c.toDataURL('image/jpeg', 0.65); res(d.length < u.length ? d : u); } catch (e) { res(u); } };
      im.onerror = function () { res(u); }; im.src = u;
    });
  }
  async function reducir(o) {
    var memo = {};
    async function w(v) {
      if (typeof v === 'string') { if (v.indexOf('data:image') === 0 && v.length > 200) { if (!memo[v]) memo[v] = await reducirUna(v); return memo[v]; } return v; }
      if (Array.isArray(v)) { var a = []; for (var i = 0; i < v.length; i++) a.push(await w(v[i])); return a; }
      if (v && typeof v === 'object') { var q = {}; for (var k in v) q[k] = await w(v[k]); return q; }
      return v;
    }
    return w(o);
  }
  // ejecuta fn() ahora, al volver la señal y cada 30 s; evita que se encimen dos ejecuciones
  function programar(fn) {
    var ocupado = false, desde = 0;
    function corre() {
      if (ocupado && Date.now() - desde > 240000) ocupado = false; // por si algo quedó colgado
      if (ocupado) return; if (!navigator.onLine) { estado('Sin señal: se enviará después', 0); return; }
      ocupado = true; desde = Date.now(); Promise.resolve().then(fn).catch(function () { estado('No se pudo enviar; se reintenta', 1); }).then(function () { ocupado = false; });
    }
    window.addEventListener('online', corre); setInterval(corre, 20000); setTimeout(corre, 4000); window.NUBE_ENVIO.ahora = corre; return corre;
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && window.NUBE_ENVIO && NUBE_ENVIO.ahora) setTimeout(NUBE_ENVIO.ahora, 800); });
  window.NUBE_ENVIO = { enviar: enviar, estado: estado, sinFotos: sinFotos, reducir: reducir, programar: programar, MAX: MAX };
})();
