import { useEffect, useState } from "react";
import Container from "react-bootstrap/Container";
import Alert from "react-bootstrap/Alert";
import Spinner from "react-bootstrap/Spinner";
import Tabela from "./components/Tabela";
import { listarCasos } from "./utils/api";
import "./App.css";

function App() {
  const [casos, setCasos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarDados() {
      try {
        const dados = await listarCasos();
        setCasos(dados);
      } catch (error) {
        setErro(error.message || "Erro ao carregar os casos.");
      } finally {
        setCarregando(false);
      }
    }
    carregarDados();
  }, []);

  return (
    <Container className="py-5" style={{ maxWidth: "1000px" }}>
      {erro && <Alert variant="danger" className="rounded-3">{erro}</Alert>}

      {carregando ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="secondary" />
        </div>
      ) : (
        <Tabela casos={casos} setCasos={setCasos} />
      )}
    </Container>
  );
}

export default App;