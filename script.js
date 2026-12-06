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
// CENA NATALINA NAS LATERAIS + ESTRELA CADENTE A CADA 60 SEGUNDOS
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

    // Estrela cadente a cada 60.000 ms (60 segundos)
    const INTERVALO_ESTRELA_MS = 60000;
    let estrelaCadente = null;

    function dispararEstrelaCadente() {
        const daEsquerdaParaDireita = Math.random() < 0.5;
        const yInicial = 28 + Math.random() * Math.max(40, height * 0.25);
        const yFinal = yInicial + 55 + Math.random() * 65;

        estrelaCadente = {
            x: daEsquerdaParaDireita ? -30 : width + 30,
            y: yInicial,
            vx: daEsquerdaParaDireita ? 15 : -15,
            vy: (yFinal - yInicial) / (Math.max(width, 600) / 15),
            dir: daEsquerdaParaDireita ? 1 : -1,
            ativa: true
        };
    }

    setInterval(dispararEstrelaCadente, INTERVALO_ESTRELA_MS);

    function desenharEstrelaCadente() {
        if (!estrelaCadente || !estrelaCadente.ativa) return;

        estrelaCadente.x += estrelaCadente.vx;
        estrelaCadente.y += estrelaCadente.vy;

        const caudaX = estrelaCadente.x - estrelaCadente.dir * 110;
        const caudaY = estrelaCadente.y - estrelaCadente.vy * 7.3;

        const grad = ctx.createLinearGradient(caudaX, caudaY, estrelaCadente.x, estrelaCadente.y);
        grad.addColorStop(0, 'rgba(255, 255, 220, 0)');
        grad.addColorStop(0.7, 'rgba(255, 244, 175, 0.55)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 1)');

        ctx.save();
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(caudaX, caudaY);
        ctx.lineTo(estrelaCadente.x, estrelaCadente.y);
        ctx.stroke();

        ctx.fillStyle = '#FFFDF0';
        ctx.beginPath();
        ctx.arc(estrelaCadente.x, estrelaCadente.y, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (
            (estrelaCadente.dir === 1 && estrelaCadente.x > width + 140) ||
            (estrelaCadente.dir === -1 && estrelaCadente.x < -140)
        ) {
            estrelaCadente.ativa = false;
        }
    }

    const criancasEstado = {
        esquerda: {
            xRel: 0.72,
            dir: 1,
            velocidade: 0.0018,
            minRel: 0.56,
            maxRel: 0.90,
            corRoupa: '#E63946',
            fase: 0
        },
        direita1: {
            xRel: 0.62,
            dir: -1,
            velocidade: 0.0021,
            minRel: 0.46,
            maxRel: 0.90,
            corRoupa: '#2A9D8F',
            fase: 1.5
        },
        direita2: {
            xRel: 0.82,
            dir: 1,
            velocidade: 0.0016,
            minRel: 0.52,
            maxRel: 0.92,
            corRoupa: '#F4A261',
            fase: 3.2
        }
    };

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
            y: aleatorioY ? Math.random() * (height - 55) : -10,
            raio: 1.5 + Math.random() * 2.5,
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

    function atualizarCrianca(estado) {
        estado.xRel += estado.dir * estado.velocidade;
        if (estado.xRel >= estado.maxRel) {
            estado.xRel = estado.maxRel;
            estado.dir = -1;
        } else if (estado.xRel <= estado.minRel) {
            estado.xRel = estado.minRel;
            estado.dir = 1;
        }
    }

    function desenharEstrelaTopo(x, y, raioExterno, raioInterno) {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const raio = i % 2 === 0 ? raioExterno : raioInterno;
            const angulo = -Math.PI / 2 + (i * Math.PI) / 5;
            const px = x + Math.cos(angulo) * raio;
            const py = y + Math.sin(angulo) * raio;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();

        const brilhoEstrela = 0.88 + Math.sin(tempo * 0.09) * 0.12;
        ctx.fillStyle = `rgba(255, 223, 64, ${brilhoEstrela})`;
        ctx.fill();
        ctx.strokeStyle = '#FFF7B2';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
    }

    function desenharArvoreNatalComPisca(xCentro, chaoY, escala) {
        // Tronco
        ctx.fillStyle = '#5C3A21';
        ctx.fillRect(xCentro - 6 * escala, chaoY - 11 * escala, 12 * escala, 11 * escala);

        // Três camadas de ramos verdes
        const camadas = [
            { yBase: chaoY - 10 * escala, yTopo: chaoY - 36 * escala, metadeLarg: 26 * escala },
            { yBase: chaoY - 26 * escala, yTopo: chaoY - 54 * escala, metadeLarg: 21 * escala },
            { yBase: chaoY - 42 * escala, yTopo: chaoY - 69 * escala, metadeLarg: 15 * escala }
        ];

        camadas.forEach(c => {
            ctx.fillStyle = '#166534';
            ctx.beginPath();
            ctx.moveTo(xCentro, c.yTopo);
            ctx.lineTo(xCentro - c.metadeLarg, c.yBase);
            ctx.lineTo(xCentro + c.metadeLarg, c.yBase);
            ctx.closePath();
            ctx.fill();

            // Neve leve nas pontas dos ramos
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.beginPath();
            ctx.moveTo(xCentro, c.yTopo);
            ctx.lineTo(xCentro - c.metadeLarg * 0.45, c.yTopo + (c.yBase - c.yTopo) * 0.35);
            ctx.lineTo(xCentro + c.metadeLarg * 0.45, c.yTopo + (c.yBase - c.yTopo) * 0.35);
            ctx.closePath();
            ctx.fill();
        });

        // Pisca-pisca colorido piscando
        const coresPisca = ['#FF3B30', '#FFD60A', '#30D158', '#64D2FF', '#FF9F0A', '#FF6482'];
        const luzes = [
            { dx: -13 * escala, dy: -15 * escala },
            { dx: 0 * escala, dy: -18 * escala },
            { dx: 13 * escala, dy: -15 * escala },
            { dx: -10 * escala, dy: -31 * escala },
            { dx: 2 * escala, dy: -34 * escala },
            { dx: 11 * escala, dy: -30 * escala },
            { dx: -7 * escala, dy: -47 * escala },
            { dx: 7 * escala, dy: -47 * escala },
            { dx: 0 * escala, dy: -56 * escala }
        ];

        luzes.forEach((luz, idx) => {
            const acesa = Math.sin(tempo * 0.14 + idx * 1.15) > -0.15;
            const cor = coresPisca[idx % coresPisca.length];
            const lx = xCentro + luz.dx;
            const ly = chaoY + luz.dy;

            ctx.save();
            ctx.globalAlpha = acesa ? 1 : 0.25;
            ctx.fillStyle = cor;
            ctx.beginPath();
            ctx.arc(lx, ly, Math.max(2.2, 2.8 * escala), 0, Math.PI * 2);
            ctx.fill();

            if (acesa) {
                ctx.fillStyle = cor;
                ctx.globalAlpha = 0.28;
                ctx.beginPath();
                ctx.arc(lx, ly, Math.max(4.5, 6 * escala), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        });

        // Estrela brilhante no topo da árvore
        desenharEstrelaTopo(xCentro, chaoY - 75 * escala, 9.5 * escala, 4.2 * escala);
    }

    function desenharLua(centroX, yBase, escala) {
        const raio = 34 * escala;
        const glow = ctx.createRadialGradient(centroX, yBase, raio * 0.2, centroX, yBase, raio * 2.6);
        glow.addColorStop(0, 'rgba(255, 245, 195, 0.42)');
        glow.addColorStop(1, 'rgba(255, 245, 195, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(centroX, yBase, raio * 2.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFF3B0';
        ctx.beginPath();
        ctx.arc(centroX, yBase, raio, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(218, 194, 110, 0.35)';
        ctx.beginPath();
        ctx.arc(centroX - raio * 0.28, yBase - raio * 0.16, raio * 0.19, 0, Math.PI * 2);
        ctx.arc(centroX + raio * 0.24, yBase + raio * 0.18, raio * 0.15, 0, Math.PI * 2);
        ctx.arc(centroX - raio * 0.05, yBase + raio * 0.3, raio * 0.11, 0, Math.PI * 2);
        ctx.fill();
    }

    function desenharChaoNevado(xInicio, larguraFaixa, chaoY) {
        ctx.fillStyle = '#EAF4FC';
        ctx.beginPath();
        ctx.moveTo(xInicio, height);
        ctx.lineTo(xInicio, chaoY - 6);
        ctx.quadraticCurveTo(
            xInicio + larguraFaixa * 0.5,
            chaoY - 18,
            xInicio + larguraFaixa,
            chaoY - 4
        );
        ctx.lineTo(xInicio + larguraFaixa, height);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(130, 165, 195, 0.35)';
        ctx.fillRect(xInicio, chaoY + 14, larguraFaixa, height - chaoY);
    }

    function desenharCasaComJanelaAmarela(xCentro, chaoY, escala) {
        const w = 78 * escala;
        const h = 54 * escala;
        const x = xCentro - w / 2;
        const y = chaoY - h;

        const luzChao = ctx.createRadialGradient(
            xCentro,
            chaoY + 8,
            6 * escala,
            xCentro,
            chaoY + 10,
            58 * escala
        );
        luzChao.addColorStop(0, 'rgba(255, 214, 70, 0.45)');
        luzChao.addColorStop(1, 'rgba(255, 214, 70, 0)');
        ctx.fillStyle = luzChao;
        ctx.beginPath();
        ctx.arc(xCentro, chaoY + 10, 58 * escala, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#8D4925';
        ctx.fillRect(x, y, w, h);

        ctx.fillStyle = '#BB2528';
        ctx.beginPath();
        ctx.moveTo(x - 11 * escala, y);
        ctx.lineTo(xCentro, y - 34 * escala);
        ctx.lineTo(x + w + 11 * escala, y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(x - 10 * escala, y);
        ctx.lineTo(xCentro, y - 33 * escala);
        ctx.lineTo(x + w + 10 * escala, y);
        ctx.lineTo(x + w + 3 * escala, y + 6 * escala);
        ctx.lineTo(xCentro, y - 21 * escala);
        ctx.lineTo(x - 3 * escala, y + 6 * escala);
        ctx.closePath();
        ctx.fill();

        const jSize = 22 * escala;
        const jX = xCentro - jSize / 2;
        const jY = y + 13 * escala;
        const brilho = 0.92 + Math.sin(tempo * 0.04) * 0.07;

        ctx.fillStyle = `rgba(255, 217, 59, ${brilho})`;
        ctx.fillRect(jX, jY, jSize, jSize);

        ctx.strokeStyle = '#3E2212';
        ctx.lineWidth = Math.max(2, 2.5 * escala);
        ctx.strokeRect(jX, jY, jSize, jSize);

        ctx.beginPath();
        ctx.moveTo(jX + jSize / 2, jY);
        ctx.lineTo(jX + jSize / 2, jY + jSize);
        ctx.moveTo(jX, jY + jSize / 2);
        ctx.lineTo(jX + jSize, jY + jSize / 2);
        ctx.stroke();
    }

    function desenharBonecoDeNeve(xCentro, chaoY, escala) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(xCentro, chaoY - 12 * escala, 12 * escala, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(xCentro, chaoY - 28 * escala, 9.2 * escala, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(xCentro, chaoY - 41 * escala, 7 * escala, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#BB2528';
        ctx.fillRect(xCentro - 7.5 * escala, chaoY - 35 * escala, 15 * escala, 3.2 * escala);

        ctx.fillStyle = '#F3722C';
        ctx.beginPath();
        ctx.moveTo(xCentro, chaoY - 41 * escala);
        ctx.lineTo(xCentro + 6.5 * escala, chaoY - 39.5 * escala);
        ctx.lineTo(xCentro, chaoY - 38.5 * escala);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#1B263B';
        ctx.beginPath();
        ctx.arc(xCentro - 2.2 * escala, chaoY - 42.5 * escala, 1.3 * escala, 0, Math.PI * 2);
        ctx.arc(xCentro + 2.2 * escala, chaoY - 42.5 * escala, 1.3 * escala, 0, Math.PI * 2);
        ctx.arc(xCentro, chaoY - 29 * escala, 1.4 * escala, 0, Math.PI * 2);
        ctx.arc(xCentro, chaoY - 24.5 * escala, 1.4 * escala, 0, Math.PI * 2);
        ctx.fill();
    }

    function desenharCriancaEmMovimento(xCentro, chaoY, escala, estado) {
        const dir = estado.dir;
        const passada = Math.sin(tempo * 0.12 + estado.fase) * 5.5 * escala;
        const pulo = Math.abs(Math.cos(tempo * 0.12 + estado.fase)) * 4.5 * escala;
        const baseY = chaoY - pulo;

        ctx.save();
        ctx.translate(xCentro, baseY);
        ctx.scale(dir, 1);

        ctx.fillStyle = '#F7C59F';
        ctx.beginPath();
        ctx.arc(0, -34 * escala, 7.2 * escala, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1D3557';
        ctx.beginPath();
        ctx.arc(3 * escala, -35 * escala, 1.4 * escala, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#165B33';
        ctx.beginPath();
        ctx.arc(0, -36.5 * escala, 7.2 * escala, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-6.5 * escala, -41 * escala, 2.4 * escala, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = estado.corRoupa;
        ctx.fillRect(-5.8 * escala, -27 * escala, 11.6 * escala, 14 * escala);

        ctx.strokeStyle = '#1D3557';
        ctx.lineWidth = Math.max(2.5, 3.2 * escala);
        ctx.beginPath();
        ctx.moveTo(-2 * escala, -13 * escala);
        ctx.lineTo(-2 * escala + passada, -1 * escala);
        ctx.moveTo(2 * escala, -13 * escala);
        ctx.lineTo(2 * escala - passada, -1 * escala);
        ctx.stroke();

        ctx.strokeStyle = estado.corRoupa;
        ctx.lineWidth = Math.max(2.2, 2.8 * escala);
        ctx.beginPath();
        ctx.moveTo(-5.8 * escala, -24 * escala);
        ctx.lineTo(-11 * escala, -19 * escala - passada * 0.45);
        ctx.moveTo(5.8 * escala, -24 * escala);
        ctx.lineTo(11 * escala, -19 * escala + passada * 0.45);
        ctx.stroke();

        ctx.restore();
    }

    function animar() {
        tempo += 1;
        ctx.clearRect(0, 0, width, height);

        const { margem, ativa } = margensLaterais();
        if (ativa) {
            atualizarCrianca(criancasEstado.esquerda);
            atualizarCrianca(criancasEstado.direita1);
            atualizarCrianca(criancasEstado.direita2);

            const escala = Math.min(1.22, Math.max(0.82, margem / 190));
            const chaoY = height - 42;

            // Faixa esquerda: Lua + Casa com janela amarela + Árvore de Natal com pisca-pisca e estrela + 1 menino
            desenharLua(margem * 0.5, 84, escala);
            desenharChaoNevado(0, margem, chaoY);
            desenharCasaComJanelaAmarela(margem * 0.22, chaoY, escala * 0.88);
            desenharArvoreNatalComPisca(margem * 0.52, chaoY, escala * 0.96);
            desenharCriancaEmMovimento(
                margem * criancasEstado.esquerda.xRel,
                chaoY,
                escala * 1.12,
                criancasEstado.esquerda
            );

            // Faixa direita: Boneco de neve + Crianças correndo
            const dirInicio = width - margem;
            desenharChaoNevado(dirInicio, margem, chaoY);
            desenharBonecoDeNeve(dirInicio + margem * 0.25, chaoY, escala * 1.05);
            desenharCriancaEmMovimento(
                dirInicio + margem * criancasEstado.direita1.xRel,
                chaoY,
                escala * 1.18,
                criancasEstado.direita1
            );
            desenharCriancaEmMovimento(
                dirInicio + margem * criancasEstado.direita2.xRel,
                chaoY,
                escala * 1.08,
                criancasEstado.direita2
            );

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

        // Estrela cadente atravessa a tela a cada 60 segundos
        desenharEstrelaCadente();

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
