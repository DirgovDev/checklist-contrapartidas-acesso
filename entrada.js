/* Página de acesso: abre o sistema (Apps Script) dentro da página, sem os cookies das contas Google,
   com tela de carregamento e tratamento de falha. */
(function () {
  'use strict';
  var meta = document.querySelector('meta[name="ccp-endereco-exec"]');
  var endereco = meta ? String(meta.content || '').trim() : '';
  var quadro = document.getElementById('quadro'), carga = document.getElementById('carga'), falha = document.getElementById('falha');
  var texto = document.getElementById('carga-texto'), barra = document.getElementById('carga-barra');
  var valido = /^https:\/\/script\.google\.com\/(a\/[^/]+\/)?macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endereco);
  ['abrir-nova', 'abrir-nova-2'].forEach(function (id) { var a = document.getElementById(id); if (a && valido) a.href = endereco; });
  // Navegadores sem iframe "credentialless" (Firefox, Safari) ainda podem cair no erro do Google com várias contas.
  var semCookiesSuportado = 'credentialless' in HTMLIFrameElement.prototype;
  if (!semCookiesSuportado) {
    var av = document.createElement('p'); av.className = 'aviso-navegador'; av.setAttribute('role', 'note');
    av.textContent = 'Se aparecer "Não foi possível abrir o arquivo" do Google, abra esta página no Chrome ou no Edge, ou em uma janela anônima: o erro acontece quando há várias contas Google conectadas no navegador.';
    document.body.insertBefore(av, document.body.firstChild.nextSibling);
  }
  var limite = null, progresso = null;
  // Abre o sistema sabendo que veio desta página (o "Continuar com Google" volta para cá) e repassa, uma única vez,
  // o bilhete do login Google (?bilhete=…), tirando-o do endereço desta página.
  var parametros = '?origem=github';
  try {
    var busca = new URLSearchParams(location.search), b = busca.get('bilhete');
    if (b && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(b)) parametros += '&bilhete=' + encodeURIComponent(b);
    if (b !== null) { busca.delete('bilhete'); history.replaceState(null, '', location.pathname + (busca.toString() ? '?' + busca : '') + location.hash); }
  } catch (e) { /* navegador antigo: abre sem parâmetros */ }

  /* ---------- Continuar com Google (Google Identity Services, nesta página) ----------
     O sistema (no quadro) pede por mensagem; esta página mostra o botão oficial do Google, recebe o ID token e
     reabre o sistema com ?gid=<token>, que o servidor confere no Google (destinatário, validade, uso único).
     Não usa a conta Google padrão do navegador: funciona com várias contas conectadas. */
  var clienteGoogle = String((document.querySelector('meta[name="ccp-google-client-id"]') || {}).content || '').trim();
  var janela = document.getElementById('google-janela'), erroG = document.getElementById('google-erro');
  var gsiPronto = null, anterior = null;
  function carregarGsi() {
    if (gsiPronto) return gsiPronto;
    gsiPronto = new Promise(function (ok, falhou) {
      var sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
      sc.onload = function () { ok(); }; sc.onerror = function () { gsiPronto = null; falhou(); };
      document.head.appendChild(sc);
    });
    return gsiPronto;
  }
  function fecharGoogle() { janela.hidden = true; if (anterior && anterior.focus) anterior.focus(); }
  function abrirGoogle() {
    anterior = document.activeElement;
    erroG.hidden = true; janela.hidden = false;
    document.getElementById('google-cancelar').focus();
    carregarGsi().then(function () {
      google.accounts.id.initialize({ client_id: clienteGoogle, callback: function (resp) {
        fecharGoogle();
        if (!resp || !resp.credential) return;
        quadro.removeAttribute('src');
        parametros = '?origem=github&gid=' + encodeURIComponent(resp.credential);
        carregar();
      }, ux_mode: 'popup', auto_select: false, itp_support: true, use_fedcm_for_button: true });
      var alvo = document.getElementById('google-botao'); alvo.textContent = '';
      google.accounts.id.renderButton(alvo, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'pt-BR', width: 280 });
    }).catch(function () {
      erroG.textContent = 'Não foi possível carregar o login do Google. Verifique a conexão e tente de novo.'; erroG.hidden = false;
    });
  }
  document.getElementById('google-cancelar').addEventListener('click', fecharGoogle);
  janela.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecharGoogle(); });
  window.addEventListener('message', function (e) {
    var origemOk = /^https:\/\/([a-z0-9-]+\.)*googleusercontent\.com$/.test(e.origin) || e.origin === 'https://script.google.com';
    if (!origemOk || !e.data || e.data.ccp !== 'entrar-google' || !clienteGoogle) return;
    abrirGoogle();
  });

  function mostrarFalha(msg) {
    clearTimeout(limite); clearInterval(progresso);
    carga.hidden = true; falha.hidden = false; quadro.hidden = true; document.body.classList.remove('carregado');
    if (msg) falha.querySelector('p.aviso').textContent = msg;
    document.getElementById('tentar').focus();
  }
  function carregar() {
    if (!valido) { mostrarFalha('Endereço do sistema não configurado ou inválido. Ajuste a meta "ccp-endereco-exec" desta página com a URL /exec da implantação.'); return; }
    falha.hidden = true; quadro.hidden = false; carga.hidden = false; carga.classList.remove('saindo');
    var p = 10; barra.style.width = p + '%'; texto.textContent = 'Conectando ao servidor…';
    progresso = setInterval(function () { p = Math.min(90, p + 8); barra.style.width = p + '%'; if (p > 40) texto.textContent = 'Preparando as telas…'; }, 600);
    limite = setTimeout(function () { mostrarFalha(); }, 45000);
    if (semCookiesSuportado) quadro.setAttribute('credentialless', '');
    quadro.src = endereco + parametros;
    parametros = '?origem=github'; // bilhete e ID token são de uso único: "Tentar novamente" não os reenvia
  }
  quadro.addEventListener('load', function () {
    if (!quadro.src) return;
    clearTimeout(limite); clearInterval(progresso);
    barra.style.width = '100%'; texto.textContent = 'Tudo pronto!';
    setTimeout(function () { carga.classList.add('saindo'); document.body.classList.add('carregado'); setTimeout(function () { carga.hidden = true; }, 450); }, 200);
  });
  document.getElementById('tentar').addEventListener('click', function () { quadro.removeAttribute('src'); carregar(); });
  carregar();
})();
