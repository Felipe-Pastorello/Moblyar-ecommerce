
const etapasPedido = [
    "PENDENTE",
    "PAGO",
    "ENVIADO",
    "ENTREGUE"
];

function atualizarTrilha(trilha, novoStatus) {
    trilha.dataset.status = novoStatus;

    const badge = trilha.closest("tr").querySelector("[data-status-badge]");

    badge.textContent = novoStatus;
    badge.className = `badge pedido-status status-${novoStatus.toLowerCase()}`;

    if (novoStatus === "CANCELADO" || novoStatus === "EXPIRADO") {
        trilha.innerHTML = `
            <span class="text-secondary small">
                <i class="bi bi-lock me-1"></i>
                Estado final
            </span>
        `;
        return;
    }

    const indice = etapasPedido.indexOf(novoStatus);

    trilha.innerHTML = `
        <button type="button"
                class="btn btn-sm btn-outline-secondary pedido-seta"
                data-direcao="-1"
                aria-label="Retroceder etapa"
                ${indice === 0 ? "disabled" : ""}>
            <i class="bi bi-chevron-left"></i>
        </button>

        <button type="button"
                class="btn btn-sm btn-outline-danger pedido-seta"
                data-direcao="1"
                aria-label="Avançar etapa"
                ${indice === etapasPedido.length - 1 ? "disabled" : ""}>
            <i class="bi bi-chevron-right"></i>
        </button>

        <button type="button"
                class="btn btn-sm btn-outline-danger pedido-cancelar"
                data-status-destino="CANCELADO"
                title="Cancelar pedido">
            <i class="bi bi-x-circle"></i>
        </button>
    `;
}

async function enviarAtualizacao(trilha, novoStatus) {
    const url = trilha.dataset.url;

    const token = document.querySelector('meta[name="_csrf"]')?.content;
    const header = document.querySelector('meta[name="_csrf_header"]')?.content;

    const dados = new URLSearchParams();
    dados.append("novoStatus", novoStatus);

    const cabecalhos = {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json"
    };

    if (token && header) {
        cabecalhos[header] = token;
    }

    try {
        const resposta = await fetch(url, {
            method: "POST",
            headers: cabecalhos,
            body: dados.toString()
        });

        const respostaTexto = await resposta.text();

        console.log("Status HTTP:", resposta.status);
        console.log("Resposta do servidor:", respostaTexto);

        let resultado = {};

        try {
            resultado = JSON.parse(respostaTexto);
        } catch (erro) {
            console.error("A resposta não é um JSON válido:", erro);
        }

        if (!resposta.ok) {
            Swal.fire({
                icon: "error",
                title: "Não foi possível atualizar",
                text: resultado.erro || `Erro HTTP ${resposta.status}.`,
                confirmButtonText: "Entendi",
                confirmButtonColor: "#d90000"
            });
            return false;
        }

        atualizarTrilha(trilha, resultado.status);

        Swal.fire({
            icon: "success",
            title: "Status atualizado!",
            text: resultado.sucesso,
            timer: 2000,
            showConfirmButton: false
        });

        return true;

    } catch (erro) {
        console.error("Erro ao atualizar status:", erro);

        Swal.fire({
            icon: "error",
            title: "Erro de comunicação",
            text: "Não foi possível se comunicar com o servidor. Tente novamente.",
            confirmButtonText: "Entendi",
            confirmButtonColor: "#d90000"
        });

        return false;
    }
}

document.querySelectorAll(".pedido-trilha").forEach(trilha => {

    trilha.addEventListener("click", async event => {

        const botao = event.target.closest("button");

        if (!botao || botao.disabled) {
            return;
        }

        const statusAtual = trilha.dataset.status;
        let novoStatus;

        if (botao.dataset.direcao) {
            const indiceAtual = etapasPedido.indexOf(statusAtual);
            const direcao = Number(botao.dataset.direcao);

            novoStatus = etapasPedido[indiceAtual + direcao];

        } else if (botao.dataset.statusDestino) {
            novoStatus = botao.dataset.statusDestino;
        }

        if (!novoStatus) {
            return;
        }

        const resultado = await Swal.fire({
            icon: "warning",
            title: "Confirmar alteração?",
            text: `Deseja realmente alterar o status do pedido de ${statusAtual} para ${novoStatus}?`,
            showCancelButton: true,
            confirmButtonText: "Sim, alterar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#d90000",
            cancelButtonColor: "#6c757d",
            reverseButtons: true
        });

        if (!resultado.isConfirmed) {
            return;
        }

        const botoes = trilha.querySelectorAll("button");

        botoes.forEach(botao => {
            botao.disabled = true;
        });

        const sucesso = await enviarAtualizacao(trilha, novoStatus);

        if (!sucesso) {
            botoes.forEach(botao => {
                botao.disabled = false;
            });
        }
    });
});

// Mantém a validação das datas dos filtros.
const dataInicio = document.getElementById("dataInicio");
const dataFim = document.getElementById("dataFim");

if (dataInicio && dataFim) {
    dataInicio.addEventListener("change", () => {
        dataFim.min = dataInicio.value;
    });

    dataFim.addEventListener("change", () => {
        dataInicio.max = dataFim.value;
    });
}
