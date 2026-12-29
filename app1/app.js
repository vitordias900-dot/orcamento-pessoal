const categorias = {
    '1': 'Alimentação',
    '2': 'Esporte',
    '3': 'Lazer',
    '4': 'Cartão',
    '5': 'Combustível'
}

class Despesa {
    constructor(data, tipo, descricao, valor) {
        this.data = data
        this.tipo = tipo
        this.descricao = descricao
        this.valor = valor
    }

    validarDados() {
        const camposPreenchidos = this.data && this.tipo && this.descricao.trim() && this.valor !== ''
        const valorNumerico = Number(this.valor)
        return Boolean(camposPreenchidos) && Number.isFinite(valorNumerico) && valorNumerico > 0
    }
}

class Bd {
    constructor() {
        if (localStorage.getItem('id') === null) {
            localStorage.setItem('id', '0')
        }
    }

    recuperarTodosRegistros() {
        const despesas = []
        const ultimoId = Number(localStorage.getItem('id')) || 0

        for (let id = 1; id <= ultimoId; id++) {
            const registro = localStorage.getItem(id)
            if (registro === null) continue

            const despesa = JSON.parse(registro)
            despesa.id = id
            despesas.push(despesa)
        }

        return despesas
    }

    gravar(despesa) {
        const id = (Number(localStorage.getItem('id')) || 0) + 1
        localStorage.setItem(id, JSON.stringify(despesa))
        localStorage.setItem('id', String(id))
    }

    atualizar(id, despesa) {
        localStorage.setItem(id, JSON.stringify(despesa))
    }

    pesquisar(filtros) {
        return this.recuperarTodosRegistros().filter(despesa => {
            const descricao = despesa.descricao.toLocaleLowerCase('pt-BR')
            const termo = filtros.descricao.trim().toLocaleLowerCase('pt-BR')

            return (!filtros.data || despesa.data === filtros.data) &&
                (!filtros.tipo || despesa.tipo === filtros.tipo) &&
                (!termo || descricao.includes(termo)) &&
                (filtros.valor === '' || Number(despesa.valor) === Number(filtros.valor))
        })
    }

    remover(id) {
        localStorage.removeItem(id)
    }
}

const bd = new Bd()

function formatarMoeda(valor) {
    return Number(valor).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    })
}

function formatarData(data) {
    return data.split('-').reverse().join('/')
}

function mostrarModal(titulo, mensagem, sucesso) {
    document.getElementById('modal_titulo').textContent = titulo
    document.getElementById('modal_titulo_div').className = `modal-header text-${sucesso ? 'success' : 'danger'}`
    document.getElementById('modal_conteudo').textContent = mensagem
    document.getElementById('modal_btn').textContent = sucesso ? 'Ok' : 'Voltar'
    document.getElementById('modal_btn').className = `btn btn-${sucesso ? 'success' : 'danger'}`
    $('#modalRegistraDespesa').modal('show')
}

function obterDespesaDoFormulario() {
    return new Despesa(
        document.getElementById('data').value,
        document.getElementById('tipo').value,
        document.getElementById('descricao').value,
        document.getElementById('valor').value
    )
}

function iniciarFormulario() {
    const id = new URLSearchParams(window.location.search).get('id')
    if (!id) return

    const despesa = bd.recuperarTodosRegistros().find(item => String(item.id) === id)
    if (!despesa) return

    document.getElementById('data').value = despesa.data
    document.getElementById('tipo').value = despesa.tipo
    document.getElementById('descricao').value = despesa.descricao
    document.getElementById('valor').value = despesa.valor
    document.querySelector('.card-header h5').textContent = 'Editar despesa'
    document.getElementById('botaoSalvar').innerHTML = '<i class="fas fa-save mr-2"></i>Salvar alterações'
}

function cadastrarDespesa() {
    const despesa = obterDespesaDoFormulario()
    if (!despesa.validarDados()) {
        mostrarModal('Dados inválidos', 'Preencha todos os campos e informe um valor maior que zero.', false)
        return
    }

    const id = new URLSearchParams(window.location.search).get('id')
    if (id) {
        bd.atualizar(id, despesa)
        mostrarModal('Despesa atualizada', 'As alterações foram salvas com sucesso.', true)
    } else {
        bd.gravar(despesa)
        mostrarModal('Registro inserido com sucesso', 'Despesa cadastrada com sucesso!', true)
        document.getElementById('data').value = ''
        document.getElementById('tipo').value = ''
        document.getElementById('descricao').value = ''
        document.getElementById('valor').value = ''
    }
}

function criarBotao(texto, classe, icone, acao, titulo) {
    const botao = document.createElement('button')
    botao.type = 'button'
    botao.className = `btn ${classe} btn-sm mr-1`
    botao.title = titulo
    botao.innerHTML = `<i class="fas ${icone}"></i><span class="sr-only">${texto}</span>`
    botao.addEventListener('click', acao)
    return botao
}

function carregaListaDespesas(despesas) {
    if (!despesas) despesas = bd.recuperarTodosRegistros()

    const total = despesas.reduce((soma, despesa) => soma + Number(despesa.valor), 0)
    document.getElementById('totalDespesas').textContent = formatarMoeda(total)

    const lista = document.getElementById('listaDespesas')
    lista.innerHTML = ''

    if (despesas.length === 0) {
        const linha = lista.insertRow()
        const celula = linha.insertCell()
        celula.colSpan = 5
        celula.className = 'text-center text-muted py-4'
        celula.textContent = bd.recuperarTodosRegistros().length === 0
            ? 'Ainda não há despesas cadastradas.'
            : 'Nenhuma despesa corresponde aos filtros.'
        return
    }

    despesas.forEach(despesa => {
        const linha = lista.insertRow()
        linha.insertCell().textContent = formatarData(despesa.data)
        linha.insertCell().textContent = categorias[despesa.tipo] || despesa.tipo
        linha.insertCell().textContent = despesa.descricao
        linha.insertCell().textContent = formatarMoeda(despesa.valor)

        const acoes = linha.insertCell()
        acoes.className = 'text-center'
        acoes.appendChild(criarBotao('Editar', 'btn-primary', 'fa-edit', () => {
            window.location.href = `index.html?id=${despesa.id}`
        }, 'Editar despesa'))
        acoes.appendChild(criarBotao('Excluir', 'btn-danger', 'fa-times', () => {
            const confirmar = window.confirm(`Deseja realmente excluir a despesa "${despesa.descricao}" de ${formatarMoeda(despesa.valor)}?`)
            if (!confirmar) return
            bd.remover(despesa.id)
            pesquisarDespesa()
        }, 'Excluir despesa'))
    })
}

function pesquisarDespesa() {
    const filtros = obterDespesaDoFormulario()
    carregaListaDespesas(bd.pesquisar(filtros))
}

if (document.getElementById('listaDespesas')) {
    carregaListaDespesas()
}

if (document.getElementById('botaoSalvar')) {
    iniciarFormulario()
}
