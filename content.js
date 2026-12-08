// Tela de compare do GitHub: escolher base e compare sem recarregar a página.
// Cada opção dos seletores é um link; aqui o clique só troca o rótulo do seletor,
// e o botão "Prosseguir" leva ao formulário do PR com as duas branches.
// Captura na window para rodar antes do Turbo e do details-menu do GitHub.
const ITENS = '#base-ref-selector a.SelectMenu-item, #head-ref-selector a.SelectMenu-item'

// Nome de branch na URL do compare: escapa tudo, menos as barras (feat/x).
const enc = (ref) => encodeURIComponent(ref).replaceAll('%2F', '/')

window.addEventListener('click', (e) => {
  const item = e.target.closest?.(ITENS)
  if (!item) return
  e.preventDefault()
  e.stopImmediatePropagation()

  const details = item.closest('details')
  const lado = details.id === 'base-ref-selector' ? 0 : 1
  const range = new URL(item.href).pathname.split('/compare/')[1]
  details.querySelector('[data-menu-button]').textContent = decodeURIComponent(range.split('...')[lado])
  details.open = false
  mostrarBotao(details.closest('.js-range-editor'))
}, true)

function mostrarBotao(editor) {
  if (!editor || editor.querySelector('.pr-prosseguir')) return
  const botao = document.createElement('button')
  botao.type = 'button'
  botao.className = 'btn btn-primary btn-sm pr-prosseguir'
  botao.textContent = 'Prosseguir'
  botao.onclick = () => {
    const rotulo = (id) => document.querySelector(`#${id} [data-menu-button]`).textContent.trim()
    const repo = location.pathname.split('/compare')[0]
    location.href = `${repo}/compare/${enc(rotulo('base-ref-selector'))}...${enc(rotulo('head-ref-selector'))}?expand=1`
  }
  editor.append(botao)
}

// Branches do repo (endpoint interno do GitHub, o mesmo do seletor de branch).
// Uma busca por repo: atalhos e dropdown dividem o resultado.
const cacheBranches = new Map()
function branches(repo) {
  if (!cacheBranches.has(repo)) {
    const busca = fetch(`${repo}/refs?type=branch`, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`refs ${r.status}`))))
      .then((j) => j.refs)
    busca.catch(() => cacheBranches.delete(repo))
    cacheBranches.set(repo, busca)
  }
  return cacheBranches.get(repo)
}

// Lista de PRs: atalhos "base ← head" ao lado do "New pull request", só para pares
// com as duas branches no repo. O clique abre o compare com a MARCA e o PR sai sozinho.
const PARES = [['master', 'homolog'], ['homolog', 'dev']]
const MARCA = '#criar-pr'

let agendado = 0
new MutationObserver(() => {
  if (agendado) return
  agendado = requestAnimationFrame(() => { agendado = 0; rodar() })
}).observe(document.documentElement, { childList: true, subtree: true })
rodar()

function rodar() {
  colocarAtalhos()
  colocarDropdowns()
  mostrarHorarios()
}

async function colocarAtalhos() {
  const novo = document.querySelector('a[data-variant="primary"][href$="/compare"]')
  if (!novo || novo.dataset.atalhos) return
  novo.dataset.atalhos = '1'
  const repo = novo.getAttribute('href').replace(/\/compare$/, '')
  const refs = await branches(repo)
  for (const [base, head] of [...PARES].reverse()) {
    if (!refs.includes(base) || !refs.includes(head)) continue
    const atalho = novo.cloneNode(true)
    delete atalho.dataset.atalhos
    atalho.dataset.variant = 'default'
    atalho.dataset.turbo = 'false'
    atalho.href = `${repo}/compare/${base}...${head}?expand=1${MARCA}`
    ;(atalho.querySelector('[data-component="text"]') || atalho).textContent = `${base} ← ${head}`
    novo.after(atalho)
  }
}

// Compare aberto por um atalho: espera o formulário montar (o título é React) e cria o PR.
// Sem botão em 15 s (PR já aberto ou nada a comparar), desiste e fica a página do GitHub.
if (location.hash === MARCA) {
  history.replaceState(null, '', location.pathname + location.search)
  const fim = Date.now() + 15000
  const tentar = setInterval(() => {
    const botao = document.querySelector('button.hx_create-pr-button[type="submit"]')
    const titulo = document.querySelector('input[name="pull_request[title]"]')
    if (botao && titulo?.value) { clearInterval(tentar); botao.click() }
    else if (Date.now() > fim) clearInterval(tentar)
  }, 300)
}

// Banner "dev had recent pushes ... [Compare & pull request]": uma seta ao lado do botão
// abre a lista de branches do repo; escolher uma abre o formulário do PR para ela.
// O botão do banner aponta para /compare/<head>?expand=1 (sem "..."): é por aí que é achado.
function colocarDropdowns() {
  for (const link of document.querySelectorAll('a[href*="/compare/"]')) {
    if (link.nextElementSibling?.classList.contains('pr-dropdown')) continue
    if (!/compare\s*&\s*pull request/i.test(link.textContent)) continue
    const url = new URL(link.href, location.origin)
    const [repo, range] = url.pathname.split('/compare/')
    if (!range || range.includes('...') || url.searchParams.get('expand') !== '1') continue
    colocarDropdown(link, repo, decodeURIComponent(range))
  }
}

