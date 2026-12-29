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
    const total = ((Math.round(minutos) % (24 * 60)) + (24 * 60)) % (24 * 60);
    const hh = String(Math.floor(total / 60)).padStart(2, '0');
    const mm = String(total % 60).padStart(2, '0');
    return `${hh}:${mm}`;
}

function extrairHora(valor) {
    if (!valor) return '';
    const texto = String(valor).trim();
    if (texto.includes('T')) {
        const depoisDoT = texto.split('T')[1];
        if (depoisDoT) return depoisDoT.substring(0, 5);
    }
    if (/^\d{2}:\d{2}/.test(texto)) return texto.substring(0, 5);
    return texto;
}

function normalizarHoraDigitada(valor) {
    if (!valor) return null;
    const limpo = String(valor).trim();

    const matchDoisPontos = limpo.match(/^(\d{1,2}):(\d{1,2})$/);
    if (matchDoisPontos) {
        const hh = Number(matchDoisPontos[1]);
        const mm = Number(matchDoisPontos[2]);
        if (hh >= 0 && hh <= 29 && mm >= 0 && mm <= 59) return hh * 60 + mm;
        return null;
    }

    const matchQuatroDigitos = limpo.match(/^(\d{2})(\d{2})$/);
    if (matchQuatroDigitos) {
        const hh = Number(matchQuatroDigitos[1]);
        const mm = Number(matchQuatroDigitos[2]);
        if (hh >= 0 && hh <= 29 && mm >= 0 && mm <= 59) return hh * 60 + mm;
    }

    return null;
}

function calcularDiferencaMinutos(horaInicioStr, horaFimStr) {
    const iniMin = parseHM(horaInicioStr);
    const fimMin = parseHM(horaFimStr);
    if (iniMin === null || fimMin === null) return null;
    let diff = fimMin - iniMin;
    if (diff < 0) diff += 24 * 60;
    return diff;
}

// ============================================================
// ELEMENTOS & ESTADO
// ============================================================

const linhaInput = document.getElementById('linha');
const calcularButton = document.getElementById('calcular');
const limparButton = document.getElementById('limpar');
const tabelaSelect = document.getElementById('tabela-select');
const horaInicialSelect = document.getElementById('hora-inicial-select');

let dadosDaAPI = null;
let linhaAtual = '';

function clearFields() {
    const tempoViagem = document.getElementById('tempo-viagem');
    const horaFinal = document.getElementById('hora-final');
    if (tempoViagem) tempoViagem.innerText = '...';
    if (horaFinal) horaFinal.value = '';
    document.querySelectorAll('.sub-category input').forEach(input => {
        input.value = '';
    });
}

function clearInputFields() {
    if (!linhaInput || !tabelaSelect || !horaInicialSelect) return;
    linhaInput.value = '';
    tabelaSelect.value = '';
    horaInicialSelect.value = '';
    tabelaSelect.disabled = true;
    horaInicialSelect.disabled = true;

    while (tabelaSelect.options.length > 1) tabelaSelect.remove(1);
    while (horaInicialSelect.options.length > 1) horaInicialSelect.remove(1);

    dadosDaAPI = null;
    linhaAtual = '';
    renderizarIntervalosPassagem2para1(null);
}

// ============================================================
// API & TABELAS
// ============================================================

async function fetchHorariosFromAPI(linha) {
    const url = `https://info-bus-fortaleza.vercel.app/api/programacao/${encodeURIComponent(linha)}`;
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
            cache: 'no-cache'
        });
        if (!response.ok) throw new Error(`HTTP ${response.status} - ${response.statusText}`);
        return await response.json();
    } catch (error) {
        console.error('Erro ao buscar dados na API:', error);
        alert('Não foi possível consultar a API.\n\nErro: ' + error.message);
        return null;
    }
}

function obterTabelas(dados) {
    if (!dados) return [];
    if (dados.quadro && Array.isArray(dados.quadro.tabelas)) return dados.quadro.tabelas;
    if (Array.isArray(dados.tabelas)) return dados.tabelas;
    if (Array.isArray(dados)) return dados;
    return [];
}

