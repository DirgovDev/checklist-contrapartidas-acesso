# Página de acesso – Checklist de Contrapartidas

Link: **https://dirgovdev.github.io/checklist-contrapartidas-acesso/**

Esta página abre o sistema (Apps Script, conta dirgov.goiania@gmail.com) dentro de um `iframe credentialless`.
O navegador não envia os cookies das contas Google, então o Google não redireciona para `/u/N/` e não mostra
"Não foi possível abrir o arquivo" para quem tem várias contas conectadas. O sistema tem login próprio.

- Endereço do sistema: meta `ccp-endereco-exec` no `index.html`.
- Chrome e Edge suportam `credentialless`; no Firefox e no Safari a página mostra um aviso (usar janela anônima).
- "Continuar com Google": o sistema leva ao gateway com `volta=github`; o gateway devolve para esta página com
  `?bilhete=…`, que a página repassa uma única vez ao sistema e apaga do endereço.
- Este repositório é público e contém só esta página. O código do sistema fica no repositório privado.
