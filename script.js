// ============================================================
// CENA DE ANO NOVO NA PRAIA (CORRIGIDA)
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
        return {
            margem,
            ativa: margem >= 60
        };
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
                x,
                y,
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
        if (!ativa) return;
        criarExplosaoFogo(margem);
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
                const onda =
                    Math.sin(x * 0.055 + tempo * (0.06 + camada * 0.015) + camada) * (3.5 + camada * 1.1);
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
            const ly = y - torreH;
            ctx.save();
            ctx.globalAlpha = 0.16 + Math.abs(Math.sin(tempo * 0.05 + idx)) * 0.14;
            ctx.fillStyle = cor;
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx - 24 * escala, y);
            ctx.lineTo(lx + 24 * escala, y);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        });

        const bateristaX = x + palcoW * 0.24;
        const guitarristaX = x + palcoW * 0.52;
        const vocalistaX = x + palcoW * 0.78;
        const balanco = Math.sin(tempo * 0.16) * 2.2 * escala;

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
    if (inicial.ativa) {
        criarExplosaoFogo(inicial.margem);
    }
    animar();
})();
