// Tridente.ag · página de case: imagem ampliada em <dialog>, fachada dos vídeos de fora e filmes com botão próprio.
(() => {
  const { $, $$, toca } = window.tridente
  const comum = e => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)  // clique para abrir em outra aba continua valendo

  // ---------- peça ampliada: setas do teclado e botões trocam; Esc fecha (nativo) e o foco volta para a peça vista ----------
  const luz = $('[data-luz]'), pecas = $$('a[data-amplia]')
  if (luz && luz.showModal && pecas.length) {
    const conta = $('[data-luz-conta]', luz), img = $('[data-luz-palco]', luz).appendChild(new Image())
    let i = 0
    const mostra = n => {
      i = (n + pecas.length) % pecas.length
      const a = pecas[i], mini = $('img', a), cheia = new Image()
      img.src = mini.currentSrc || mini.src  // a miniatura segura o quadro até o arquivo inteiro chegar
      img.alt = mini.alt
      cheia.onload = () => { if (pecas[i] === a && luz.open) img.src = a.href }
      cheia.src = a.href
      conta.textContent = `${i + 1} / ${pecas.length}`
      $('[data-luz-leg]', luz).textContent = a.dataset.legenda || ''
    }
    pecas.forEach((a, n) => a.addEventListener('click', e => { if (comum(e)) { e.preventDefault(); mostra(n); luz.showModal() } }))
    $('[data-luz-ant]', luz).addEventListener('click', () => mostra(i - 1))
    $('[data-luz-prox]', luz).addEventListener('click', () => mostra(i + 1))
    $('[data-luz-fecha]', luz).addEventListener('click', () => luz.close())
    luz.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') mostra(i - 1); if (e.key === 'ArrowRight') mostra(i + 1) })
    luz.addEventListener('click', e => { if (e.target === img.parentNode || e.target === luz) luz.close() })  // clique fora da peça fecha
    luz.addEventListener('close', () => { img.removeAttribute('src'); pecas[i].focus({ preventScroll: true }); pecas[i].scrollIntoView({ block: 'nearest' }) })
    if (pecas.length < 2) $$('.luz__seta', luz).forEach(b => { b.hidden = true })
  }

  // ---------- vídeo de fora: o player do YouTube ou do Vimeo só entra depois do clique ----------
  $$('a[data-embed]').forEach(a => a.addEventListener('click', e => {
    if (!comum(e)) return
    e.preventDefault()
    const f = document.createElement('iframe')
    f.src = a.dataset.embed + (a.dataset.embed.includes('?') ? '&' : '?') + 'autoplay=1'
    f.title = a.dataset.titulo
    f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'
    f.allowFullscreen = true
    a.replaceWith(f)
    f.focus()
  }))

  // ---------- filmes: pôster com o botão do sistema; os controles do navegador só entram depois do primeiro play ----------
  // Sem script o vídeo já vem com controles. Um filme com som por vez: começou um, os outros param.
  const filmes = $$('.filme video')
  filmes.forEach(v => {
    const bt = $('[data-toca]', v.parentNode)
    if (bt) {
      v.controls = false
      bt.hidden = false
      v.parentNode.addEventListener('click', () => {
        if (v.controls) return
        v.controls = true
        bt.hidden = true
        v.focus({ preventScroll: true })  // quem veio pelo teclado continua no filme, agora com os controles
        toca(v)
      })
    }
    v.addEventListener('play', () => filmes.forEach(o => o !== v && o.pause()))
  })
  // saiu da tela, trocou de aba ou de página: o filme para (em tela cheia ou em janela flutuante, segue)
  const livre = v => document.fullscreenElement === v || document.webkitFullscreenElement === v || v.webkitDisplayingFullscreen || document.pictureInPictureElement === v
  if (filmes.length && 'IntersectionObserver' in window) {
    const fora = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting && !livre(e.target)) e.target.pause() }))
    filmes.forEach(v => fora.observe(v))
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) filmes.forEach(v => livre(v) || v.pause()) })
  addEventListener('pagehide', () => filmes.forEach(v => v.pause()))
})()
