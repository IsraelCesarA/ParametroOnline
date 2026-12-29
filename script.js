// ============================================================
// FUNÇÕES AUXILIARES
// ============================================================

function parseHM(s) {
    if (!s) return null;

    const partes = String(s).trim().split(':');

    if (partes.length < 2) return null;

    const hh = Number(partes[0]);
    const mm = Number(partes[1]);

    if (isNaN(hh) || isNaN(mm)) return null;

    return hh * 60 + mm;
}


function fmtHM(minutos) {
    if (minutos === null || isNaN(minutos)) return '';

    const total =
        ((Math.round(minutos) % (24 * 60)) + (24 * 60)) %
        (24 * 60);

    const hh = String(Math.floor(total / 60)).padStart(2, '0');
    const mm = String(total % 60).padStart(2, '0');

    return `${hh}:${mm}`;
}


// ============================================================
// LIMPAR CAMPOS DE RESULTADO
// ============================================================

function clearFields() {

    const tempoViagem = document.getElementById('tempo-viagem');
    const horaFinal = document.getElementById('hora-final');

    if (tempoViagem) {
        tempoViagem.innerText = '...';
    }

    if (horaFinal) {
        horaFinal.value = '';
    }

    document
        .querySelectorAll('.sub-category input')
        .forEach(input => {
            input.value = '';
        });
}


// ============================================================
// LIMPAR CAMPOS DE ENTRADA
// ============================================================

function clearInputFields() {

    linhaInput.value = '';

    tabelaSelect.value = '';

    horaInicialSelect.value = '';

    tabelaSelect.disabled = true;

    horaInicialSelect.disabled = true;


    while (tabelaSelect.options.length > 1) {
        tabelaSelect.remove(1);
    }


    while (horaInicialSelect.options.length > 1) {
        horaInicialSelect.remove(1);
    }


    dadosDaAPI = null;

    linhaAtual = '';

    renderizarIntervalosPassagem2para1(null);
}


// ============================================================
// BUSCAR PROGRAMAÇÃO NA API
// ============================================================

async function fetchHorariosFromAPI(linha) {

    const url = `https://info-bus-fortaleza.vercel.app/api/programacao/${encodeURIComponent(linha)}`;

    console.log('Consultando API:');
    console.log(url);


    try {

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            },
            cache: 'no-cache'
        });


        console.log('Status da API:', response.status);


        if (!response.ok) {

            throw new Error(
                `HTTP ${response.status} - ${response.statusText}`
            );
        }


        const dados = await response.json();

        console.log('Dados recebidos da API:', dados);


        return dados;

    } catch (error) {

        console.error(
            'Erro ao buscar dados na API:',
            error
        );


        alert(
            'Não foi possível consultar a API.\n\n' +
            'Erro: ' + error.message
        );


        return null;
    }
}


// ============================================================
// OBTER LISTA DE TABELAS
// ============================================================

function obterTabelas(dados) {

    if (!dados) {
        return [];
    }


    if (
        dados.quadro &&
        Array.isArray(dados.quadro.tabelas)
    ) {

        return dados.quadro.tabelas;
    }


    if (
        Array.isArray(dados.tabelas)
    ) {

        return dados.tabelas;
    }


    if (
        Array.isArray(dados)
    ) {

        return dados;
    }


    return [];
}


// ============================================================
// EXTRAIR HORÁRIO HH:MM DE UMA DATA/HORA
// ============================================================

function extrairHora(valor) {

    if (!valor) {
        return '';
    }


    const texto = String(valor).trim();


    if (texto.includes('T')) {

        const depoisDoT = texto.split('T')[1];

        if (depoisDoT) {

            return depoisDoT
                .substring(0, 5);
        }
    }


    if (/^\d{2}:\d{2}/.test(texto)) {

        return texto.substring(0, 5);
    }


    return texto;
}


// ============================================================
// ENCONTRAR HORA FINAL
// ============================================================

