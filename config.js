// Configuração do site. Tudo o que muda sem mexer no código fica aqui.

// O endereço oficial é recorraja.olimpoit.com.br; o espelho antigo do GitHub Pages redireciona para lá
// mantendo a página e os parâmetros (links de pedidos já enviados continuam funcionando).
if (/\.github\.io$/.test(location.hostname)) {
  location.replace("https://recorraja.olimpoit.com.br" + location.pathname.replace(/^\/recorra-ja/, "") + location.search + location.hash);
}

window.RECORRA_CONFIG = {
  marca: "Recorra Já",

  // Base dos webhooks do n8n (workflows "Recorra Já 1 a 5" ativos).
  // Os endpoints usados são: /recorra-ja/diagnostico, /recorra-ja/pedido e /recorra-ja/dados.
  // Vazio = o formulário manda o pedido direto para o contato (modo sem IA).
  n8nBase: "https://n8n.olimpoit.com.br/webhook",

  // WhatsApp de atendimento, só números com DDI e DDD (ex.: 5511999998888). Vazio = contato por e-mail.
  whatsapp: "5511970774334",

  // Preços exibidos na página (o valor cobrado vem do backend em planos.json — mantenha iguais).
  planos: {
    simples: { nome: "Defesa Simples", preco: 49.90, descricao: "Infrações leves, médias e graves sem risco à CNH." },
    gravissima: { nome: "Gravíssima / CNH Provisória", preco: 97, descricao: "Gravíssimas ou qualquer multa com CNH provisória." },
    suspensao: { nome: "Contra Suspensão da CNH", preco: 197, descricao: "Lei Seca, recusa ao bafômetro, velocidade +50%, pontos." }
  },

  // Meta Pixel (opcional). Vazio = desativado.
  metaPixelId: "",

  // Google Ads (opcional). Vazio = desativado.
  // id: o código da conta no formato "AW-123456789".
  // conversaoCompra e conversaoLead: o rótulo de cada ação de conversão criada no Google Ads
  // (a parte depois da barra em "AW-123456789/AbCdEfGhIj"). Compra = pagamento confirmado;
  // Lead = pedido de análise grátis enviado.
  googleAds: { id: "", conversaoCompra: "", conversaoLead: "" },

  // Dados do responsável, exibidos no aviso do formulário, no rodapé, na seção "Sobre", nos termos e na privacidade.
  // Ao mudar algo aqui, atualize também os mesmos dados gravados em index.html, privacidade.html e termos.html.
  // razaoSocial: o nome que consta no CNPJ. endereco e telefone: os que você quer exibir publicamente.
  empresa: {
    nomeFantasia: "OlimpoIT",
    razaoSocial: "61.824.551 MARCELO HENRIQUE DE OLIVEIRA CAMILO",
    cnpj: "61.824.551/0001-64",
    endereco: "Av. Presidente João Goulart, 1, Umuarama, Osasco/SP, CEP 06036-048",
    telefone: "(11) 97077-4334",
    email: "contato@olimpoit.com.br"
  }
};
