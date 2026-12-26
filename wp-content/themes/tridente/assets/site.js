// Tridente.ag · comportamento comum a todas as páginas. Sem dependências. Cada bloco melhora o que o HTML já entrega.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const raiz = document.documentElement
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches
  const conexao = navigator.connection || {}
  const economia = !!conexao.saveData || /(^|-)2g$/.test(conexao.effectiveType || '')
  // vídeo só começa a baixar depois que a primeira tela pintou (não disputa banda com título, pôster e fonte)
  const livre = window.tridenteLivre = new Promise(r => { const vai = () => setTimeout(r, 700); document.readyState === 'complete' ? vai() : (addEventListener('load', vai, { once: true }), setTimeout(r, 4000)) })
  const toca = v => v.play().catch(() => {})  // autoplay negado pelo navegador não é erro: fica o pôster
  const entre = v => Math.min(1, Math.max(0, v))
  window.tridente = { $, $$, reduz, economia, toca, entre }  // o script de cada modelo (home.js, case.js...) reaproveita

  // ---------- rolagem: topo some ao descer e volta ao subir; régua; --p dos [data-rola]; --e e --c da pilha ----------
  // Um quadro de rolagem só lê medidas, depois avisa os scripts de página ('rolou') e só então escreve estilo: nenhum layout forçado.
  // Nada é gravado na raiz durante a rolagem (--lv só muda quando a largura muda).
  {
    const topo = $('[data-topo]'), primeira = $('article.case .capa') || $('main > :first-child'), regua = $('.regua')
    const rolas = $$('[data-rola]'), cenas = $$('.cena').map(c => [c, c.firstElementChild])
    const reguaNoCss = !!(window.CSS && CSS.supports('animation-timeline: scroll()'))
    // altura de cada bloco da pilha: quem é mais alto que a tela só para quando a base aparece
    const alturas = new Map()
    const mede = new ResizeObserver(es => es.forEach(e => { const h = e.target.offsetHeight; alturas.set(e.target, h); e.target.style.setProperty('--h', h + 'px') }))
    cenas.forEach(([, a]) => mede.observe(a))
    let antes = scrollY, marcado = false, largura = 0, limite = 0, fim = 1
    const medidas = () => {  // o que só muda com o tamanho da janela ou do conteúdo
      if (raiz.clientWidth !== largura) { largura = raiz.clientWidth; raiz.style.setProperty('--lv', largura + 'px') }
      limite = primeira ? primeira.offsetHeight - topo.offsetHeight : 0
      fim = Math.max(1, raiz.scrollHeight - innerHeight)
    }
    const passo = () => {
      marcado = false
      const y = scrollY, alto = innerHeight
      // 1. leituras
      const rr = reduz ? [] : rolas.map(f => f.getBoundingClientRect())
      const rc = reduz ? [] : cenas.map(([c]) => c.getBoundingClientRect())
      // 2. scripts de página leem e escrevem o que é deles
      document.dispatchEvent(new Event('rolou'))
      // 3. escritas
      if (!reguaNoCss && regua) regua.style.setProperty('--lido', entre(y / fim).toFixed(4))
      topo.classList.toggle('topo--solido', y > limite)
      if (Math.abs(y - antes) > 6) { topo.classList.toggle('topo--some', y > antes && y > alto * .6); antes = y }
      rr.forEach((r, i) => { if (r.bottom > 0 && r.top < alto) rolas[i].style.setProperty('--p', entre((alto - r.top) / (alto + r.height)).toFixed(3)) })
      rc.forEach((r, i) => {
        if (r.top > alto * 1.2 || r.bottom < -alto * .2) return
        const a = cenas[i][1], visivel = Math.min(alturas.get(a) || alto, alto)
        a.style.setProperty('--e', entre((alto - r.top) / alto).toFixed(3))
        // a seguinte começa uma tela antes do fim desta cena (margem negativa): cobre de baixo para cima depois da parada
        a.style.setProperty('--c', entre((visivel + alto - r.bottom) / visivel).toFixed(3))
      })
    }
    const pede = () => { if (!marcado) { marcado = true; requestAnimationFrame(passo) } }
    addEventListener('scroll', pede, { passive: true })
    addEventListener('resize', () => { medidas(); pede() })
    new ResizeObserver(() => { medidas(); pede() }).observe(document.body)  // imagem que chega ou bloco que abre muda a altura da página
    medidas(); passo()
  }

  // ---------- menu do celular: tela cheia, foco preso no topo (o resto fica inerte) e Esc ----------
  {
    const bt = $('[data-menu]'), nav = $('#menu')
    if (bt && nav) {
      const fora = $$('main, footer, .pula')
      const largo = matchMedia('(min-width: 900px)')
      $$('a', nav).forEach((a, i) => a.style.setProperty('--i', i))
      const abre = sim => {
        raiz.classList.toggle('menu-aberto', sim)
        bt.setAttribute('aria-expanded', sim)
        bt.textContent = sim ? 'Fechar' : 'Menu'
        fora.forEach(e => { e.inert = sim })
      }
      bt.hidden = false
      bt.addEventListener('click', () => abre(bt.getAttribute('aria-expanded') !== 'true'))
      nav.addEventListener('click', e => { if (e.target.closest('a')) abre(false) })
      addEventListener('keydown', e => { if (e.key === 'Escape' && raiz.classList.contains('menu-aberto')) { abre(false); bt.focus() } })
      largo.addEventListener('change', () => abre(false))
      addEventListener('pageshow', e => { if (e.persisted) abre(false) })  // voltar pelo histórico não reabre o menu
    }
  }

  // ---------- entradas: [data-ve] ganha .visto ao entrar na tela ----------
  {
    const visto = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); visto.unobserve(e.target) } }), { rootMargin: '0px 0px -6% 0px' })  // sem limiar de área: bloco mais alto que a tela também é revelado
    $$('[data-ve]').forEach(el => visto.observe(el))
    // transições intercaladas: uma mídia entra pelas hastes, a seguinte pelo corte de 45° (a primeira tela fica sempre nas hastes)
    // a troca é por linha, não por imagem: vizinhas de linha entram juntas, do mesmo jeito
    { let linha = null, corte = true
      $$('[data-lamina]').forEach(el => {
        if (el.closest('[data-ve="ja"]')) return
        const y = Math.round(el.getBoundingClientRect().top + scrollY)
        if (linha === null || Math.abs(y - linha) > 8) { linha = y; corte = !corte }
        if (corte) el.dataset.lamina = 'corte'
      }) }
    // a entrada pelas hastes ([data-lamina]) precisa do tamanho do bloco em px para desenhar o símbolo na proporção certa
    const mede = new ResizeObserver(es => es.forEach(e => { const b = e.borderBoxSize?.[0]; e.target.style.setProperty('--tw', (b ? b.inlineSize : e.contentRect.width) + 'px'); e.target.style.setProperty('--th', (b ? b.blockSize : e.contentRect.height) + 'px') }))
    $$('[data-lamina]').forEach(el => mede.observe(el))
  }

  // ---------- ponteiro: etiqueta que segue o mouse sobre [data-cursor] e diz o que o clique faz ----------
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const p = Object.assign(document.createElement('span'), { className: 'ponteiro', ariaHidden: 'true' })
    document.body.append(p)
    addEventListener('pointermove', e => {
      const alvo = e.target.closest?.('[data-cursor]')
      if (alvo) {
        if (p.textContent !== alvo.dataset.cursor) p.textContent = alvo.dataset.cursor
        p.style.translate = `${e.clientX + 14}px ${e.clientY + 18}px`
      }
      p.classList.toggle('on', !!alvo)
    }, { passive: true })
    for (const ev of ['scroll', 'pointerdown', 'blur']) addEventListener(ev, () => p.classList.remove('on'), { passive: true })
  }

  // ---------- vídeos em laço: só ganham endereço perto da tela e pausam quando saem dela ----------
  {
    const liga = v => livre.then(() => {
      if (!v.quer) return
      if (!v.src) {
        // o menor arquivo que ainda dá um ponto do filme por ponto de tela: loop-m (960 de largura) em caixa pequena, loop no resto
        const precisa = Math.max(v.clientWidth, v.clientHeight * (v.width / v.height || 16 / 9))
        v.src = (precisa <= 960 && v.dataset.loopM) || v.dataset.loop
        v.addEventListener('error', () => v.removeAttribute('src'), { once: true })
        v.addEventListener('playing', () => v.classList.add('toca'), { once: true })  // o CSS pode tratar a capa diferente do filme já tocando
      }
      toca(v)
    })
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target
      v.quer = e.isIntersecting && !reduz && !economia
      if (!e.isIntersecting) return v.pause()
      if (v.quer) liga(v)  // senão fica o pôster
    }), { rootMargin: '25% 0px' })
    // quem monta a própria cena (destaques da home) liga o laço antes de ele aparecer: recortado para fora da tela, o
    // observador ainda não o vê, e a campanha entraria com o pôster parado
    window.tridente.loop = (v, on) => { v.quer = on && !reduz && !economia; v.quer ? liga(v) : v.pause() }
    $$('video[data-loop]').forEach(v => io.observe(v))
    // pôster dos vídeos de baixo (loops e tocadores): chega uma tela e meia antes de aparecer
    const capa = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.poster = e.target.dataset.poster; capa.unobserve(e.target) } }), { rootMargin: '150% 0px' })
    $$('video[data-poster]').forEach(v => capa.observe(v))
    // celular em pouca energia nega o autoplay: o primeiro toque põe para tocar quem já deveria estar tocando
    addEventListener('pointerup', () => $$('video[data-loop]').forEach(v => v.quer && v.paused && toca(v)))
    document.addEventListener('visibilitychange', () => $$('video[data-loop]').forEach(v => document.hidden ? v.pause() : v.quer && toca(v)))
  }
})()