function findHoraFinal(
    dadosDaAPI,
    tabelaProcurada,
    horaInicialProcurada
) {

    if (!dadosDaAPI) {
        return null;
    }


    const tabelas = obterTabelas(dadosDaAPI);


    if (!tabelas.length) {

        console.warn(
            'Nenhuma tabela encontrada na resposta da API.'
        );

        return null;
    }


    const numeroTabelaInput =
        String(tabelaProcurada)
            .trim()
            .toUpperCase();


    for (const tabela of tabelas) {

        const numeroTabelaApi =
            String(tabela.numero ?? '')
                .trim()
                .toUpperCase();


        if (numeroTabelaApi !== numeroTabelaInput) {
            continue;
        }


        if (!Array.isArray(tabela.trechos)) {
            continue;
        }


        for (const trecho of tabela.trechos) {

            if (
                !trecho.inicio ||
                !trecho.fim
            ) {
                continue;
            }


            const horaInicial =
                extrairHora(
                    trecho.inicio.horario
                );


            if (
                horaInicial ===
                horaInicialProcurada
            ) {

                return extrairHora(
                    trecho.fim.horario
                );
            }
        }
    }


    return null;
}


// ============================================================
// INTERVALOS: PASSAGEM 2 (INÍCIO) -> PASSAGEM 1 (FIM / SAÍDA)
// ============================================================

function normalizarHoraDigitada(valor) {
    if (!valor) return null;
    const limpo = String(valor).trim();

    const matchDoisPontos = limpo.match(/^(\d{1,2}):(\d{1,2})$/);
    if (matchDoisPontos) {
        const hh = Number(matchDoisPontos[1]);
        const mm = Number(matchDoisPontos[2]);
        if (hh >= 0 && hh <= 29 && mm >= 0 && mm <= 59) {
            return hh * 60 + mm;
        }
        return null;
    }

    const matchQuatroDigitos = limpo.match(/^(\d{2})(\d{2})$/);
    if (matchQuatroDigitos) {
        const hh = Number(matchQuatroDigitos[1]);
        const mm = Number(matchQuatroDigitos[2]);
        if (hh >= 0 && hh <= 29 && mm >= 0 && mm <= 59) {
            return hh * 60 + mm;
        }
    }

    return null;
}

function calcularDiferencaMinutos(horaInicioStr, horaFimStr) {
    const iniMin = parseHM(horaInicioStr);
    const fimMin = parseHM(horaFimStr);

    if (iniMin === null || fimMin === null) return null;

    let diff = fimMin - iniMin;
    if (diff < 0) {
        diff += 24 * 60;
    }
    return diff;
}

function extrairParesIntervalo2para1(tabelaEncontrada) {
    if (!tabelaEncontrada || !Array.isArray(tabelaEncontrada.trechos)) {
        return [];
    }

    const pontos = [];
    for (const trecho of tabelaEncontrada.trechos) {
        if (trecho.inicio && typeof trecho.inicio === 'object') {
            pontos.push(trecho.inicio);
        }
        if (trecho.fim && typeof trecho.fim === 'object') {
            pontos.push(trecho.fim);
        }
    }

    const pares = [];
    for (let i = 0; i < pontos.length; i++) {
        const pontoAtual = pontos[i];
        if (Number(pontoAtual.codigoPassagem) === 2) {
            let proximoTipo1 = null;
            for (let j = i + 1; j < pontos.length; j++) {
                if (Number(pontos[j].codigoPassagem) === 1) {
                    proximoTipo1 = pontos[j];
                    break;
                }
            }

            if (proximoTipo1) {
                const horaInicioInt = extrairHora(pontoAtual.horario);
                const horaSaidaPrev = extrairHora(proximoTipo1.horario);
                const intervaloMin = calcularDiferencaMinutos(horaInicioInt, horaSaidaPrev);

                const posto =
                    pontoAtual.postoControle ||
                    proximoTipo1.postoControle ||
                    'Posto de Controle';

                pares.push({
                    posto: String(posto).trim(),
                    inicioIntervalo: horaInicioInt,
                    saidaPrevista: horaSaidaPrev,
                    intervaloMin
                });
            }
        }
    }

    return pares;
}

function formatarTempoRestanteChegada(saidaPrevistaStr, chegadaManualStr) {
    const saidaMin = parseHM(saidaPrevistaStr);
    const chegadaMin = normalizarHoraDigitada(chegadaManualStr);

    if (saidaMin === null || chegadaMin === null) {
        return {
            texto: '...',
            classe: 'tempo-restante-badge'
        };
    }

    let diff = saidaMin - chegadaMin;
    if (diff < -720) {
        diff += 24 * 60;
    } else if (diff > 720) {
        diff -= 24 * 60;
    }

    const absMin = Math.abs(diff);
    const hh = String(Math.floor(absMin / 60)).padStart(2, '0');
    const mm = String(absMin % 60).padStart(2, '0');

    if (diff > 0) {
        return {
            texto: `${diff} min (${hh}:${mm} restantes)`,
            classe: `tempo-restante-badge ${diff <= 5 ? 'tempo-restante-alerta' : 'tempo-restante-ok'}`
        };
    }

    if (diff === 0) {
        return {
            texto: '0 min (na saída)',
            classe: 'tempo-restante-badge tempo-restante-alerta'
        };
    }

    return {
        texto: `-${absMin} min (-${hh}:${mm} atrasado)`,
        classe: 'tempo-restante-badge tempo-restante-vencido'
    };
}

