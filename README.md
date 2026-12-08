# PR: escolher as duas branches

Extensão para o navegador que agiliza a abertura de pull requests no GitHub.

## O que faz

- **Tela de compare**: escolher a base e a compare não recarrega a página a cada troca. Depois de escolher as duas, o botão **Prosseguir** abre o formulário do PR.
- **Lista de PRs**: atalhos `master ← homolog` e `homolog ← dev` ao lado do **New pull request**, quando o repo tem essas branches. O clique abre o compare e cria o PR sozinho.
- **Banner "Compare & pull request"**: uma seta ao lado do botão lista as branches do repo para escolher a base do PR.
- **Commits**: mostra o horário (`às 14:32`) ao lado do "committed 11 minutes ago".

## Instalação

1. Clone o repositório:
   ```sh
   git clone https://github.com/w1ze55/github-extension.git
   ```
2. Abra `chrome://extensions` e ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta clonada.

## Configuração

Os pares dos atalhos ficam em `PARES`, no `content.js`:

```js
const PARES = [['master', 'homolog'], ['homolog', 'dev']]
```

Cada par é `[base, head]`. Ajuste para o fluxo de branches do seu time e recarregue a extensão.

## Contribuindo

Issues e pull requests são bem-vindos.

## Licença

[MIT](LICENSE)