function findHoraFinal(dados, tabelaProcurada, horaInicialProcurada) {
    const tabelas = obterTabelas(dados);
    const numeroTabelaInput = String(tabelaProcurada).trim().toUpperCase();

    for (const tabela of tabelas) {
        const numeroTabelaApi = String(tabela.numero ?? '').trim().toUpperCase();
        if (numeroTabelaApi !== numeroTabelaInput || !Array.isArray(tabela.trechos)) continue;

        for (const trecho of tabela.trechos) {
            if (!trecho.inicio || !trecho.fim) continue;
            if (extrairHora(trecho.inicio.horario) === horaInicialProcurada) {
                return extrairHora(trecho.fim.horario);
            }
        }
    }
    return null;
}

// ============================================================
// INTERVALOS PASSAGEM 2 -> 1
// ============================================================

function extrairParesIntervalo2para1(tabelaEncontrada) {
    if (!tabelaEncontrada || !Array.isArray(tabelaEncontrada.trechos)) return [];

    const pontos = [];
    for (const trecho of tabelaEncontrada.trechos) {
        if (trecho.inicio && typeof trecho.inicio === 'object') pontos.push(trecho.inicio);
        if (trecho.fim && typeof trecho.fim === 'object') pontos.push(trecho.fim);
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
                pares.push({
                    posto: String(pontoAtual.postoControle || proximoTipo1.postoControle || 'Posto de Controle').trim(),
                    inicioIntervalo: horaInicioInt,
                    saidaPrevista: horaSaidaPrev,
                    intervaloMin: calcularDiferencaMinutos(horaInicioInt, horaSaidaPrev)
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
        return { texto: '...', classe: 'tempo-restante-badge' };
    }

    let diff = saidaMin - chegadaMin;
    if (diff < -720) diff += 24 * 60;
    else if (diff > 720) diff -= 24 * 60;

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
        return { texto: '0 min (na saída)', classe: 'tempo-restante-badge tempo-restante-alerta' };
    }
    return {
        texto: `-${absMin} min (-${hh}:${mm} atrasado)`,
        classe: 'tempo-restante-badge tempo-restante-vencido'
    };
}

function calcularSaidaMaisChegadaManual(saidaPrevistaStr, chegadaManualStr) {
    const saidaMin = parseHM(saidaPrevistaStr);
    const chegadaMin = normalizarHoraDigitada(chegadaManualStr);
    if (saidaMin === null || chegadaMin === null) return '--:--';
    return fmtHM(saidaMin + chegadaMin);
}

function renderizarIntervalosPassagem2para1(tabelaEncontrada) {
    const tbody = document.getElementById('tbody-intervalos-tipo4');
    if (!tbody) return;
    tbody.innerHTML = '';

    const pares = extrairParesIntervalo2para1(tabelaEncontrada);
    if (!pares.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="intervalos-vazio">
                    ${tabelaEncontrada ? 'Nenhum par de passagem 2 até passagem 1 encontrado nesta tabela.' : 'Aguardando seleção de linha e tabela...'}
                </td>
            </tr>
        `;
        return;
    }

    pares.forEach((item, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${item.posto}</td>
            <td class="coluna-destaque">${item.inicioIntervalo || '--:--'}</td>
            <td>${item.saidaPrevista || '--:--'}</td>
            <td><strong>${item.intervaloMin !== null ? `${item.intervaloMin} min` : '--'}</strong></td>
            <td>
                <input type="text" class="input-hora-manual" placeholder="HH:MM" maxlength="5"
                    aria-label="Chegada preenchida manualmente no intervalo ${idx + 1}" />
            </td>
            <td><span class="tempo-restante-badge">...</span></td>
            <td><strong class="saida-mais-chegada">--:--</strong></td>
        `;

        const inputChegada = tr.querySelector('.input-hora-manual');
        const badgeRestante = tr.querySelector('.tempo-restante-badge');
        const saidaMaisChegadaEl = tr.querySelector('.saida-mais-chegada');

        const atualizar = () => {
            const res = formatarTempoRestanteChegada(item.saidaPrevista, inputChegada.value);
            badgeRestante.textContent = res.texto;
            badgeRestante.className = res.classe;
            saidaMaisChegadaEl.textContent = calcularSaidaMaisChegadaManual(item.saidaPrevista, inputChegada.value);
        };

        inputChegada.addEventListener('input', atualizar);
        inputChegada.addEventListener('blur', () => {
            const min = normalizarHoraDigitada(inputChegada.value);
            if (min !== null) inputChegada.value = fmtHM(min);
            atualizar();
        });

        tbody.appendChild(tr);
    });
}

