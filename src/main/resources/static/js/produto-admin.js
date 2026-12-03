const formProduto = document.getElementById("formProduto");
const idInput = document.getElementById("id");
const nomeInput = document.getElementById("name");
const descricaoInput = document.getElementById("description");
const precoInput = document.getElementById("price");
const estoqueInput = document.getElementById("stock");
const arquivosInput = document.getElementById("arquivos");
const imagensContainer = document.getElementById("imagensExistentes");
const erroNome = document.getElementById("erroNome");
const btnSalvar = document.getElementById("btnSalvar");

let nomeValido = false;
let sequenciaValidacao = 0;
let nomeOriginal = "";

async function verificarNome() {
    const sequenciaAtual = ++sequenciaValidacao;
    const nome = nomeInput.value.trim();
    const produtoId = idInput.value;

    if (!nome) {
        nomeValido = false;
        erroNome.textContent = "O nome é obrigatório.";
        btnSalvar.disabled = true;
        return false;
    }

    const params = new URLSearchParams({ nome });

    if (produtoId) {
        params.set("id", produtoId);
    }

    btnSalvar.disabled = true;
    erroNome.textContent = "Verificando nome...";

    try {
        const response = await fetch(
            `/admin/produtos/existe?${params.toString()}`
        );

        if (!response.ok) {
            throw new Error("Falha ao verificar o nome.");
        }

        const existe = await response.json();

        // Ignora respostas antigas de consultas anteriores.
        if (sequenciaAtual !== sequenciaValidacao) {
            return false;
        }

        if (existe) {
            nomeValido = false;
            erroNome.textContent = "Já existe um produto com esse nome.";
            btnSalvar.disabled = true;
            return false;
        }

        nomeValido = true;
        erroNome.textContent = "";
        btnSalvar.disabled = false;

        return true;

    } catch (erro) {
        if (sequenciaAtual === sequenciaValidacao) {
            nomeValido = false;
            erroNome.textContent = "Não foi possível verificar o nome. Tente novamente.";
            btnSalvar.disabled = true;
        }

        console.error(erro);
        return false;
    }
}

nomeInput.addEventListener("input", () => {
    verificarNome();
});

function limparErros() {
    document.querySelectorAll(
        "#formProduto .text-danger"
    ).forEach(elemento => {
        elemento.textContent = "";
    });
}

function novoProduto() {
    sequenciaValidacao++;

    formProduto.reset();
    idInput.value = "";
    imagensContainer.innerHTML = "";
    nomeOriginal = "";
    nomeValido = false;
    btnSalvar.disabled = true;

    limparErros();

    // A validação será executada após o preenchimento do nome.
}

async function editarProduto(botao) {
    sequenciaValidacao++;

    formProduto.reset();
    limparErros();

    const produtoId = botao.dataset.id;

    idInput.value = produtoId;
    nomeInput.value = botao.dataset.name || "";
    descricaoInput.value = botao.dataset.description || "";
    precoInput.value = botao.dataset.price || "";
    estoqueInput.value = botao.dataset.stock || "";

    nomeOriginal = nomeInput.value.trim();
    imagensContainer.innerHTML = "";

    nomeValido = false;
    btnSalvar.disabled = true;

    try {
        const response = await fetch(
            `/admin/produtos/${produtoId}/imagens`
        );

        if (!response.ok) {
            throw new Error("Não foi possível carregar as imagens.");
        }

        const imagens = await response.json();

        imagens.forEach(img => {
            const item = document.createElement("div");
            item.className = "d-flex align-items-center gap-2 mb-2";
            item.dataset.imagemId = img.id;

            const imagem = document.createElement("img");
            imagem.src = `/uploads/${encodeURIComponent(img.nomeArquivo)}`;
            imagem.width = 80;
            imagem.height = 80;
            imagem.className = "rounded";
            imagem.alt = "Imagem do produto";
            imagem.style.objectFit = "cover";

            const botaoExcluir = document.createElement("button");
            botaoExcluir.type = "button";
            botaoExcluir.className = "btn btn-danger btn-sm";
            botaoExcluir.innerHTML = '<i class="bi bi-trash"></i>';
            botaoExcluir.addEventListener("click", () => excluirImagem(img.id));

            item.append(imagem, botaoExcluir);
            imagensContainer.appendChild(item);
        });

        await verificarNome();

    } catch (erro) {
        console.error(erro);

        Swal.fire(
            "Erro",
            "Não foi possível carregar as imagens do produto.",
            "error"
        );
    }
}

