/* Envío automático a la nube (buzón de Supabase).
   Cuando el teléfono tiene señal, lo capturado se deposita solo en el buzón y el ERP del supervisor lo recibe y lo importa.
   Sin señal no pasa nada: queda pendiente en el teléfono y se manda después. Los botones de exportar siguen funcionando igual. */
(function () {
  var URL0 = 'https://wadxvywmuwmniuaqqdku.supabase.co', KEY0 = 'sb_publishable_giyrrq2BmwYuPg4GW4lhWg_wvGZSrJ6', MAX = 11e6;
  function estado(txt, mal) {
    var e = document.getElementById('nubeEnvioEst');
    if (!e) { e = document.createElement('div'); e.id = 'nubeEnvioEst'; e.style.cssText = 'position:fixed;bottom:6px;right:8px;font:11px sans-serif;color:#fff;padding:3px 9px;border-radius:10px;z-index:9999;pointer-events:none'; (document.body || document.documentElement).appendChild(e); }
    e.textContent = '☁ ' + txt; e.style.background = mal ? 'rgba(160,50,40,.9)' : 'rgba(0,0,0,.55)';
  }
  function enviar(app, payload) {
    var cuerpo = JSON.stringify({ app: app, payload: payload });
    if (cuerpo.length > MAX + 200) return Promise.reject(new Error('demasiado grande'));
    return fetch(URL0 + '/rest/v1/buzon', { method: 'POST', headers: { apikey: KEY0, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: cuerpo })
      .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(r.status + ' ' + t.slice(0, 120)); }); return true; });
  }
  // quita el contenido de las fotos (solo si un envío pesa demasiado para el buzón)
  function sinFotos(o) { return JSON.parse(JSON.stringify(o, function (k, v) { return typeof v === 'string' && v.indexOf('data:') === 0 && v.length > 200 ? 'data:omitido' : v; })); }
  // ejecuta fn() ahora, al volver la señal y cada 30 s; evita que se encimen dos ejecuciones
  function programar(fn) {
    var ocupado = false;
    function corre() {
      if (ocupado) return; if (!navigator.onLine) { estado('Sin señal: se enviará después', 0); return; }
      ocupado = true; Promise.resolve().then(fn).catch(function () { estado('No se pudo enviar; se reintenta', 1); }).then(function () { ocupado = false; });
    }
    window.addEventListener('online', corre); setInterval(corre, 30000); setTimeout(corre, 4000); return corre;
  }
  window.NUBE_ENVIO = { enviar: enviar, estado: estado, sinFotos: sinFotos, programar: programar, MAX: MAX };
})();
