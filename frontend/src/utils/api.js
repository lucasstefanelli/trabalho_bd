const url = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function tratarResposta(resposta) {
  const dados = await resposta.json();
  if (!resposta.ok) {
    throw new Error(dados.erro || "Erro na requisição.");
  }
  return dados;
}

export async function listarCasos() {
  const resposta = await fetch(`${url}/casos`);
  return tratarResposta(resposta);
}

export async function buscarCasoPorId(id) {
  const resposta = await fetch(`${url}/casos/${id}`);
  return tratarResposta(resposta);
}

export async function criarCaso(dados) {
  const resposta = await fetch(`${url}/casos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados)
  });
  return tratarResposta(resposta);
}

export async function atualizarCaso(id, dados) {
  const resposta = await fetch(`${url}/casos/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados)
  });
  return tratarResposta(resposta);
}

export async function deletarCaso(id) {
  const resposta = await fetch(`${url}/casos/${id}`, {
    method: "DELETE"
  });
  return tratarResposta(resposta);
}