// Tridente.ag · home: abertura (teaser nas três hastes, legenda do plano, pausa) e reel completo em <dialog>.
(() => {
  const { $, reduz, economia, toca, entre } = window.tridente
  const abre = $('[data-abre]')
  if (!abre) return
  const palco = $('.abre__palco', abre), posic = $('[data-posic]', abre), v = $('.abre__filme video', abre)
  const emPe = matchMedia('(max-aspect-ratio: 4/5)')

  // entrada: o símbolo nasce no centro e abre. Só na primeira visita da sessão (a marca 'ja-viu' vem do <head>, antes da
  // primeira pintura); página que já abriu rolada também pula.
  const lembra = () => { try { sessionStorage.setItem('tridente-entrada', '1') } catch {} }
  let aberto = Promise.resolve()  // o filme só começa com o símbolo já aberto: em tela cheia ele é fundo, não a maior pintura da página
  if (scrollY > 4 || reduz || document.documentElement.classList.contains('ja-viu')) { abre.classList.add('sem-intro'); lembra() }
  else {
    palco.classList.add('entrando')
    aberto = new Promise(r => {
      $('.abre__filme', abre).addEventListener('animationend', e => { if (e.animationName === 'abre') { palco.classList.remove('entrando'); lembra(); r() } })
      setTimeout(r, 3000)
    })
  }

  // rolagem: fecha o reel nas hastes (--fe de 0 a 1) e, fechado, entra o posicionamento
  let coberto = false
  const rola = () => {
    const pista = abre.offsetHeight - 2 * palco.offsetHeight, y = -abre.getBoundingClientRect().top
    const fe = pista > 0 ? entre(y / (pista * .6)) : 0
    abre.style.setProperty('--fe', fe.toFixed(4))
    abre.classList.toggle('sem-base', fe > .25)
    posic.classList.toggle('visto', fe > .85 || pista <= 0)
    coberto = y >= (pista > 0 ? pista + palco.offsetHeight : abre.offsetHeight)  // a seleção já cobriu o palco (ou, sem pilha, a abertura saiu da tela)
    if (v) estado()
  }
  $('.abre__role', abre).addEventListener('click', e => {  // "Role" leva ao ponto em que o reel acabou de fechar
    const pista = abre.offsetHeight - 2 * palco.offsetHeight
    if (pista > 0) { e.preventDefault(); scrollTo({ top: abre.offsetTop + pista * .7, behavior: reduz ? 'auto' : 'smooth' }) }
  })

  // teaser: escolhe o arquivo (vertical na tela em pé), toca mudo, pausa fora da tela, diz de quem é o plano
  const bt = $('[data-pausa]', abre), legenda = $('[data-plano]', abre)
  let pausadoPorMim = reduz || economia, dialogoAberto = false  // movimento reduzido ou economia de dados: só toca se a pessoa pedir
  const carrega = () => {
    if (v.src) return
    const pe = emPe.matches
    // em pé: o vertical inteiro (1080x1920) a partir de 600 px de largura, o de 540 abaixo; deitada: 960 em tela estreita
    v.src = pe ? (innerWidth >= 600 ? v.dataset.v : v.dataset.vLeve) : innerWidth < 900 ? v.dataset.hLeve : v.dataset.h
    v.planos = JSON.parse((pe ? v.dataset.planosV : v.dataset.planosH) || '[]')
  }
  function estado() {
    const deve = !pausadoPorMim && !coberto && !dialogoAberto && !document.hidden
    const pode = () => !pausadoPorMim && !coberto && !dialogoAberto && !document.hidden
    if (deve && v.paused) Promise.all([window.tridenteLivre, aberto]).then(() => { if (pode() && v.paused) { carrega(); toca(v) } })
    else if (!deve && !v.paused) v.pause()
    bt.classList.toggle('parado', pausadoPorMim)
    bt.setAttribute('aria-label', pausadoPorMim ? 'Reproduzir o vídeo da abertura' : 'Pausar o vídeo da abertura')
  }
  if (v) {
    v.addEventListener('playing', () => v.classList.add('toca'))
    v.addEventListener('error', () => { bt.hidden = true; legenda.hidden = true; v.classList.remove('toca') })  // sem vídeo, o pôster segura a abertura
    // legenda no mesmo quadro do corte: o navegador avisa a cada quadro apresentado (requestVideoFrameCallback), com o tempo
    // exato dele; sem suporte, confere a cada quadro de tela enquanto o vídeo toca. 'timeupdate' (4 por segundo) atrasava.
    const legendar = t => {
      const [, cliente, campanha] = (v.planos || []).find(p => t < p[0]) || []
      if (!cliente || legenda.dataset.de === cliente + campanha) return
      legenda.dataset.de = cliente + campanha
      legenda.hidden = false
      legenda.innerHTML = '<span></span>'
      const txt = legenda.firstChild
      txt.textContent = cliente
      if (campanha) txt.appendChild(Object.assign(document.createElement('span'), { className: 'so-largo', textContent: ' · ' + campanha }))
      if (!reduz) txt.animate([{ transform: 'translateY(.9em)', opacity: 0 }, {}], { duration: 240, easing: 'cubic-bezier(.22, 1, .36, 1)' })
    }
    if (v.requestVideoFrameCallback) {
      const quadro = (_, meta) => { legendar(meta.mediaTime); v.requestVideoFrameCallback(quadro) }
      v.requestVideoFrameCallback(quadro)
    } else {
      let girando = false
      const quadro = () => { legendar(v.currentTime); girando = !v.paused; if (girando) requestAnimationFrame(quadro) }
      v.addEventListener('playing', () => { if (!girando) quadro() })
    }
    bt.hidden = false
    bt.addEventListener('click', () => { pausadoPorMim = !pausadoPorMim; estado() })
    document.addEventListener('visibilitychange', estado)
    addEventListener('pointerup', () => setTimeout(estado))  // autoplay negado (celular em pouca energia): o primeiro toque libera
  }
  document.addEventListener('rolou', rola)
  rola()

  // seleção: o gesto da abertura em todas as campanhas. Um passo de rolagem por campanha (t de 0 a 1):
  // sobe pelas hastes por cima da anterior, uma de cada vez (0 a .34), para fechada, abre em tela cheia (.42 a .68),
  // para aberta e fecha de novo (.84 a 1). As campanhas pares trocam as hastes pelo corte de 45° (ver cena). A última fica aberta e sai rolando. Só a campanha da vez e as vizinhas ficam montadas.
  const sel = $('[data-selecao]')
  if (sel && !reduz) {
    const itens = [...sel.querySelectorAll('.proj')], n = itens.length
    const sai = x => 1 - (1 - x) ** 3, vai = x => x * x * (3 - 2 * x)
    const passo = () => (sel.offsetHeight - innerHeight) / (n - .2)
    const marcas = [...sel.querySelectorAll('[data-ir]')], PARADA = .7  // ponto do passo em que a campanha está parada em tela cheia
    const cena = () => {
      const p = passo()
      if (p <= 0) return
      const g = -sel.getBoundingClientRect().top / p, a = Math.min(n - 1, Math.floor(g))
      itens.forEach((el, i) => {
        const t = g - i, perto = Math.abs(i - a) <= 1 && g > -1.2 && t < 1.4  // até 1.4: a seguinte já cobriu esta; depois ela sairia por baixo do corte
        // a capa do filme chega antes de a campanha subir: recortada para fora da tela, o observador de capas ainda não a vê
        if (perto && !el.classList.contains('perto')) { const v = el.querySelector('video[data-poster]:not([poster])'); if (v) v.poster = v.dataset.poster }
        if (perto !== el.classList.contains('perto')) {
          el.classList.toggle('perto', perto)
          const l = el.querySelector('video[data-loop]'); if (l) window.tridente.loop(l, perto)  // o filme já entra andando, e para ao sair de cena
        }
        el.classList.toggle('visto', i === a && t > .05)
        if (!perto) return
        // as transições se alternam: 1ª e 3ª pelas hastes; 2ª e 4ª pelo corte de 45°, que entra pela esquerda (0 a .3).
        // Nos dois casos a campanha fica parada em tela cheia até .9 e só então sai (.9 a 1): nenhuma troca emenda na outra.
        if (i % 2) { el.style.setProperty('--la', vai(entre(t / .3)).toFixed(4)); el.style.setProperty('--lb', (i === n - 1 ? 0 : vai(entre((t - .9) / .1))).toFixed(4)); return }
        el.style.setProperty('--el', (1 - sai(entre(t / .14))).toFixed(4))
        el.style.setProperty('--ec', (1 - sai(entre((t - .04) / .14))).toFixed(4))
        el.style.setProperty('--er', (1 - sai(entre((t - .08) / .14))).toFixed(4))
        el.style.setProperty('--po', (vai(entre((t - .32) / .18)) * (i === n - 1 ? 1 : 1 - vai(entre((t - .9) / .1)))).toFixed(4))
      })
      marcas.forEach((m, i) => m.classList.toggle('on', i === a && g > -.2))
      sel.classList.toggle('cheia', g > .2)
      abre.classList.toggle('passou', g > .03)
    }
    // teclado: o foco num título fora de cena leva a rolagem até a campanha dele, parada em tela cheia
    sel.addEventListener('focusin', e => {
      const i = itens.indexOf(e.target.closest('.proj'))
      // no quadro seguinte: o próprio foco rola a página antes, e essa rolagem venceria a nossa
      if (i >= 0 && !itens[i].classList.contains('visto')) requestAnimationFrame(() => scrollTo({ top: sel.getBoundingClientRect().top + scrollY + (i + PARADA) * passo() }))
    })
    // marcação 01 a 04: o clique leva à campanha parada em tela cheia
    marcas.forEach((m, i) => m.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: sel.getBoundingClientRect().top + scrollY + (i + PARADA) * passo(), behavior: 'smooth' }) }))
    document.addEventListener('rolou', cena)
    cena()
  }

  // mosaico: com mouse, o trecho do filme toca por cima da capa (no toque fica só a capa)
  if (!reduz && !economia && matchMedia('(hover: hover) and (pointer: fine)').matches) document.querySelectorAll('.telha').forEach(t => {
    const v = t.querySelector('video[data-previa]')
    if (!v) return
    t.addEventListener('pointerenter', () => { if (!v.src) v.src = v.dataset.previa; v.play().then(() => v.classList.add('toca')).catch(() => {}) })
    t.addEventListener('pointerleave', () => { v.pause(); v.classList.remove('toca') })
  })

  // contato: o símbolo cabe no trecho da seção que continua à vista no fim da página (o CSS usa --rodape)
  const alvo = $('.alvo'), rodape = $('.rodape')
  if (alvo && rodape) new ResizeObserver(() => alvo.style.setProperty('--rodape', rodape.offsetHeight + 'px')).observe(rodape)

  // reel completo: com som, só quando a pessoa pede. Sem <dialog>, o link abre o arquivo.
  const dlg = $('[data-reel]'), elo = $('[data-reel-abre]')
  if (dlg && elo && dlg.showModal) {
    const filme = $('video', dlg)
    elo.addEventListener('click', e => {
      e.preventDefault()
      if (!filme.src) filme.src = emPe.matches ? filme.dataset.v : filme.dataset.h
      dialogoAberto = true; if (v) estado()
      dlg.showModal()
      toca(filme)
    })
    dlg.addEventListener('close', () => { filme.pause(); dialogoAberto = false; if (v) estado() })
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() })
    $('[data-reel-cheia]', dlg).addEventListener('click', () => (filme.requestFullscreen || filme.webkitEnterFullscreen).call(filme))
  }
})()