function colocarDropdown(link, repo, head) {
  injetarEstilo()
  const caixa = document.createElement('span')
  caixa.className = 'pr-dropdown'

  const seta = document.createElement('button')
  seta.type = 'button'
  seta.className = link.className || 'btn btn-sm btn-primary'
  for (const attr of ['component', 'variant', 'size']) {
    if (link.dataset[attr]) seta.dataset[attr] = link.dataset[attr]
  }
  // Ícone triangle-down do GitHub (Octicons).
  seta.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="m4.427 7.427 3.396 3.396a.25.25 0 0 0 .354 0l3.396-3.396A.25.25 0 0 0 11.396 7H4.604a.25.25 0 0 0-.177.427Z"></path></svg>'
  seta.setAttribute('aria-label', `Abrir PR de ${head} para…`)
  seta.title = `Abrir PR de ${head} para…`
  seta.setAttribute('aria-haspopup', 'menu')
  seta.setAttribute('aria-expanded', 'false')

  const menu = document.createElement('ul')
  menu.className = 'pr-dropdown-menu'
  menu.setAttribute('role', 'menu')
  menu.hidden = true

  seta.onclick = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const abrir = menu.hidden
    fecharDropdowns()
    menu.hidden = !abrir
    seta.setAttribute('aria-expanded', String(abrir))
  }

  caixa.append(seta, menu)
  link.after(caixa)

  branches(repo).then((refs) => {
    const sugerida = PARES.find(([, h]) => h === head)?.[0]
    const bases = refs.filter((ref) => ref !== head)
    bases.sort((a, b) => (b === sugerida) - (a === sugerida))

    const titulo = document.createElement('li')
    titulo.className = 'pr-dropdown-titulo'
    titulo.textContent = `Abrir PR de ${head} para:`
    menu.append(titulo)

    for (const base of bases) {
      const li = document.createElement('li')
      li.setAttribute('role', 'none')
      const a = document.createElement('a')
      a.setAttribute('role', 'menuitem')
      a.dataset.turbo = 'false'
      a.href = `${repo}/compare/${enc(base)}...${enc(head)}?expand=1`
      a.textContent = base === sugerida ? `${base} ★` : base
      li.append(a)
      menu.append(li)
    }
  }).catch(() => caixa.remove())
}

function fecharDropdowns() {
  for (const menu of document.querySelectorAll('.pr-dropdown-menu:not([hidden])')) {
    menu.hidden = true
    menu.previousElementSibling?.setAttribute('aria-expanded', 'false')
  }
}

document.addEventListener('click', (e) => {
  if (!e.target.closest?.('.pr-dropdown')) fecharDropdowns()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') fecharDropdowns()
})

function injetarEstilo() {
  if (document.getElementById('pr-ext-style')) return
  const style = document.createElement('style')
  style.id = 'pr-ext-style'
  style.textContent = `
    .pr-dropdown { position: relative; display: inline-flex; margin-left: 4px; vertical-align: middle; }
    .pr-dropdown-menu {
      position: absolute; top: calc(100% + 4px); right: 0; z-index: 1000;
      min-width: 200px; max-height: 320px; overflow-y: auto;
      margin: 0; padding: 4px 0; list-style: none; text-align: left;
      background: var(--overlay-bgColor, var(--bgColor-default, #fff));
      border: 1px solid var(--borderColor-default, #d0d7de); border-radius: 6px;
      box-shadow: var(--shadow-floating-large, 0 8px 24px rgba(140, 149, 159, .2));
    }
    .pr-dropdown-menu[hidden] { display: none; }
    .pr-dropdown-titulo { padding: 4px 12px 6px; font-size: 12px; color: var(--fgColor-muted, #656d76); }
    .pr-dropdown-menu a {
      display: block; padding: 6px 12px; font-size: 14px; white-space: nowrap;
      color: var(--fgColor-default, #1f2328); text-decoration: none;
    }
    .pr-dropdown-menu a:hover, .pr-dropdown-menu a:focus { background: var(--bgColor-muted, #f6f8fa); outline: none; }
  `
  document.head.append(style)
}

// Listas de commits: cada um mostra "fulano committed 11 minutes ago"; o horário já vem
// no datetime do <relative-time>, aqui ele só aparece ao lado.
// - formulário do PR (compare, Rails): li.js-commits-list-item
// - aba Commits do PR aberto (React): li[data-testid="commit-row-item"]
const COMMITS = [
  'li.js-commits-list-item relative-time:not([data-hora])',
  'li[data-testid="commit-row-item"] relative-time:not([data-hora])',
].join(', ')

function mostrarHorarios() {
  for (const rt of document.querySelectorAll(COMMITS)) {
    rt.dataset.hora = '1'
    const data = new Date(rt.getAttribute('datetime'))
    if (isNaN(data)) continue
    // Se o React trocou o <relative-time>, o horário antigo fica solto: tira antes de pôr outro.
    rt.parentElement.querySelector(':scope > .pr-hora')?.remove()
    const hora = document.createElement('span')
    hora.className = 'pr-hora'
    hora.style.marginLeft = '0.3em' // margem, não espaço: na linha do React (flex) o espaço some
    hora.style.whiteSpace = 'nowrap'
    hora.textContent = `às ${data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
    rt.after(hora)
  }
}