function calcularSaidaMaisChegadaManual(saidaPrevistaStr, chegadaManualStr) {
    const saidaMin = parseHM(saidaPrevistaStr);
    const chegadaMin = normalizarHoraDigitada(chegadaManualStr);

    if (saidaMin === null || chegadaMin === null) {
        return '--:--';
    }

    return fmtHM(saidaMin + chegadaMin);
}

function renderizarIntervalosPassagem2para1(tabelaEncontrada) {
    const tbody = document.getElementById('tbody-intervalos-tipo4');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (!tabelaEncontrada || !Array.isArray(tabelaEncontrada.trechos)) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="intervalos-vazio">
                    Aguardando seleção de linha e tabela...
                </td>
            </tr>
        `;
        return;
    }

    const pares = extrairParesIntervalo2para1(tabelaEncontrada);

    if (!pares.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="intervalos-vazio">
                    Nenhum par de passagem 2 (início) até passagem 1 (saída) encontrado nesta tabela.
                </td>
            </tr>
        `;
        return;
    }

    pares.forEach((item, idx) => {
        const intervaloTexto =
            item.intervaloMin !== null ? `${item.intervaloMin} min` : '--';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${item.posto}</td>
            <td class="coluna-destaque">${item.inicioIntervalo || '--:--'}</td>
            <td>${item.saidaPrevista || '--:--'}</td>
            <td><strong>${intervaloTexto}</strong></td>
            <td>
                <input
                    type="text"
                    class="input-hora-manual"
                    placeholder="HH:MM"
                    maxlength="5"
                    aria-label="Chegada preenchida manualmente no intervalo ${idx + 1}"
                />
            </td>
            <td>
                <span class="tempo-restante-badge">...</span>
            </td>
            <td><strong class="saida-mais-chegada">--:--</strong></td>
        `;

        const inputChegada = tr.querySelector('.input-hora-manual');
        const badgeRestante = tr.querySelector('.tempo-restante-badge');
        const saidaMaisChegadaEl = tr.querySelector('.saida-mais-chegada');

        function atualizarCalculosLinha() {
            const res = formatarTempoRestanteChegada(item.saidaPrevista, inputChegada.value);
            badgeRestante.textContent = res.texto;
            badgeRestante.className = res.classe;
            saidaMaisChegadaEl.textContent = calcularSaidaMaisChegadaManual(
                item.saidaPrevista,
                inputChegada.value
            );
        }

        inputChegada.addEventListener('input', atualizarCalculosLinha);

        inputChegada.addEventListener('blur', () => {
            const min = normalizarHoraDigitada(inputChegada.value);
            if (min !== null) {
                inputChegada.value = fmtHM(min);
            }
            atualizarCalculosLinha();
        });

        tbody.appendChild(tr);
    });
}


// ============================================================
// ELEMENTOS HTML
// ============================================================

const linhaInput =
    document.getElementById('linha');

const calcularButton =
    document.getElementById('calcular');

const limparButton =
    document.getElementById('limpar');

const tabelaSelect =
    document.getElementById('tabela-select');

const horaInicialSelect =
    document.getElementById('hora-inicial-select');


// ============================================================
// VARIÁVEIS GLOBAIS
// ============================================================

let dadosDaAPI = null;

let linhaAtual = '';


// ============================================================
// VERIFICAR ELEMENTOS
// ============================================================

if (
    !linhaInput ||
    !calcularButton ||
    !limparButton ||
    !tabelaSelect ||
    !horaInicialSelect
) {

    console.error(
        'Erro: um ou mais elementos HTML não foram encontrados.'
    );

}


// ============================================================
// CARREGAR TABELAS
// ============================================================

async function carregarTabelas() {

    const linha =
        linhaInput.value.trim();


    if (
        !linha ||
        isNaN(Number(linha))
    ) {

        return;
    }


    if (linha === linhaAtual) {
        return;
    }


    linhaAtual = linha;


    tabelaSelect.innerHTML =
        '<option value="">Carregando...</option>';

    tabelaSelect.disabled = true;


    horaInicialSelect.innerHTML =
        '<option value=""></option>';

    horaInicialSelect.disabled = true;

    renderizarIntervalosPassagem2para1(null);


    const programacao =
        await fetchHorariosFromAPI(linha);


    dadosDaAPI = programacao;


    tabelaSelect.innerHTML =
        '<option value=""></option>';


    if (!programacao) {

        tabelaSelect.innerHTML =
            '<option value="">Erro ao consultar API</option>';

        linhaAtual = '';

        return;
    }


    const tabelas =
        obterTabelas(programacao);


    console.log(
        'Quantidade de tabelas:',
        tabelas.length
    );


    if (!tabelas.length) {

        tabelaSelect.innerHTML =
            '<option value="">Sem tabelas</option>';

        return;
    }


    const tabelasOrdenadas =
        [...tabelas].sort((a, b) => {

            const numeroA =
                Number(a.numero);

            const numeroB =
                Number(b.numero);


            if (
                !isNaN(numeroA) &&
                !isNaN(numeroB)
            ) {

                return numeroA - numeroB;
            }


            return String(a.numero)
                .localeCompare(
                    String(b.numero),
                    undefined,
                    {
                        numeric: true
                    }
                );
        });


    for (
        const tabela of tabelasOrdenadas
    ) {

        if (
            tabela.numero === undefined ||
            tabela.numero === null
        ) {
            continue;
        }


        const option =
            document.createElement('option');


        option.value =
            String(tabela.numero);


        option.textContent =
            String(tabela.numero);


        tabelaSelect.appendChild(option);
    }


    tabelaSelect.disabled = false;
}


// ============================================================
// ENTER NO CAMPO LINHA
// ============================================================

linhaInput.addEventListener(
    'keydown',
    async (e) => {

        if (e.key === 'Enter') {

            e.preventDefault();

            await carregarTabelas();

            if (!tabelaSelect.disabled) {
                tabelaSelect.focus();
            }
        }
    }
);


// ============================================================
// QUANDO SAI DO CAMPO LINHA
// ============================================================

linhaInput.addEventListener(
    'blur',
    async () => {

        await carregarTabelas();
    }
);


// ============================================================
// SELECIONAR TABELA
// ============================================================

tabelaSelect.addEventListener(
    'change',
    (e) => {

        const tabelaSelecionada =
            e.target.value;


        horaInicialSelect.innerHTML =
            '<option value=""></option>';


        horaInicialSelect.disabled = true;


        if (
            !tabelaSelecionada ||
            !dadosDaAPI
        ) {

            renderizarIntervalosPassagem2para1(null);
            return;
        }


        const tabelas =
            obterTabelas(dadosDaAPI);


        const tabelaEncontrada =
            tabelas.find(
                t =>
                    String(t.numero) ===
                    String(tabelaSelecionada)
            );


        renderizarIntervalosPassagem2para1(tabelaEncontrada);


        if (
            !tabelaEncontrada ||
            !Array.isArray(tabelaEncontrada.trechos)
        ) {

            console.warn(
                'Tabela não encontrada:',
                tabelaSelecionada
            );

            return;
        }


        const horarios = [];


        for (
            const trecho
            of tabelaEncontrada.trechos
        ) {

            if (
                !trecho.inicio
            ) {
                continue;
            }


            const horaStr =
                extrairHora(
                    trecho.inicio.horario
                );


            if (!horaStr) {
                continue;
            }


            let nomePosto = '';


            if (
                trecho.inicio.postoControle !==
                undefined &&
                trecho.inicio.postoControle !==
                null
            ) {

                nomePosto =
                    String(
                        trecho.inicio.postoControle
                    ).trim();
            }


            horarios.push({
                hora: horaStr,
                posto: nomePosto
            });
        }


        horarios.sort(
            (a, b) =>
                parseHM(a.hora) -
                parseHM(b.hora)
        );


        const horariosUnicos = [];


        const usados =
            new Set();


        for (
            const item
            of horarios
        ) {

            const chave =
                `${item.hora}|${item.posto}`;


            if (usados.has(chave)) {
                continue;
            }


            usados.add(chave);

            horariosUnicos.push(item);
        }


        for (
            const item
            of horariosUnicos
        ) {

            const option =
                document.createElement('option');


            option.value =
                item.hora;


            option.textContent =
                item.posto
                    ? `${item.hora} (${item.posto})`
            