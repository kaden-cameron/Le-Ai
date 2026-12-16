export const metadata = { title: "Privacidade — Lê Pra Mim" };

export default function Privacidade() {
  return (
    <>
      <h1>Privacidade e seus dados</h1>
      <p className="notice">
        Versão inicial (MVP). Prazos exatos de guarda, empresas que processam dados e o responsável legal (controlador) ainda serão definidos pelo projeto e
        publicados aqui antes do lançamento público.
      </p>
      <h2>Sem conta</h2>
      <ul>
        <li>Você não precisa se cadastrar para usar.</li>
        <li>O documento é lido na memória do servidor só para a análise. Arquivos temporários (usados para ler fotos) são apagados logo em seguida.</li>
        <li>Não guardamos o documento, a análise nem as perguntas no nosso banco de dados.</li>
        <li>O resultado fica só no seu navegador, nesta aba. Ao fechar ou recarregar a página, ele some.</li>
      </ul>
      <h2>Com conta (opcional)</h2>
      <ul>
        <li>Você escolhe se quer salvar a análise e, separadamente, se quer guardar o arquivo original.</li>
        <li>Somente você consegue ver o que salvou. O acesso é bloqueado para outras pessoas no próprio banco de dados.</li>
        <li>Você pode apagar uma análise, todas elas ou a conta inteira a qualquer momento, em “Minhas análises”.</li>
      </ul>
      <h2>Dados sensíveis</h2>
      <ul>
        <li>Antes de enviar o texto para a inteligência artificial (quando ela estiver ligada) ou de salvar, tentamos esconder CPF, CNPJ, RG, telefone, e-mail, CEP e números de conta. Isso reduz o risco, mas pode falhar com fotos de baixa qualidade.</li>
        <li>Seus documentos não são usados para treinar inteligência artificial. Quando a IA estiver ligada, o texto mascarado é enviado ao fornecedor contratado. Ele só pode ser escolhido se tiver regras contratuais contra treino e retenção prolongada.</li>
      </ul>
      <h2>Seus direitos (LGPD)</h2>
      <p>Pela Lei Geral de Proteção de Dados (Lei 13.709/2018), você pode pedir acesso, correção e exclusão dos seus dados. Use os botões de exclusão em “Minhas análises”.</p>
    </>
  );
}