document.querySelectorAll(".btn-editar").forEach(botao => {
    botao.addEventListener("click", () => editarProduto(botao));
});

async function excluirImagem(id) {
    const resultado = await Swal.fire({
        title: "Excluir imagem?",
        text: "Essa ação não poderá ser desfeita.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Excluir",
        cancelButtonText: "Cancelar"
    });

    if (!resultado.isConfirmed) {
        return;
    }

    try {
        const response = await fetch(
            `/admin/produtos/imagem/delete/${id}`,
            {
                method: "DELETE",
                headers: {
                    [document.querySelector('meta[name="_csrf_header"]')?.content || "X-CSRF-TOKEN"]:
                        document.querySelector('meta[name="_csrf"]')?.content || ""
                }
            }
        );

        if (!response.ok) {
            throw new Error("Não foi possível excluir a imagem.");
        }

        document.querySelector(`[data-imagem-id="${id}"]`)?.remove();

        Swal.fire({
            title: "Imagem excluída!",
            icon: "success",
            timer: 1500,
            showConfirmButton: false
        });

    } catch (erro) {
        console.error(erro);

        Swal.fire(
            "Erro",
            "Não foi possível excluir a imagem.",
            "error"
        );
    }
}

function validarFormulario() {
    let valido = true;

    document.getElementById("erroDescricao").textContent = "";
    document.getElementById("erroPreco").textContent = "";
    document.getElementById("erroEstoque").textContent = "";
    document.getElementById("erroImagem").textContent = "";

    if (!nomeInput.value.trim()) {
        erroNome.textContent = "O nome é obrigatório.";
        valido = false;
    }

    if (!descricaoInput.value.trim()) {
        document.getElementById("erroDescricao").textContent =
            "A descrição é obrigatória.";
        valido = false;
    }

    const preco = Number(precoInput.value);

    if (precoInput.value === "" || !Number.isFinite(preco) || preco <= 0) {
        document.getElementById("erroPreco").textContent =
            "O preço deve ser maior que zero.";
        valido = false;
    }

    const estoque = Number(estoqueInput.value);

    if (
        estoqueInput.value === "" ||
        !Number.isInteger(estoque) ||
        estoque < 0
    ) {
        document.getElementById("erroEstoque").textContent =
            "O estoque deve ser um número inteiro maior ou igual a zero.";
        valido = false;
    }

    const imagensExistentes = imagensContainer.querySelectorAll("[data-imagem-id]");

    if (arquivosInput.files.length === 0 && imagensExistentes.length === 0) {
        document.getElementById("erroImagem").textContent =
            "O produto deve possuir ao menos uma imagem.";
        valido = false;
    }

    return valido;
}

formProduto.addEventListener("submit", async function(evento) {
    evento.preventDefault();

    if (!validarFormulario()) {
        return;
    }

    const nomeEstaValido = await verificarNome();

    if (!nomeEstaValido || !validarFormulario()) {
        return;
    }

    // A submissão normal do formulário será feita somente após as validações.
    formProduto.submit();
});

document.querySelectorAll(".btn-excluir").forEach(botao => {
    botao.addEventListener("click", async function(evento) {
        evento.preventDefault();

        const resultado = await Swal.fire({
            title: "Tem certeza?",
            text: "O produto será excluído permanentemente.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sim, excluir",
            cancelButtonText: "Cancelar"
        });

        if (resultado.isConfirmed) {
            window.location.href = this.href;
        }
    });
});

const params = new URLSearchParams(window.location.search);

if (params.get("sucesso") === "cadastrado") {
    Swal.fire({
        title: "Produto cadastrado!",
        text: "O produto foi criado com sucesso.",
        icon: "success"
    });
}

if (params.get("sucesso") === "editado") {
    Swal.fire({
        title: "Produto atualizado!",
        text: "As alterações foram salvas.",
        icon: "success"
    });
}