// ============================================================
// EVENTOS DA PÁGINA
// ============================================================

async function carregarTabelas() {
    if (!linhaInput || !tabelaSelect || !horaInicialSelect) return;
    const linha = linhaInput.value.trim();
    if (!linha || isNaN(Number(linha)) || linha === linhaAtual) return;

    linhaAtual = linha;
    tabelaSelect.innerHTML = '<option value="">Carregando...</option>';
    tabelaSelect.disabled = true;
    horaInicialSelect.innerHTML = '<option value=""></option>';
    horaInicialSelect.disabled = true;
    renderizarIntervalosPassagem2para1(null);

    const programacao = await fetchHorariosFromAPI(linha);
    dadosDaAPI = programacao;
    tabelaSelect.innerHTML = '<option value=""></option>';

    if (!programacao) {
        tabelaSelect.innerHTML = '<option value="">Erro ao consultar API</option>';
        linhaAtual = '';
        return;
    }

    const tabelas = obterTabelas(programacao).sort((a, b) => Number(a.numero) - Number(b.numero));
    for (const tabela of tabelas) {
        if (tabela.numero === undefined || tabela.numero === null) continue;
        const opt = document.createElement('option');
        opt.value = String(tabela.numero);
        opt.textContent = String(tabela.numero);
        tabelaSelect.appendChild(opt);
    }
    tabelaSelect.disabled = false;
}

