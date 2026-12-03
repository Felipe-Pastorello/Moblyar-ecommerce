const categoriaModal = document.getElementById("categoriaModal");
const formCategoria = document.getElementById("formCategoria");
const categoriaIdInput = document.getElementById("categoriaId");
const nomeInput = document.getElementById("categoriaNome");
const erroNome = document.getElementById("erroNome");
const btnSalvar = document.getElementById("btnSalvar");

let nomeValido = false;
let validacaoAtual = 0;

document.querySelectorAll(".btn-editar").forEach(btn => {
    btn.addEventListener("click", function () {
        categoriaIdInput.value = this.dataset.id;
        nomeInput.value = this.dataset.nome;
        erroNome.textContent = "";
        btnSalvar.disabled = false;
        nomeValido = true;
    });
});

function novaCategoria() {
    categoriaIdInput.value = "";
    nomeInput.value = "";
    erroNome.textContent = "";
    btnSalvar.disabled = false;
    nomeValido = false;
    validacaoAtual++;
}

nomeInput.addEventListener("input", async () => {
    const nome = nomeInput.value.trim();
    const id = categoriaIdInput.value;
    const validacao = ++validacaoAtual;

    if (!nome) {
        erroNome.textContent = "O nome é obrigatório.";
        btnSalvar.disabled = true;
        nomeValido = false;
        return;
    }

    btnSalvar.disabled = true;
    erroNome.textContent = "Verificando nome...";

    try {
        const params = new URLSearchParams({ nome });

        if (id) {
            params.set("id", id);
        }

        const response = await fetch(
            `/admin/categorias/existe?${params.toString()}`
        );

        if (!response.ok) {
            throw new Error("Falha ao verificar o nome.");
        }

        const existe = await response.json();

        if (validacao !== validacaoAtual) {
            return;
        }

        if (existe) {
            erroNome.textContent = "Já existe uma categoria com esse nome.";
            btnSalvar.disabled = true;
            nomeValido = false;
        } else {
            erroNome.textContent = "";
            btnSalvar.disabled = false;
            nomeValido = true;
        }
    } catch (error) {
        if (validacao !== validacaoAtual) {
            return;
        }

        erroNome.textContent = "Não foi possível validar o nome. Tente novamente.";
        btnSalvar.disabled = true;
        nomeValido = false;
    }
});

formCategoria.addEventListener("submit", function (event) {
    if (!nomeInput.value.trim() || !nomeValido) {
        event.preventDefault();

        if (!nomeInput.value.trim()) {
            erroNome.textContent = "O nome é obrigatório.";
        } else if (!erroNome.textContent) {
            erroNome.textContent = "Aguarde a validação do nome.";
        }
    }
});

categoriaModal.addEventListener("hidden.bs.modal", () => {
    erroNome.textContent = "";
});
