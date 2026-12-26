// Tridente.ag · índice de trabalhos e página de cliente: ritmo da grade, filtros e visão com o estado no endereço,
// e o trecho do filme no cartão.
(() => {
  const { $, $$, reduz, economia, toca } = window.tridente
  const grade = $('[data-grade]')
  if (!grade) return
  const itens = $$('.cartao', grade)

  // ---------- ritmo da grade: a única conta de quem divide a fila com quem (o CSS só lê data-par) ----------
  // As filas vão em pares (7+5, 6+6, 5+7) e a sétima peça fica sozinha. Quem divide a fila com um cartão de proporção
  // própria acompanha; se os dois têm o campo, vale o do primeiro.
  const ritmo = visiveis => visiveis.forEach((li, k) => {
    const p = k % 7, par = p < 6 && visiveis[k + (p % 2 ? -1 : 1)]
    const manda = par && (p % 2 || !li.dataset.proporcao) && par.dataset.proporcao
    manda ? li.dataset.par = manda : delete li.dataset.par
  })
  ritmo(itens)

  // ---------- filtros e visão: ?cliente=&tipo=&ano=&vista= (dá para compartilhar, e o voltar do navegador desfaz) ----------
  const form = $('[data-filtros]')
  if (form) {
    const conta = $('[data-conta]'), vazio = $('[data-vazio]'), limpas = $$('[data-limpa]'), tipos = $$('[data-tipo]', form), vistas = $$('[data-vista]', form)
    const validos = { cliente: [...form.cliente.options].map(o => o.value), tipo: tipos.map(b => b.dataset.tipo), ano: form.ano ? [...form.ano.options].map(o => o.value) : [''], vista: ['', 'lista'] }
    const le = () => {  // valor que não existe na lista é ignorado
      const p = new URLSearchParams(location.search), f = {}
      for (const k in validos) f[k] = validos[k].includes(p.get(k)) ? p.get(k) : ''
      return f
    }
    const endereco = f => {
      const u = new URL(location.href)
      for (const k in f) f[k] ? u.searchParams.set(k, f[k]) : u.searchParams.delete(k)
      return u
    }
    // a visão escolhida fica lembrada neste navegador; o endereço manda quando traz a visão
    const lembra = v => { try { return v === undefined ? localStorage.getItem('tridente-vista') : localStorage.setItem('tridente-vista', v) } catch { return null } }
    let f = le()
    if (!f.vista && lembra() === 'lista') { f.vista = 'lista'; history.replaceState(null, '', endereco(f)) }
    const pinta = () => {
      const filtrado = !!(f.cliente || f.tipo || f.ano)
      for (const li of itens) {
        const d = li.dataset
        li.hidden = !((!f.cliente || d.cliente === f.cliente) && (!f.tipo || d.tipos.split(' ').includes(f.tipo)) && (!f.ano || d.ano === f.ano))
      }
      const v = itens.filter(li => !li.hidden), n = v.length
      v.forEach((li, k) => {
        li.style.setProperty('--k', Math.min(k, 8))
        if (filtrado) $('img', li).sizes = '100vw'  // o cartão pode ter crescido: o navegador escolhe de novo o arquivo da capa
      })
      ritmo(v)
      for (const b of tipos) {
        b.setAttribute('aria-pressed', b.dataset.tipo === f.tipo)
        if (b.dataset.tipo === f.tipo) b.parentNode.scrollLeft = b.offsetLeft - b.parentNode.offsetLeft - 20  // na fita do celular, a categoria ativa fica à vista
      }
      for (const b of vistas) b.setAttribute('aria-pressed', b.dataset.vista === f.vista)
      grade.classList.toggle('grade--lista', f.vista === 'lista')
      form.cliente.value = f.cliente
      if (form.ano) form.ano.value = f.ano
      conta.textContent = n === 1 ? '1 trabalho' : n + ' trabalhos'
      vazio.hidden = n > 0
      limpas.forEach(b => { if (form.contains(b)) b.hidden = !filtrado })
    }
    const muda = novo => {
      f = { ...f, ...novo }
      history.pushState(null, '', endereco(f))
      pinta()
      grade.classList.remove('trocou'); void grade.offsetWidth; grade.classList.add('trocou')
    }
    $$('[data-so-js]', form).forEach(el => { el.hidden = false })
    form.addEventListener('submit', e => e.preventDefault())
    tipos.forEach(b => b.addEventListener('click', () => muda({ tipo: b.dataset.tipo })))
    vistas.forEach(b => b.addEventListener('click', () => { lembra(b.dataset.vista || 'grade'); muda({ vista: b.dataset.vista }) }))
    form.addEventListener('change', e => { if (e.target.name) muda({ [e.target.name]: e.target.value }) })
    limpas.forEach(b => b.addEventListener('click', () => {
      muda({ cliente: '', tipo: '', ano: '' })
      if (!form.contains(b)) tipos[0]?.focus()  // o botão do aviso some junto com ele: o foco volta aos filtros
    }))
    addEventListener('popstate', () => { f = le(); pinta() })
    pinta()
  }

  // ---------- trecho do filme: no hover (mouse) ou quando o cartão cruza o meio da tela (toque) ----------
  if (!reduz && !economia) {
    // Tarja preta gravada no filme: lê um quadro pequeno, acha a área útil e aproxima o vídeo até ela cobrir a moldura
    // (--util, usado em trabalhos.css). Só conta como tarja a faixa que é preta em todas as leituras.
    const tela = document.createElement('canvas'), pincel = tela.getContext('2d', { willReadFrequently: true })
    const W = tela.width = 64, H = tela.height = 36
    const semTarja = v => {
      if (!pincel || !v.videoWidth || v.lidas > 3 || v.currentTime - (v.lida ?? -1) < .5) return
      v.lida = v.currentTime
      v.lidas = (v.lidas || 0) + 1
      try { pincel.drawImage(v, 0, 0, W, H) } catch { return }
      const d = pincel.getImageData(0, 0, W, H).data
      const claro = (x, y) => d[(y * W + x) * 4] + d[(y * W + x) * 4 + 1] + d[(y * W + x) * 4 + 2] > 72
      const linha = y => { for (let x = 0; x < W; x++) if (claro(x, y)) return true }
      const coluna = x => { for (let y = 0; y < H; y++) if (claro(x, y)) return true }
      // quantas linhas (ou colunas) pretas a partir de cada borda; passou de um quarto, é cena escura, não tarja
      const faixa = (ve, total) => { let n = 0; while (n <= total / 4 && !ve(n)) n++; return n > total / 4 ? 0 : n }
      const agora = [faixa(linha, H), faixa(y => linha(H - 1 - y), H), faixa(coluna, W), faixa(x => coluna(W - 1 - x), W)]
      const u = v.util = v.util ? v.util.map((n, i) => Math.min(n, agora[i])) : agora
      const m = v.parentNode.getBoundingClientRect()
      const cobre = (lw, lh) => Math.max(m.width / lw, m.height / lh)
      const util = cobre(v.videoWidth * (1 - (u[2] + u[3]) / W), v.videoHeight * (1 - (u[0] + u[1]) / H)) / cobre(v.videoWidth, v.videoHeight)
      v.style.setProperty('--util', Math.max(1, util).toFixed(3))
    }
    const liga = v => {
      if (!v.src) {
        v.src = v.dataset.previa
        v.addEventListener('playing', () => { semTarja(v); v.classList.add('toca') })
        v.addEventListener('timeupdate', () => semTarja(v))
        v.addEventListener('pause', () => v.classList.remove('toca'))  // parado, volta a capa
        v.addEventListener('error', () => v.remove(), { once: true })
      }
      toca(v)
    }
    if (matchMedia('(hover: hover)').matches) {
      for (const li of itens) {
        const v = $('video', li), m = $('.cartao__midia', li)
        li.addEventListener('pointermove', e => {  // a capa responde à posição do mouse dentro da moldura
          const r = m.getBoundingClientRect()
          const dentro = n => Math.max(-1, Math.min(1, n * 2 - 1)).toFixed(2)
          m.style.setProperty('--mx', dentro((e.clientX - r.left) / r.width))
          m.style.setProperty('--my', dentro((e.clientY - r.top) / r.height))
        })
        if (!v) continue
        li.addEventListener('pointerenter', () => liga(v)); li.addEventListener('focusin', () => liga(v))
        li.addEventListener('pointerleave', () => v.pause()); li.addEventListener('focusout', () => v.pause())
      }
    } else {
      // no toque a lista fica só com as miniaturas: vários filmes pequenos tocando juntos só gastam dados
      const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && !grade.classList.contains('grade--lista') ? liga(e.target) : e.target.pause()), { rootMargin: '-30% 0px -30% 0px' })
      $$('video[data-previa]', grade).forEach(v => io.observe(v))
    }
  }
})()
