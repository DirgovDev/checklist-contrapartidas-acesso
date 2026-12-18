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
    parametros = '?origem=github'; // o bilhete é de uso único: "Tentar novamente" não o reenvia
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
