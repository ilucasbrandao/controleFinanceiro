const tbody = document.querySelector("#tabelaItens"); // TBODY - TABELA
const descItem = document.querySelector("#descricao"); // DESCRIÇÃO DO LANÇAMENTO
const valor = document.querySelector("#valor"); // VALOR NO CAMPO (valor do item)
const tipo = document.querySelector("#tipo"); // TIPO DE LANÇAMENTO (entrada ou saida);
const data = document.querySelector("#data"); // DATA DO LANÇAMENTO
const btNovo = document.querySelector("#adicionar"); // BOTÃO PARA ADICIONAR
const filtroTipo = document.querySelector("#filtro"); // FILTRO PARA SELECIONAR ENTRADA E SAIDA
const filtroData = document.querySelector("#filtroData"); // FILTRO PARA SELECIONAR DATA
const incomes = document.querySelector(".incomes"); // RECEITA
const expenses = document.querySelector(".expenses"); // DESPESAS
const total = document.querySelector(".total"); // TOTAL (!= receita e despesa)
const dataDiaAtual = document.querySelector(".dataDiaAtual"); // DATA ATUAL
const modalEditar = document.getElementById("modalEditar");
const editDescricao = document.getElementById("editDescricao");
const editValor = document.getElementById("editValor");
const editTipo = document.getElementById("editTipo");
const editData = document.getElementById("editData");
const btnSalvar = document.getElementById("btnSalvar");
const btnCancelar = document.getElementById("btnCancelar");

let itens = [];
let editIndex = null;

// geração da data atual
function exibirDataHoje() {
  const hoje = new Date();
  const dataFormatada = hoje.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  dataDiaAtual.textContent = `Movimentação de: ${dataFormatada}`;
}

btNovo.onclick = () => {
  if (!descItem.value || !valor.value || !tipo.value || !data.value) {
    alert("Preencha todos os campos");
    descItem.value = "";
    valor.value = "";
    tipo.value = "entrada";
    descItem.focus();
    return;
  }

  const agora = new Date();
  const horaFormatada = agora.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  itens.push({
    desc: descItem.value,
    valor: parseFloat(valor.value).toFixed(2),
    tipo: tipo.value,
    data: data.value,
    hora: horaFormatada,
  });

  setItensBD();
  loadItens();

  descItem.value = "";
  valor.value = "";
  tipo.value = "entrada";
  data.value = "";
};

function insertItem(item, index) {
  const tr = document.createElement("tr");
  const dataFormatada = new Date(item.data + "T00:00:00").toLocaleDateString(
    "pt-BR"
  );
  const hora = item.hora || "--:--";

  tr.innerHTML = `
        <td>${item.desc}</td>
        <td>${Number(item.valor).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        })}</td>
        <td class="colunaTipo">
            ${
              item.tipo === "entrada"
                ? '<i class="bx bxs-chevron-up-circle entrada-icon"></i>'
                : '<i class="bx bxs-chevron-down-circle saida-icon"></i>'
            }
        </td>
        <td>${dataFormatada} ${hora}</td>
        <td class="colunaAcao">
            <button type="button" onclick="abrirModalEdicao(${index})" title="Editar"><i class="bx bx-edit"></i></button>
            <button type="button" onclick="deleteItem(${index})" title="Excluir"><i class="bx bx-trash"></i></button>
        </td>
    `;

  tbody.appendChild(tr);
}

function loadItens() {
  itens = getItensBD();
  tbody.innerHTML = "";

  const tipoSelecionado = filtroTipo.value;
  const dataSelecionada = filtroData.value;

  itens.forEach((item, index) => {
    const correspondeTipo =
      tipoSelecionado === "todos" || item.tipo === tipoSelecionado;
    const correspondeData = !dataSelecionada || item.data === dataSelecionada;

    if (correspondeTipo && correspondeData) {
      insertItem(item, index);
    }
  });

  getTotal();
}

function deleteItem(index) {
  if (!confirm("Deseja realmente excluir este item?")) return;
  itens.splice(index, 1);
  setItensBD();
  loadItens();
}

