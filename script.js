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
                    : item.hora;


            horaInicialSelect.appendChild(option);
        }


        if (
            horariosUnicos.length > 0
        ) {

            horaInicialSelect.disabled = false;
        }
    }
);


// ============================================================
// BOTÃO CALCULAR
// ============================================================

calcularButton.addEventListener(
    'click',
    () => {

        clearFields();


        const linha =
            linhaInput.value.trim();


        const tabela =
            tabelaSelect.value;


        const horaInicialInputVal =
            horaInicialSelect.value;


        if (
            !linha ||
            !tabela ||
            !horaInicialInputVal
        ) {

            alert(
                'Por favor, preencha a Linha, Tabela e Hora Inicial.'
            );

            return;
        }


        if (!dadosDaAPI) {

            alert(
                'Os dados da API não foram carregados. Consulte a linha novamente.'
            );

            return;
        }


        const horaFinal =
            findHoraFinal(
                dadosDaAPI,
                tabela,
                horaInicialInputVal
            );


        if (!horaFinal) {

            alert(
                'Horário correspondente não encontrado para a Linha, Tabela e Hora Inicial informadas. Verifique os dados.'
            );

            return;
        }


        const horaInicial =
            parseHM(
                horaInicialInputVal
            );


        const horaFinalMin =
            parseHM(horaFinal);


        if (
            horaInicial === null ||
            horaFinalMin === null
        ) {

            alert(
                'Não foi possível interpretar os horários.'
            );

            return;
        }


        let tempoViagem =
            horaFinalMin -
            horaInicial;


        if (tempoViagem < 0) {

            tempoViagem +=
                24 * 60;
        }


        const campoHoraFinal =
            document.getElementById(
                'hora-final'
            );


        const campoTempoViagem =
            document.getElementById(
                'tempo-viagem'
            );


        if (campoHoraFinal) {
            campoHoraFinal.value =
                horaFinal;
        }


        if (campoTempoViagem) {
            campoTempoViagem.innerText =
                tempoViagem;
        }


        let params = {};


        if (
            tempoViagem >= 0 &&
            tempoViagem <= 30
        ) {

            params = {
                adiantamento: 40,
                distorcao: 200,
                atraso25: 100,
                atraso100: 200
            };

        }

        else if (
            tempoViagem > 30 &&
            tempoViagem <= 60
        ) {

            params = {
                adiantamento: 28,
                distorcao: 200,
                atraso25: 80,
                atraso100: 200
            };

        }

        else if (
            tempoViagem > 60 &&
            tempoViagem <= 200
        ) {

            params = {
                adiantamento: 20,
                distorcao: 200,
                atraso25: 40,
                atraso100: 200
            };

        }

        else {

            alert(
                'Tempo de viagem fora do intervalo de 0 a 200 minutos.'
            );

            return;
        }


        const adiantamentoLimiteMin =
            Math.round(
                tempoViagem *
                (params.adiantamento / 100)
            );


        const distorcaoLimiteMin =
            Math.round(
                tempoViagem *
                (params.distorcao / 100)
            );


        const atraso25LimiteMin =
            Math.round(
                tempoViagem *
                (params.atraso25 / 100)
            );


        const atraso100LimiteMin =
            Math.round(
                tempoViagem *
                (params.atraso100 / 100)
            );


        const saidaAdiantamento =
            horaInicial -
            adiantamentoLimiteMin;


        const chegadaAdiantamento =
            horaFinalMin -
            adiantamentoLimiteMin;


        const saidaAdiantamentoDist =
            horaInicial -
            distorcaoLimiteMin;


        const chegadaAdiantamentoDist =
            horaFinalMin -
            distorcaoLimiteMin;


        const saidaAtraso25 =
            horaInicial +
            atraso25LimiteMin;


        const chegadaAtraso25 =
            horaFinalMin +
            atraso25LimiteMin;


        const saidaAtraso100 =
            horaInicial +
            atraso100LimiteMin;


        const chegadaAtraso100 =
            horaFinalMin +
            atraso100LimiteMin;


        document
            .querySelectorAll(
                '.sub-category input'
            )
            .forEach(input => {
                input.value = '';
            });


        function preencherCampo(
            id,
            valor
        ) {

            const campo =
                document.getElementById(id);


            if (campo) {
                campo.value =
                    fmtHM(valor);
            }
        }


        if (
            tempoViagem >= 0 &&
            tempoViagem <= 30
        ) {

            preencherCampo('saida-0-30-25', saidaAtraso25);
            preencherCampo('chegada-0-30-25', chegadaAtraso25);
            preencherCampo('saida-0-30-100', saidaAtraso100);
            preencherCampo('chegada-0-30-100', chegadaAtraso100);
            preencherCampo('saida-0-30-ad', saidaAdiantamento);
            preencherCampo('chegada-0-30-ad', chegadaAdiantamento);
            preencherCampo('saida-0-30-ad-dist', saidaAdiantamentoDist);
            preencherCampo('chegada-0-30-ad-dist', chegadaAdiantamentoDist);
        }

        else if (
            tempoViagem > 30 &&
            tempoViagem <= 60
        ) {

            preencherCampo('saida-31-60-25', saidaAtraso25);
            preencherCampo('chegada-31-60-25', chegadaAtraso25);
            preencherCampo('saida-31-60-100', saidaAtraso100);
            preencherCampo('chegada-31-60-100', chegadaAtraso100);
            preencherCampo('saida-31-60-ad', saidaAdiantamento);
            preencherCampo('chegada-31-60-ad', chegadaAdiantamento);
            preencherCampo('saida-31-60-ad-dist', saidaAdiantamentoDist);
            preencherCampo('chegada-31-60-ad-dist', chegadaAdiantamentoDist);
        }

        else if (
            tempoViagem > 60 &&
            tempoViagem <= 200
        ) {

            preencherCampo('saida-61-200-25', saidaAtraso25);
            preencherCampo('chegada-61-200-25', chegadaAtraso25);
            preencherCampo('saida-61-200-100', saidaAtraso100);
            preencherCampo('chegada-61-200-100', chegadaAtraso100);
            preencherCampo('saida-61-200-ad', saidaAdiantamento);
            preencherCampo('chegada-61-200-ad', chegadaAdiantamento);
            preencherCampo('saida-61-200-ad-dist', saidaAdiantamentoDist);
            preencherCampo('chegada-61-200-ad-dist', chegadaAdiantamentoDist);
        }
    }
);


