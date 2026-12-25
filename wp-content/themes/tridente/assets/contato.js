// Formulários de contato (novos negócios e trabalhe conosco). Rota, fichas e respostas: cabeçalho de tridente-core/inc/contato.php.
// Sem dependências. Os textos de erro e de sucesso estão no HTML (page-contato.php): aqui só o comportamento.
(() => {
  const forms = [...document.querySelectorAll('form[data-tridente-contato]')]
  if (!forms.length) return
  const rota = forms[0].action

  // Fichas (nonce + carimbo de tempo) buscadas na hora: funcionam mesmo com a página em cache.
  // Junto delas a rota pode dizer, em "campos", o que já recebe com nome próprio (cargo, portfolio, aceite).
  let proprios = []
  const fichas = () => fetch(rota, { headers: { Accept: 'application/json' } }).then(r => r.json())
    .then(f => { proprios = f.campos || []; forms.forEach(form => Object.keys(f).forEach(n => { if (form.elements[n]) form.elements[n].value = f[n] })) })
    .catch(() => {})  // sem fichas o envio volta 403 e o aviso de erro aparece ali
  if (!window.TRIDENTE_PREVIA) fichas()  // na cópia estática de aprovação não há servidor por trás

  forms.forEach(form => {
    form.noValidate = true  // a validação é a daqui: a mensagem fica ao lado do campo e o foco vai para o primeiro erro
    const aviso = form.querySelector('[data-contato-aviso]'), ok = form.querySelector('[data-contato-ok]')
    const botao = form.querySelector('[type=submit]'), rotulo = form.querySelector('[data-contato-rotulo]')
    const campos = [...form.elements].filter(c => c.dataset.erro)
    const marca = (c, erro) => { c.setAttribute('aria-invalid', !!erro); document.getElementById(c.id + '-erro').textContent = erro || '' }
    const falta = c => !c.checkValidity() || (c.required && !c.value.trim())
    const acusa = errados => { aviso.textContent = form.dataset.erroCampos; errados[0].focus() }
    campos.forEach(c => c.addEventListener(c.type === 'checkbox' ? 'change' : 'input', () => { if (c.getAttribute('aria-invalid') === 'true' && !falta(c)) marca(c, '') }))

    form.addEventListener('submit', e => {
      e.preventDefault()
      if (form.getAttribute('aria-busy')) return
      const errados = campos.filter(c => { const erro = falta(c); marca(c, erro && c.dataset.erro); return erro })
      if (errados.length) return acusa(errados)
      aviso.textContent = ''
      if (window.TRIDENTE_PREVIA) return void (aviso.textContent = 'Prévia de aprovação: o envio está desligado aqui. No site publicado, a mensagem chega à agência.')
      const dados = new FormData(form)
      // cargo, portfolio e aceite vão sempre com nome próprio. Enquanto a rota não disser que os recebe, cargo e link
      // seguem também no corpo da mensagem; o formulário sem campo de mensagem (portfólio) manda o link como mensagem.
      const extras = campos.filter(c => c.dataset.junta && c.value.trim() && !(proprios.includes(c.name) && form.elements.mensagem)).map(c => c.dataset.junta + ': ' + c.value.trim())
      if (extras.length) dados.set('mensagem', extras.concat(dados.get('mensagem') ? ['', dados.get('mensagem')] : []).join('\n'))
      form.setAttribute('aria-busy', 'true'); botao.setAttribute('aria-disabled', 'true'); rotulo.textContent = 'Enviando…'

      fetch(rota, { method: 'POST', body: dados, headers: { Accept: 'application/json' } })
        .then(r => r.status < 500 ? r.json() : Promise.reject())
        .then(d => {
          if (d.ok) {
            form.reset(); form.classList.add('enviado'); ok.hidden = false; ok.focus()
            fichas()  // o reset limpou as fichas: busca novas para um próximo envio
          } else if (d.codigo === 'validacao') {
            const errados = campos.filter(c => { const erro = d.campos[c.name]; if (erro) marca(c, erro); return erro })
            errados.length ? acusa(errados) : aviso.textContent = d.mensagem
          } else {
            aviso.textContent = d.mensagem || form.dataset.erroEnvio  // sessão vencida, envio rápido demais, limite por hora
            if (d.codigo === 'sessao_expirada') fichas()
          }
        })
        .catch(() => { aviso.textContent = form.dataset.erroEnvio })
        .then(() => { form.removeAttribute('aria-busy'); botao.removeAttribute('aria-disabled'); rotulo.textContent = 'Enviar' })
    })
  })
})()