function getTotal() {
  const entradas = itens
    .filter((item) => item.tipo === "entrada")
    .reduce((acc, cur) => acc + Number(cur.valor), 0);
  const saidas = itens
    .filter((item) => item.tipo === "saida")
    .reduce((acc, cur) => acc + Number(cur.valor), 0);
  const saldo = entradas - saidas;

  incomes.innerHTML = entradas.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  expenses.innerHTML = saidas.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  total.innerHTML = saldo.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function abrirModalEdicao(index) {
  if (typeof index !== "number" || !itens[index]) return;
  const item = itens[index];
  editDescricao.value = item.desc;
  editValor.value = item.valor;
  editTipo.value = item.tipo;
  editData.value = item.data;
  editIndex = index;
  modalEditar.style.display = "flex";
}

btnCancelar.onclick = () => {
  modalEditar.style.display = "none";
  editIndex = null;
};

window.onclick = (event) => {
  if (event.target === modalEditar) {
    modalEditar.style.display = "none";
    editIndex = null;
  }
};

btnSalvar.onclick = () => {
  if (
    !editDescricao.value ||
    !editValor.value ||
    !editTipo.value ||
    !editData.value
  ) {
    alert("Preencha todos os campos");
    return;
  }

  const itemAnterior = itens[editIndex];

  itens[editIndex] = {
    desc: editDescricao.value,
    valor: parseFloat(editValor.value).toFixed(2),
    tipo: editTipo.value,
    data: editData.value,
    hora:
      itemAnterior.hora ||
      new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
  };

  setItensBD();
  loadItens();

  modalEditar.style.display = "none";
  editIndex = null;
};

filtroTipo.addEventListener("change", loadItens);
filtroData.addEventListener("change", loadItens);

// GERAR PDF
async function gerarPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  let y = 20;

  doc.setFont("calibri", "bold");
  doc.setFontSize(16);
  doc.text("Relatório Financeiro", 20, y);
  y += 10;

  doc.setFont("calibri", "normal");
  doc.setFontSize(12);

  const tipoSelecionado = filtroTipo.value;
  const dataSelecionada = filtroData.value;

  // Cabeçalho da tabela
  doc.text("Descrição", 20, y);
  doc.text("Valor", 80, y);
  doc.text("Tipo", 120, y);
  doc.text("Data/Hora", 150, y);
  y += 8;

  let entradas = 0,
    saidas = 0;

  itens.forEach((item) => {
    const correspondeTipo =
      tipoSelecionado === "todos" || item.tipo === tipoSelecionado;
    const correspondeData = !dataSelecionada || item.data === dataSelecionada;

    if (correspondeTipo && correspondeData) {
      const dataHora =
        new Date(item.data + "T00:00:00").toLocaleDateString("pt-BR") +
        " " +
        (item.hora || "--:--");
      const valor = Number(item.valor).toFixed(2).replace(".", ",");

      doc.text(item.desc, 20, y);
      doc.text(`R$ ${valor}`, 80, y);
      doc.text(item.tipo === "entrada" ? "Entrada" : "Saída", 120, y);
      doc.text(dataHora, 150, y);
      y += 8;

      if (item.tipo === "entrada") entradas += Number(item.valor);
      else saidas += Number(item.valor);

      // Quebra de página
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
    }
    // Adiciona data/hora no rodapé do PDF
    const dataHora = new Date().toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    doc.setFontSize(10);
    doc.text(`Emitido em: ${dataHora}`, 20, 290); // perto do rodapé
  });

  const saldo = entradas - saidas;

  y += 10;
  doc.setFont("helvetica", "bold");
  doc.text("Resumo Financeiro:", 20, y);
  y += 8;
  doc.setFont("helvetica", "normal");

  doc.text(
    `Total de Entradas: R$ ${entradas.toFixed(2).replace(".", ",")}`,
    20,
    y
  );
  y += 8;
  doc.text(`Total de Saídas: R$ ${saidas.toFixed(2).replace(".", ",")}`, 20, y);
  y += 8;
  doc.text(`Saldo Final: R$ ${saldo.toFixed(2).replace(".", ",")}`, 20, y);

  doc.save("relatorio-financeiro.pdf");
}

// IMPRIMIR ARQUIVO
document.getElementById("btnImprimir").addEventListener("click", () => {
  const botoes = document.querySelector(".acoes-impressao");
  const novoItem = document.querySelector(".novoItem");
  const filtros = document.querySelector(".divFiltro");

  botoes.style.display = "none";
  novoItem.style.display = "none";
  filtros.style.display = "none";

  // adiciona data/hora no atributo do body
  const agora = new Date();
  const formatado = agora.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  document.body.setAttribute("data-print-time", formatado);

  setTimeout(() => {
    window.print();
    botoes.style.display = "flex";
    novoItem.style.display = "flex";
    filtros.style.display = "flex";
  }, 100);
});

const getItensBD = () => JSON.parse(localStorage.getItem("db_itens")) ?? [];
const setItensBD = () =>
  localStorage.setItem("db_itens", JSON.stringify(itens));

exibirDataHoje();
loadItens();