if (linhaInput && tabelaSelect && horaInicialSelect && calcularButton && limparButton) {
    linhaInput.addEventListener('keydown', async (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            await carregarTabelas();
            if (!tabelaSelect.disabled) tabelaSelect.focus();
        }
    });

    linhaInput.addEventListener('blur', carregarTabelas);

    tabelaSelect.addEventListener('change', (e) => {
        const tabelaSelecionada = e.target.value;
        horaInicialSelect.innerHTML = '<option value=""></option>';
        horaInicialSelect.disabled = true;

        if (!tabelaSelecionada || !dadosDaAPI) {
            renderizarIntervalosPassagem2para1(null);
            return;
        }

        const tabelaEncontrada = obterTabelas(dadosDaAPI).find(
            t => String(t.numero) === String(tabelaSelecionada)
        );
        renderizarIntervalosPassagem2para1(tabelaEncontrada);

        if (!tabelaEncontrada || !Array.isArray(tabelaEncontrada.trechos)) return;

        const horarios = [];
        const usados = new Set();
        for (const trecho of tabelaEncontrada.trechos) {
            if (!trecho.inicio) continue;
            const horaStr = extrairHora(trecho.inicio.horario);
            if (!horaStr) continue;
            const posto = trecho.inicio.postoControle ? String(trecho.inicio.postoControle).trim() : '';
            const chave = `${horaStr}|${posto}`;
            if (usados.has(chave)) continue;
            usados.add(chave);
            horarios.push({ hora: horaStr, posto });
        }

        horarios.sort((a, b) => parseHM(a.hora) - parseHM(b.hora));
        for (const item of horarios) {
            const opt = document.createElement('option');
            opt.value = item.hora;
            opt.textContent = item.posto ? `${item.hora} (${item.posto})` : item.hora;
            horaInicialSelect.appendChild(opt);
        }
        if (horarios.length > 0) horaInicialSelect.disabled = false;
    });

    calcularButton.addEventListener('click', () => {
        clearFields();
        const linha = linhaInput.value.trim();
        const tabela = tabelaSelect.value;
        const horaInicialInputVal = horaInicialSelect.value;

        if (!linha || !tabela || !horaInicialInputVal) {
            alert('Por favor, preencha a Linha, Tabela e Hora Inicial.');
            return;
        }
        if (!dadosDaAPI) {
            alert('Os dados da API não foram carregados. Consulte a linha novamente.');
            return;
        }

        const horaFinal = findHoraFinal(dadosDaAPI, tabela, horaInicialInputVal);
        if (!horaFinal) {
            alert('Horário correspondente não encontrado para a Linha, Tabela e Hora Inicial informadas.');
            return;
        }

        const horaInicial = parseHM(horaInicialInputVal);
        const horaFinalMin = parseHM(horaFinal);
        if (horaInicial === null || horaFinalMin === null) return;

        let tempoViagem = horaFinalMin - horaInicial;
        if (tempoViagem < 0) tempoViagem += 24 * 60;

        const campoHoraFinal = document.getElementById('hora-final');
        const campoTempoViagem = document.getElementById('tempo-viagem');
        if (campoHoraFinal) campoHoraFinal.value = horaFinal;
        if (campoTempoViagem) campoTempoViagem.innerText = tempoViagem;

        let params;
        let faixa;
        if (tempoViagem <= 30) {
            params = { adiantamento: 40, distorcao: 200, atraso25: 100, atraso100: 200 };
            faixa = '0-30';
        } else if (tempoViagem <= 60) {
            params = { adiantamento: 28, distorcao: 200, atraso25: 80, atraso100: 200 };
            faixa = '31-60';
        } else if (tempoViagem <= 200) {
            params = { adiantamento: 20, distorcao: 200, atraso25: 40, atraso100: 200 };
            faixa = '61-200';
        } else {
            alert('Tempo de viagem fora do intervalo de 0 a 200 minutos.');
            return;
        }

        const adMin = Math.round(tempoViagem * (params.adiantamento / 100));
        const distMin = Math.round(tempoViagem * (params.distorcao / 100));
        const at25Min = Math.round(tempoViagem * (params.atraso25 / 100));
        const at100Min = Math.round(tempoViagem * (params.atraso100 / 100));

        const setVal = (id, min) => {
            const el = document.getElementById(id);
            if (el) el.value = fmtHM(min);
        };

        setVal(`saida-${faixa}-25`, horaInicial + at25Min);
        setVal(`chegada-${faixa}-25`, horaFinalMin + at25Min);
        setVal(`saida-${faixa}-100`, horaInicial + at100Min);
        setVal(`chegada-${faixa}-100`, horaFinalMin + at100Min);
        setVal(`saida-${faixa}-ad`, horaInicial - adMin);
        setVal(`chegada-${faixa}-ad`, horaFinalMin - adMin);
        setVal(`saida-${faixa}-ad-dist`, horaInicial - distMin);
        setVal(`chegada-${faixa}-ad-dist`, horaFinalMin - distMin);
    });

    limparButton.addEventListener('click', () => {
        clearInputFields();
        clearFields();
    });
}

// ============================================================
// CENA DE ANO NOVO NA PRAIA
// ============================================================

