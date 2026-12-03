import { useState } from "react";
import Table from "react-bootstrap/Table";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import Form from "react-bootstrap/Form";
import Alert from "react-bootstrap/Alert";
import Badge from "react-bootstrap/Badge";
import Row from "react-bootstrap/Row";
import Col from "react-bootstrap/Col";
import { criarCaso, atualizarCaso, deletarCaso } from "../utils/api";

const FORM_INICIAL = {
  titulo: "",
  descricao: "",
  idade_paciente: "",
  sexo_paciente: "",
  status: "ABERTO",
  data_de_inicio: "",
  data_de_fim: ""
};

function formatarDataInput(data) {
  if (!data) return "";
  return String(data).slice(0, 10);
}

function formatarDataExibicao(data) {
  if (!data) return "-";
  const partes = String(data).slice(0, 10).split("-");
  if (partes.length !== 3) return data;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function renderStatusBadge(status) {
  if (status === "FECHADO") {
    return <Badge bg="secondary" pill>Fechado</Badge>;
  }
  if (status === "EM_ANDAMENTO") {
    return <Badge bg="warning" text="dark" pill>Em andamento</Badge>;
  }
  return <Badge bg="success" pill>Aberto</Badge>;
}

export default function Tabela({ casos, setCasos }) {
  const [modalFormAberto, setModalFormAberto] = useState(false);
  const [modalDetalhesAberto, setModalDetalhesAberto] = useState(false);
  const [casoSelecionado, setCasoSelecionado] = useState(null);
  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(FORM_INICIAL);
  const [erroForm, setErroForm] = useState("");
  const [salvando, setSalvando] = useState(false);

  function abrirModalCriar() {
    setEditandoId(null);
    setForm(FORM_INICIAL);
    setErroForm("");
    setModalFormAberto(true);
  }

  function abrirModalEditar(caso) {
    setEditandoId(caso.id_caso);
    setForm({
      titulo: caso.titulo || "",
      descricao: caso.descricao || "",
      idade_paciente: caso.idade_paciente ?? "",
      sexo_paciente: caso.sexo_paciente || "",
      status: caso.status || "ABERTO",
      data_de_inicio: formatarDataInput(caso.data_de_inicio),
      data_de_fim: formatarDataInput(caso.data_de_fim)
    });
    setErroForm("");
    setModalFormAberto(true);
  }

  function abrirModalDetalhes(caso) {
    setCasoSelecionado(caso);
    setModalDetalhesAberto(true);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((anterior) => ({ ...anterior, [name]: value }));
  }

  async function handleSalvar(e) {
    e.preventDefault();
    setErroForm("");
    setSalvando(true);

    const payload = {
      titulo: form.titulo,
      descricao: form.descricao,
      idade_paciente: form.idade_paciente !== "" ? Number(form.idade_paciente) : null,
      sexo_paciente: form.sexo_paciente || null,
      data_de_inicio: form.data_de_inicio,
      data_de_fim: form.data_de_fim || null,
      fk_usuario_id: 1,
      fk_especialidade_id: 1
    };

    if (editandoId) {
      payload.status = form.status;
    }

    try {
      if (editandoId) {
        const casoAtualizado = await atualizarCaso(editandoId, payload);
        setCasos((anteriores) =>
          anteriores.map((c) => (c.id_caso === editandoId ? casoAtualizado : c))
        );
      } else {
        const novoCaso = await criarCaso(payload);
        setCasos((anteriores) => [...anteriores, novoCaso]);
      }
      setModalFormAberto(false);
    } catch (error) {
      setErroForm(error.message || "Erro ao salvar o caso.");
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluir(id) {
    if (!window.confirm("Deseja realmente excluir este caso?")) {
      return;
    }

    try {
      await deletarCaso(id);
      setCasos((anteriores) => anteriores.filter((caso) => caso.id_caso !== id));
    } catch (error) {
      alert(error.message || "Erro ao excluir o caso.");
    }
  }

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="mb-0 fw-semibold">CASOS CLÍNICOS</h3>
          <small className="text-muted">
            {casos.length} {casos.length === 1 ? "registro" : "registros"}
          </small>
        </div>
        <Button variant="dark" className="px-3 rounded-3" onClick={abrirModalCriar}>
          + Novo Caso
        </Button>
      </div>

      <div className="tabela-wrapper">
        <Table hover responsive className="tabela-casos">
          <thead>
            <tr>
              <th style={{ width: "70px" }}>ID</th>
              <th>Título</th>
              <th style={{ width: "140px" }}>Status</th>
              <th style={{ width: "90px" }}>Idade</th>
              <th style={{ width: "80px" }}>Sexo</th>
              <th className="text-end" style={{ width: "230px" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {casos.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center text-muted py-4">
                  Nenhum caso cadastrado.
                </td>
              </tr>
            ) : (
              casos.map((caso) => (
                <tr key={caso.id_caso}>
                  <td className="text-muted">#{caso.id_caso}</td>
                  <td className="fw-medium">{caso.titulo}</td>
                  <td>{renderStatusBadge(caso.status)}</td>
                  <td>{caso.idade_paciente != null ? `${caso.idade_paciente} anos` : "-"}</td>
                  <td>{caso.sexo_paciente || "-"}</td>
                  <td className="text-end">
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      className="rounded-2"
                      onClick={() => abrirModalDetalhes(caso)}
                    >
                      Ver mais
                    </Button>
                    <Button
                      variant="outline-dark"
                      size="sm"
                      className="mx-2 rounded-2"
                      onClick={() => abrirModalEditar(caso)}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      className="rounded-2"
                      onClick={() => handleExcluir(caso.id_caso)}
                    >
                      Excluir
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </div>

      <Modal show={modalFormAberto} onHide={() => setModalFormAberto(false)} centered>
        <Form onSubmit={handleSalvar}>
          <Modal.Header closeButton className="border-bottom-0 pb-0">
            <Modal.Title className="fs-5 fw-semibold">
              {editandoId ? "Editar Caso" : "Novo Caso"}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {erroForm && <Alert variant="danger">{erroForm}</Alert>}

            <Form.Group className="mb-3">
              <Form.Label>Título *</Form.Label>
              <Form.Control
                type="text"
                name="titulo"
                value={form.titulo}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Descrição *</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="descricao"
                value={form.descricao}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Row>
              <Col sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Idade do Paciente</Form.Label>
                  <Form.Control
                    type="number"
                    name="idade_paciente"
                    min="0"
                    value={form.idade_paciente}
                    onChange={handleChange}
                  />
                </Form.Group>
              </Col>
              <Col sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Sexo do Paciente</Form.Label>
                  <Form.Select
                    name="sexo_paciente"
                    value={form.sexo_paciente}
                    onChange={handleChange}
                  >
                    <option value="">Não informado</option>
                    <option value="M">Masculino (M)</option>
                    <option value="F">Feminino (F)</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            {editandoId && (
              <Form.Group className="mb-3">
                <Form.Label>Status</Form.Label>
                <Form.Select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="ABERTO">ABERTO</option>
                  <option value="EM_ANDAMENTO">EM_ANDAMENTO</option>
                  <option value="FECHADO">FECHADO</option>
                </Form.Select>
              </Form.Group>
            )}

            <Row>
              <Col sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Data de Início *</Form.Label>
                  <Form.Control
                    type="date"
                    name="data_de_inicio"
                    value={form.data_de_inicio}
                    onChange={handleChange}
                    required
                  />
                </Form.Group>
              </Col>
              <Col sm={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Data de Fim</Form.Label>
                  <Form.Control
                    type="date"
                    name="data_de_fim"
                    value={form.data_de_fim}
                    onChange={handleChange}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="border-top-0 pt-0">
            <Button
              variant="light"
              onClick={() => setModalFormAberto(false)}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button variant="dark" type="submit" disabled={salvando}>
              {salvando ? "Salvando..." : "Salvar"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <Modal show={modalDetalhesAberto} onHide={() => setModalDetalhesAberto(false)} centered>
        <Modal.Header closeButton className="border-bottom-0 pb-0">
          <Modal.Title className="fs-5 fw-semibold">
            Caso #{casoSelecionado?.id_caso}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {casoSelecionado && (
            <>
              <div className="d-flex justify-content-between align-items-start mb-3">
                <h5 className="mb-0">{casoSelecionado.titulo}</h5>
                {renderStatusBadge(casoSelecionado.status)}
              </div>

              <p className="text-muted mb-3">{casoSelecionado.descricao}</p>

              <Row className="g-2 bg-light p-3 rounded-3">
                <Col xs={6}>
                  <small className="text-muted d-block">Idade</small>
                  <span>{casoSelecionado.idade_paciente != null ? `${casoSelecionado.idade_paciente} anos` : "Não informada"}</span>
                </Col>
                <Col xs={6}>
                  <small className="text-muted d-block">Sexo</small>
                  <span>{casoSelecionado.sexo_paciente || "Não informado"}</span>
                </Col>
                <Col xs={6}>
                  <small className="text-muted d-block">Data de Início</small>
                  <span>{formatarDataExibicao(casoSelecionado.data_de_inicio)}</span>
                </Col>
                <Col xs={6}>
                  <small className="text-muted d-block">Data de Fim</small>
                  <span>{formatarDataExibicao(casoSelecionado.data_de_fim)}</span>
                </Col>
              </Row>
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="border-top-0 pt-0">
          <Button variant="dark" onClick={() => setModalDetalhesAberto(false)}>
            Fechar
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}