// ============================================================
// BOTÃO LIMPAR
// ============================================================

limparButton.addEventListener(
    'click',
    () => {

        clearInputFields();

        clearFields();
    }
);


// ============================================================
// CENA NATALINA NAS LATERAIS (LUA, CHÃO NEVADO, CASA, BONECO E CRIANÇAS)
// ============================================================

(function iniciarCenaNatalinaLateral() {
    const canvas = document.getElementById('neve-lateral');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const maxContainerWidth = 1100;
    let width = 0;
    let height = 0;
    let flocos = [];
    let tempo = 0;

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    }

    function margensLaterais() {
        const margem = Math.max(0, (width - maxContainerWidth) / 2);
        return {
            margem,
            ativa: margem >= 90
        };
    }

    function criarFloco(margem, aleatorioY = false) {
        const ladoEsquerdo = Math.random() < 0.5;
        const x = ladoEsquerdo
            ? 8 + Math.random() * Math.max(10, margem - 16)
            : width - margem + 8 + Math.random() * Math.max(10, margem - 16);

        return {
            x,
            y: aleatorioY ? Math.random() * (height - 45) : -10,
            raio: 1.4 + Math.random() * 2.4,
            velocidadeY: 0.55 + Math.random() * 1.1,
            balanco: Math.random() * Math.PI * 2,
            velBalanco: 0.012 + Math.random() * 0.02,
            opacidade: 0.4 + Math.random() * 0.55
        };
    }

    function configurarFlocos() {
        const { margem, ativa } = margensLaterais();
        if (!ativa) {
            flocos = [];
            return;
        }
        const qtdPorLado = Math.min(38, Math.max(14, Math.floor(margem / 4)));
        flocos = [];
        for (let i = 0; i < qtdPorLado * 2; i++) {
            flocos.push(criarFloco(margem, true));
        }
    }

    function desenharLua(centroX, yBase, escala) {
        const raio = 22 * escala;
        const glow = ctx.createRadialGradient(centroX, yBase, raio * 0.2, centroX, yBase, raio * 2.5);
        glow.addColorStop(0, 'rgba(255, 245, 195, 0.35)');
        glow.addColorStop(1, 'rgba(255, 245, 195, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(centroX, yBase, raio * 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFF3B0';
        ctx.beginPath();
        ctx.arc(centroX, yBase, raio, 0, Math.PI * 2);
        ctx.fill();

        // Crateras sutis
        ctx.fillStyle = 'rgba(218, 194, 110, 0.35)';
        ctx.beginPath();
        ctx.arc(centroX - raio * 0.28, yBase - raio * 0.15, raio * 0.18, 0, Math.PI * 2);
        ctx.arc(centroX + raio * 0.22, yBase + raio * 0.2, raio * 0.14, 0, Math.PI * 2);
        ctx.fill();
    }

    function desenharChaoNevado(xInicio, larguraFaixa, chaoY) {
        ctx.fillStyle = '#EAF4FC';
        ctx.beginPath();
        ctx.moveTo(xInicio, height);
        ctx.lineTo(xInicio, chaoY - 6);
        ctx.quadraticCurveTo(
            xInicio + larguraFaixa * 0.5,
            chaoY - 16,
            xInicio + larguraFaixa,
            chaoY - 4
        );
        ctx.lineTo(xInicio + larguraFaixa, height);
        ctx.closePath();
        ctx.fill();

        // Sombra suave sob a neve
        ctx.fillStyle = 'rgba(130, 165, 195, 0.35)';
        ctx.fillRect(xInicio, chaoY + 12, larguraFaixa, height - chaoY);
    }

    function desenharCasaComJanelaAmarela(xCentro, chaoY, escala) {
        const w = 54 * escala;
        const h = 38 * escala;
        const x = xCentro - w / 2;
        const y = chaoY - h;

        // Luz amarela projetada na neve à frente da janela
        const luzChao = ctx.createRadialGradient(
            xCentro,
            chaoY + 6,
            4 * escala,
            xCentro,
            chaoY + 8,
            42 * escala
        );
        luzChao.addColorStop(0, 'rgba(255, 214, 70, 0.42)');
        luzChao.addColorStop(1, 'rgba(255, 214, 70, 0)');
        ctx.fillStyle = luzChao;
        ctx.beginPath();
        ctx.arc(xCentro, chaoY + 8, 42 * escala, 0, Math.PI * 2);
        ctx.fill();

        // Parede da casa
        ctx.fillStyle = '#8D4925';
        ctx.fillRect(x, y, w, h);

        // Telhado vermelho
        ctx.fillStyle = '#BB2528';
        ctx.beginPath();
        ctx.moveTo(x - 8 * escala, y);
        ctx.lineTo(xCentro, y - 24 * escala);
        ctx.lineTo(x + w + 8 * escala, y);
        ctx.closePath();
        ctx.fill();

        // Neve no telhado
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(x - 7 * escala, y);
        ctx.lineTo(xCentro, y - 23 * escala);
        ctx.lineTo(x + w + 7 * escala, y);
        ctx.lineTo(x + w + 2 * escala, y + 4 * escala);
        ctx.lineTo(xCentro, y - 15 * escala);
        ctx.lineTo(x - 2 * escala, y + 4 * escala);
        ctx.closePath();
        ctx.fill();

        // Janela quadrada com luz amarela bem visível
        const jSize = 15 * escala;
        const jX = xCentro - jSize / 2;
        const jY = y + 9 * escala;
        const brilho = 0.9 + Math.sin(tempo * 0.04) * 0.08;

        ctx.fillStyle = `rgba(255, 217, 59, ${brilho})`;
        ctx.fillRect(jX, jY, jSize, jSize);

        // Moldura e cruz da janela quadrada
        ctx.strokeStyle = '#3E2212';
        ctx.lineWidth = Math.max(1.5, 2 * escala);
        ctx.strokeRect(jX, jY, jSize, jSize);

        ctx.beginPath();
        ctx.moveTo(jX + jSize / 2, jY);
        ctx.lineTo(jX + jSize / 2, jY + jSize);
        ctx.moveTo(jX, jY + jSize / 2);
        ctx.lineTo(jX + jSize, jY + jSize / 2);
        ctx.stroke();
    }

    function desenharBonecoDeNeve(xCentro, chaoY, escala) {
        // Base
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(xCentro, chaoY - 11 * escala, 11 * escala, 0, Math.PI * 2);
        ctx.fill();

        // Corpo médio
        ctx.beginPath();
        ctx.arc(xCentro, chaoY - 25 * escala, 8.5 * escala, 0, Math.PI * 2);
        ctx.fill();

        // Cabeça
        ctx.beginPath();
        ctx.arc(xCentro, chaoY - 37 * escala, 6.5 * escala, 0, Math.PI * 2);
        ctx.fill();

        // Cachecol vermelho
        ctx.fillStyle = '#BB2528';
        ctx.fillRect(xCentro - 7 * escala, chaoY - 31.5 * escala, 14 * escala, 3 * escala);

        // Nariz cenoura
        ctx.fillStyle = '#F3722C';
        ctx.beginPath();
        ctx.moveTo(xCentro, chaoY - 37 * escala);
        ctx.lineTo(xCentro + 6 * escala, chaoY - 35.5 * escala);
        ctx.lineTo(xCentro, chaoY - 34.5 * escala);
        ctx.closePath();
        ctx.fill();

        // Olhos e botões
        ctx.fillStyle = '#1B263B';
        ctx.beginPath();
        ctx.arc(xCentro - 2 * escala, chaoY - 38.5 * escala, 1.2 * escala, 0, Math.PI * 2);
        ctx.arc(xCentro + 2 * escala, chaoY - 38.5 * escala, 1.2 * escala, 0, Math.PI * 2);
        ctx.arc(xCentro, chaoY - 26 * escala, 1.3 * escala, 0, Math.PI * 2);
        ctx.arc(xCentro, chaoY - 22 * escala, 1.3 * escala, 0, Math.PI * 2);
        ctx.fill();
    }

    function desenharCriancaBrincando(xCentro, chaoY, escala, corRoupa, faseCorrida) {
        const passada = Math.sin(tempo * 0.08 + faseCorrida) * 4 * escala;
        const pulo = Math.abs(Math.cos(tempo * 0.08 + faseCorrida)) * 3.5 * escala;
        const baseY = chaoY - pulo;

        // Cabeça
        ctx.fillStyle = '#F7C59F';
        ctx.beginPath();
        ctx.arc(xCentro, baseY - 25 * escala, 5 * escala, 0, Math.PI * 2);
        ctx.fill();

        // Gorro
        ctx.fillStyle = '#165B33';
        ctx.beginPath();
        ctx.arc(xCentro, baseY - 26.5 * escala, 5 * escala, Math.PI, 0);
        ctx.fill();

        // Tronco / casaco
        ctx.fillStyle = corRoupa;
        ctx.fillRect(xCentro - 4 * escala, baseY - 20 * escala, 8 * escala, 10 * escala);

        // Pernas animadas correndo/brincando
        ctx.strokeStyle = '#1D3557';
        ctx.lineWidth = Math.max(2, 2.4 * escala);
        ctx.beginPath();
        ctx.moveTo(xCentro - 1.5 * escala, baseY - 10 * escala);
        ctx.lineTo(xCentro - 2 * escala + passada, baseY - 1 * escala);
        ctx.moveTo(xCentro + 1.5 * escala, baseY - 10 * escala);
        ctx.lineTo(xCentro + 2 * escala - passada, baseY - 1 * escala);
        ctx.stroke();

        // Bracinhos
        ctx.strokeStyle = corRoupa;
        ctx.beginPath();
        ctx.moveTo(xCentro - 4 * escala, baseY - 18 * escala);
        ctx.lineTo(xCentro - 8 * escala, baseY - 14 * escala - passada * 0.4);
        ctx.moveTo(xCentro + 4 * escala, baseY - 18 * escala);
        ctx.lineTo(xCentro + 8 * escala, baseY - 14 * escala + passada * 0.4);
        ctx.stroke();
    }

    function animar() {
        tempo += 1;
        ctx.clearRect(0, 0, width, height);

        const { margem, ativa } = margensLaterais();
        if (ativa) {
            const escala = Math.min(1, Math.max(0.68, margem / 220));
            const chaoY = height - 38;

            // Faixa esquerda: Lua + Casa com janela amarela + Criança
            desenharLua(margem * 0.48, 72, escala);
            desenharChaoNevado(0, margem, chaoY);
            desenharCasaComJanelaAmarela(margem * 0.34, chaoY, escala);
            desenharCriancaBrincando(margem * 0.72, chaoY, escala, '#E63946', 0);

            // Faixa direita: Boneco de neve + Crianças correndo/brincando perto
            const dirInicio = width - margem;
            desenharChaoNevado(dirInicio, margem, chaoY);
            desenharBonecoDeNeve(dirInicio + margem * 0.35, chaoY, escala);
            desenharCriancaBrincando(dirInicio + margem * 0.68, chaoY, escala, '#2A9D8F', 1.7);
            desenharCriancaBrincando(dirInicio + margem * 0.86, chaoY, escala * 0.92, '#F4A261', 3.4);

            // Flocos de neve caindo nas laterais
            for (let i = 0; i < flocos.length; i++) {
                const f = flocos[i];
                f.y += f.velocidadeY;
                f.balanco += f.velBalanco;
                f.x += Math.sin(f.balanco) * 0.45;

                const naEsquerda = f.x < width / 2;
                if (naEsquerda && f.x > margem - 5) {
                    f.x = margem - 5;
                } else if (!naEsquerda && f.x < width - margem + 5) {
                    f.x = width - margem + 5;
                }

                if (f.y > chaoY - 4) {
                    flocos[i] = criarFloco(margem, false);
                    continue;
                }

                ctx.beginPath();
                ctx.arc(f.x, f.y, f.raio, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${f.opacidade})`;
                ctx.fill();
            }
        }

        requestAnimationFrame(animar);
    }

    window.addEventListener('resize', () => {
        resize();
        configurarFlocos();
    });

    resize();
    configurarFlocos();
    animar();
})();


// ============================================================
// INICIALIZAÇÃO
// ============================================================

document.addEventListener(
    'DOMContentLoaded',
    () => {

        console.log(
            'Sistema de programação iniciado.'
        );

        console.log(
            'API:',
            'https://info-bus-fortaleza.vercel.app/api/programacao/{linha}'
        );
    }
);