(function iniciarCenaAnoNovoPraia() {
    const canvas = document.getElementById('neve-lateral');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const maxContainerWidth = 1100;
    let width = 0;
    let height = 0;
    let tempo = 0;

    const particulasFogos = [];
    const coresFogos = ['#FBBF24', '#38BDF8', '#FB7185', '#34D399', '#A78BFA', '#F97316'];

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    }

    function margensLaterais() {
        const margem = Math.max(0, (width - maxContainerWidth) / 2);
        return { margem, ativa: margem >= 60 };
    }

    function criarExplosaoFogo(margem) {
        if (margem < 60) return;
        const ladoEsquerdo = Math.random() < 0.5;
        const x = ladoEsquerdo
            ? 16 + Math.random() * Math.max(20, margem - 32)
            : width - margem + 16 + Math.random() * Math.max(20, margem - 32);
        const y = 45 + Math.random() * Math.max(60, height * 0.25);
        const cor = coresFogos[Math.floor(Math.random() * coresFogos.length)];
        const qtd = 20 + Math.floor(Math.random() * 12);

        for (let i = 0; i < qtd; i++) {
            const angulo = (Math.PI * 2 * i) / qtd + (Math.random() - 0.5) * 0.2;
            const velocidade = 1.3 + Math.random() * 2.5;
            particulasFogos.push({
                x, y,
                vx: Math.cos(angulo) * velocidade,
                vy: Math.sin(angulo) * velocidade,
                vida: 1,
                decaimento: 0.015 + Math.random() * 0.012,
                raio: 1.8 + Math.random() * 2.0,
                cor
            });
        }
    }

    setInterval(() => {
        const { margem, ativa } = margensLaterais();
        if (ativa) criarExplosaoFogo(margem);
    }, 1800);

    function atualizarEDesenharFogos() {
        for (let i = particulasFogos.length - 1; i >= 0; i--) {
            const p = particulasFogos[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.045;
            p.vx *= 0.985;
            p.vida -= p.decaimento;
            if (p.vida <= 0) {
                particulasFogos.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.vida);
            ctx.fillStyle = p.cor;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.raio, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function desenharPraiaEOndas(xInicio, larguraFaixa, marTopoY, areiaY) {
        ctx.fillStyle = '#E6CFA0';
        ctx.fillRect(xInicio, areiaY, larguraFaixa, height - areiaY);

        const gradMar = ctx.createLinearGradient(0, marTopoY, 0, areiaY + 12);
        gradMar.addColorStop(0, '#073B5C');
        gradMar.addColorStop(1, '#0E7490');
        ctx.fillStyle = gradMar;
        ctx.fillRect(xInicio, marTopoY, larguraFaixa, areiaY - marTopoY + 10);

        for (let camada = 0; camada < 3; camada++) {
            const baseY = marTopoY + camada * 11;
            ctx.beginPath();
            ctx.moveTo(xInicio, areiaY + 8);
            for (let x = 0; x <= larguraFaixa; x += 8) {
                const onda = Math.sin(x * 0.055 + tempo * (0.06 + camada * 0.015) + camada) * (3.5 + camada * 1.1);
                ctx.lineTo(xInicio + x, baseY + onda);
            }
            ctx.lineTo(xInicio + larguraFaixa, areiaY + 8);
            ctx.closePath();
            ctx.fillStyle = camada === 2
                ? 'rgba(224, 242, 254, 0.72)'
                : `rgba(56, 189, 248, ${0.28 + camada * 0.14})`;
            ctx.fill();
        }
    }

    function desenharPalcoComBanda(xCentro, chaoY, escala) {
        const palcoW = Math.min(180, Math.max(70, 126 * escala));
        const palcoH = 18 * escala;
        const x = xCentro - palcoW / 2;
        const y = chaoY - palcoH;

        ctx.fillStyle = '#1E293B';
        ctx.fillRect(x, y, palcoW, palcoH);
        ctx.fillStyle = '#FBBF24';
        ctx.fillRect(x, y, palcoW, 3.5 * escala);

        const torreH = 54 * escala;
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(x - 5 * escala, y - torreH, 9 * escala, torreH);
        ctx.fillRect(x + palcoW - 4 * escala, y - torreH, 9 * escala, torreH);

        const coresLuz = ['#FBBF24', '#38BDF8', '#FB7185'];
        coresLuz.forEach((cor, idx) => {
            const lx = x + palcoW * (0.2 + idx * 0.3);
            ctx.save();
            ctx.globalAlpha = 0.16 + Math.abs(Math.sin(tempo * 0.05 + idx)) * 0.14;
            ctx.fillStyle = cor;
            ctx.beginPath();
            ctx.moveTo(lx, y - torreH);
            ctx.lineTo(lx - 24 * escala, y);
            ctx.lineTo(lx + 24 * escala, y);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        });

        const balanco = Math.sin(tempo * 0.16) * 2.2 * escala;
        const bateristaX = x + palcoW * 0.24;
        const guitarristaX = x + palcoW * 0.52;
        const vocalistaX = x + palcoW * 0.78;

        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.arc(bateristaX, y - 8 * escala, 7 * escala, 0, Math.PI * 2);
        ctx.fill();

        const musico = (mx, cor, segurandoGuitarra) => {
            const base = y + balanco * 0.35;
            ctx.fillStyle = '#FDBA74';
            ctx.beginPath();
            ctx.arc(mx, base - 22 * escala, 4.2 * escala, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = cor;
            ctx.fillRect(mx - 4 * escala, base - 17 * escala, 8 * escala, 11 * escala);

            if (segurandoGuitarra) {
                ctx.strokeStyle = '#FBBF24';
                ctx.lineWidth = 2.4 * escala;
                ctx.beginPath();
                ctx.moveTo(mx - 8 * escala, base - 11 * escala);
                ctx.lineTo(mx + 8 * escala, base - 15 * escala);
                ctx.stroke();
            } else {
                ctx.strokeStyle = '#F8FAFC';
                ctx.lineWidth = 1.8 * escala;
                ctx.beginPath();
                ctx.moveTo(mx - 4 * escala, base - 15 * escala);
                ctx.lineTo(mx - 8 * escala, base - 23 * escala + balanco);
                ctx.moveTo(mx + 4 * escala, base - 15 * escala);
                ctx.lineTo(mx + 8 * escala, base - 23 * escala - balanco);
                ctx.stroke();
            }
        };

        musico(bateristaX, '#38BDF8', false);
        musico(guitarristaX, '#F59E0B', true);
        musico(vocalistaX, '#EC4899', false);
    }

    function desenharPlateiaPulando(xInicio, larguraFaixa, chaoY, escala) {
        const qtd = Math.max(4, Math.floor(larguraFaixa / (24 * escala)));
        const cores = ['#F8FAFC', '#38BDF8', '#FBBF24', '#FB7185', '#34D399', '#A78BFA'];

        for (let i = 0; i < qtd; i++) {
            const px = xInicio + 12 * escala + (i * (larguraFaixa - 24 * escala)) / Math.max(1, qtd - 1);
            const pulo = Math.abs(Math.sin(tempo * 0.14 + i * 0.9)) * 9 * escala;
            const py = chaoY - pulo;
            const cor = cores[i % cores.length];

            ctx.fillStyle = '#FDBA74';
            ctx.beginPath();
            ctx.arc(px, py - 20 * escala, 4.2 * escala, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = cor;
            ctx.fillRect(px - 4.2 * escala, py - 15 * escala, 8.4 * escala, 10 * escala);

            ctx.strokeStyle = cor;
            ctx.lineWidth = Math.max(2, 2.1 * escala);
            ctx.beginPath();
            ctx.moveTo(px - 4.2 * escala, py - 13 * escala);
            ctx.lineTo(px - 8.5 * escala, py - 22 * escala - pulo * 0.25);
            ctx.moveTo(px + 4.2 * escala, py - 13 * escala);
            ctx.lineTo(px + 8.5 * escala, py - 22 * escala - pulo * 0.25);
            ctx.stroke();
        }
    }

    function animar() {
        tempo += 1;
        ctx.clearRect(0, 0, width, height);

        const { margem, ativa } = margensLaterais();
        if (ativa) {
            const escala = Math.min(1.15, Math.max(0.65, margem / 210));
            const areiaY = height - 66;
            const marTopoY = height - 102;
            const chaoPalcoY = height - 22;

            desenharPraiaEOndas(0, margem, marTopoY, areiaY);
            desenharPalcoComBanda(margem * 0.5, chaoPalcoY - 20 * escala, escala);
            desenharPlateiaPulando(4, margem - 8, chaoPalcoY, escala);

            const dirInicio = width - margem;
            desenharPraiaEOndas(dirInicio, margem, marTopoY, areiaY);
            desenharPalcoComBanda(dirInicio + margem * 0.5, chaoPalcoY - 20 * escala, escala);
            desenharPlateiaPulando(dirInicio + 4, margem - 8, chaoPalcoY, escala);

            atualizarEDesenharFogos();
        }
        requestAnimationFrame(animar);
    }

    window.addEventListener('resize', resize);
    resize();
    const inicial = margensLaterais();
    if (inicial.ativa) criarExplosaoFogo(inicial.margem);
    animar();
})();

// ============================================================
// INICIALIZAÇÃO
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
    console.log('Sistema de programação iniciado.');
    console.log('API:', 'https://info-bus-fortaleza.vercel.app/api/programacao/{linha}');
});