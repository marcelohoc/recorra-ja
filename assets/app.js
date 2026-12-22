(function () {
  "use strict";

  var C = window.RECORRA_CONFIG || {};
  var $ = function (id) { return document.getElementById(id); };
  var TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  var MAX_PDF = 10 * 1024 * 1024;
  var TIMEOUT_MS = 240000;

  // ---------- utilidades ----------
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function reais(v) { var n = Number(v); return "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function soDigitos(s) { return String(s || "").replace(/\D/g, ""); }
  // Sem WhatsApp configurado, o contato cai no e-mail para nenhum lead se perder.
  var CANAL = C.whatsapp ? "WhatsApp" : "e-mail";
  function linkWhats(msg) {
    if (C.whatsapp) return "https://wa.me/" + soDigitos(C.whatsapp) + "?text=" + encodeURIComponent(msg);
    var email = (C.empresa || {}).email;
    if (!email) return null;
    return "mailto:" + email + "?subject=" + encodeURIComponent("Recorra Já — análise de multa") + "&body=" + encodeURIComponent(msg);
  }
  function guardar(chave, valor) { try { sessionStorage.setItem(chave, JSON.stringify(valor)); } catch (e) {} }
  function ler(chave) { try { return JSON.parse(sessionStorage.getItem(chave)); } catch (e) { return null; } }
  function pixel(evento, dados) { try { if (window.fbq) window.fbq("track", evento, dados || {}); } catch (e) {} }
  function dataBR(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || "";
    var p = iso.split("-"); return p[2] + "/" + p[1] + "/" + p[0];
  }

  // ---------- UTM ----------
  (function () {
    var q = new URLSearchParams(location.search), utm = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"].forEach(function (k) {
      if (q.get(k)) utm[k] = q.get(k);
    });
    if (Object.keys(utm).length) guardar("rj_utm", utm);
  })();

  // ---------- Meta Pixel (opcional) ----------
  if (C.metaPixelId) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", C.metaPixelId);
    window.fbq("track", "PageView");
  }

  // Google Ads (opcional): carregado só se configurado
  var GA = C.googleAds || {};
  if (GA.id) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    var sg = document.createElement("script"); sg.async = true;
    sg.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA.id);
    document.head.appendChild(sg);
    window.gtag("js", new Date());
    window.gtag("config", GA.id);
  }
  function conversaoGoogle(rotulo, dados) {
    try {
      if (!GA.id || !rotulo || !window.gtag) return;
      var p = dados || {}; p.send_to = GA.id + "/" + rotulo;
      window.gtag("event", "conversion", p);
    } catch (e) {}
  }

  // ---------- Planos ----------
  var lista = $("lista-planos");
  if (lista && C.planos) {
    var extras = {
      simples: ["Defesa prévia ou recurso, conforme a fase da sua notificação", "Pedido de advertência por escrito quando cabível", "Guia de onde e como protocolar"],
      gravissima: ["Tudo do plano Simples", "Para infrações gravíssimas e CNH provisória"],
      suspensao: ["Defesa no processo de suspensão ou em infração que suspende a CNH", "Pedido de efeito suspensivo quando for recurso (art. 285)"]
    };
    lista.innerHTML = ["simples", "gravissima", "suspensao"].map(function (id) {
      var p = C.planos[id]; if (!p) return "";
      return '<article class="plano' + (id === "gravissima" ? " popular" : "") + '">' +
        "<h3>" + esc(p.nome) + "</h3>" +
        '<div class="preco">' + esc(reais(p.preco)) + " <small>à vista</small></div>" +
        "<p>" + esc(p.descricao) + "</p>" +
        "<ul>" + extras[id].map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
        '<a class="btn btn-sec btn-bloco" href="#analisar">Começar pela análise grátis</a>' +
        "</article>";
    }).join("");
  }

  // ---------- Rodapé e WhatsApp ----------
  var emp = C.empresa || {};
  var partesEmpresa = [];
  if (emp.razaoSocial) partesEmpresa.push(esc(emp.nomeFantasia ? emp.nomeFantasia + " (" + emp.razaoSocial + ")" : emp.razaoSocial));
  if (emp.cnpj) partesEmpresa.push("CNPJ " + esc(emp.cnpj));
  if (emp.endereco) partesEmpresa.push(esc(emp.endereco));
  if (emp.telefone) partesEmpresa.push("Tel. " + esc(emp.telefone));
  if (emp.email) partesEmpresa.push('<a href="mailto:' + esc(emp.email) + '">' + esc(emp.email) + "</a>");
  if ($("dados-empresa")) $("dados-empresa").innerHTML = partesEmpresa.join(" · ");
  if ($("empresa-sobre")) $("empresa-sobre").innerHTML = "<b>Empresa responsável:</b> " + partesEmpresa.join(" · ");
  if (emp.razaoSocial) document.querySelectorAll(".emp-nome").forEach(function (el) { el.textContent = emp.razaoSocial; });
  var wf = $("whats-flutuante");
  if (wf && C.whatsapp) {
    wf.href = linkWhats("Olá! Recebi uma multa e quero saber se dá para recorrer.");
    wf.target = "_blank"; wf.rel = "noopener"; wf.hidden = false;
  }

  // ---------- Formulário ----------
  var form = $("form");
  if (!form) return;

  var arquivoProcessado = null; // { media_type, data(base64), nome }

  $("whatsapp").addEventListener("input", function (e) {
    var d = soDigitos(e.target.value);
    if (d.length > 11 && d.indexOf("55") === 0) d = d.slice(2); // aceita +55 colado ou digitado
    d = d.slice(0, 11);
    var out = d;
    if (d.length > 2) out = "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length > 7) out = "(" + d.slice(0, 2) + ") " + d.slice(2, d.length - 4) + "-" + d.slice(-4);
    e.target.value = out;
  });

  function lerComoBase64(blob) {
    return new Promise(function (ok, falha) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(",")[1]); };
      r.onerror = falha;
      r.readAsDataURL(blob);
    });
  }

  // Reduz fotos grandes para no máximo 2000px (mantém legível e deixa o envio rápido no 4G)
  function comprimirImagem(arquivo) {
    return new Promise(function (ok) {
      var url = URL.createObjectURL(arquivo), img = new Image();
      img.onload = function () {
        var max = 2000, w = img.naturalWidth, h = img.naturalHeight, f = Math.min(1, max / Math.max(w, h));
        var cv = document.createElement("canvas");
        cv.width = Math.round(w * f); cv.height = Math.round(h * f);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        cv.toBlob(function (b) { ok(b ? { blob: b, tipo: "image/jpeg" } : null); }, "image/jpeg", 0.88);
      };
      img.onerror = function () { URL.revokeObjectURL(url); ok(null); };
      img.src = url;
    });
  }

  $("arquivo").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    arquivoProcessado = null;
    $("upload").classList.remove("ok");
    $("arquivo-nome").hidden = true;
    if (!f) return;
    mostrarErro("");
    var etiqueta = $("arquivo-nome");
    etiqueta.textContent = "Preparando " + f.name + "…"; etiqueta.hidden = false;

    var pronto;
    if (f.type === "application/pdf") {
      if (f.size > MAX_PDF) { mostrarErro("O PDF passa de 10 MB. Tire uma foto da notificação ou envie um PDF menor."); etiqueta.hidden = true; return; }
      pronto = lerComoBase64(f).then(function (b64) { return { media_type: "application/pdf", data: b64 }; });
    } else {
      pronto = comprimirImagem(f).then(function (r) {
        if (r) return lerComoBase64(r.blob).then(function (b64) { return { media_type: r.tipo, data: b64 }; });
        if (TIPOS_IMAGEM.indexOf(f.type) >= 0) return lerComoBase64(f).then(function (b64) { return { media_type: f.type, data: b64 }; });
        throw new Error("formato");
      });
    }
    pronto.then(function (a) {
      a.nome = f.name; arquivoProcessado = a;
      etiqueta.textContent = "✓ " + f.name + " pronto para análise";
      $("upload").classList.add("ok");
    }).catch(function () {
      etiqueta.hidden = true;
      mostrarErro("Não conseguimos abrir esse arquivo. Envie uma foto (JPG ou PNG) ou um PDF da notificação.");
    });
  });

  function mostrarErro(msg) {
    var el = $("erro"); el.textContent = msg; el.hidden = !msg;
    if (msg) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function painel(qual) {
    ["painel-form", "painel-carregando", "painel-resultado"].forEach(function (id) { $(id).hidden = id !== qual; });
    $("analisar").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  var timerEtapas = null;
  function animarEtapas() {
    var itens = $("etapas").querySelectorAll("li"), i = 0;
    itens.forEach(function (li) { li.className = ""; });
    itens[0].className = "ativa";
    timerEtapas = setInterval(function () {
      if (i < itens.length - 1) { itens[i].className = "feita"; i++; itens[i].className = "ativa"; }
    }, 9000);
  }

  function coletar() {
    var outra = form.querySelector("input[name=outra]:checked");
    return {
      nome: $("nome").value.trim(),
      email: $("email").value.trim(),
      whatsapp: $("whatsapp").value.trim(),
      uf: $("uf").value,
      cnh_provisoria: $("cnh_provisoria").checked,
      profissional: $("profissional").checked,
      outra_infracao_12m: outra ? outra.value : "não sei",
      relato: $("relato").value.trim(),
      consentimento: $("consentimento").checked,
      utm: ler("rj_utm") || {}
    };
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var dados = coletar();
    if (!arquivoProcessado) return mostrarErro("Envie a foto ou o PDF da notificação.");
    if (soDigitos(dados.whatsapp).length < 10) return mostrarErro("Informe seu WhatsApp com DDD.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(dados.email)) return mostrarErro("Informe seu e-mail: é por ele que você recebe a defesa.");
    if (!dados.consentimento) return mostrarErro("Para continuar, aceite os termos e a política de privacidade.");
    mostrarErro("");
    pixel("Lead");
    conversaoGoogle(GA.conversaoLead);

    if (!C.n8nBase) return semIA(dados, null);

    dados.arquivo = { media_type: arquivoProcessado.media_type, data: arquivoProcessado.data };
    $("enviar").disabled = true;
    painel("painel-carregando");
    animarEtapas();

    // 1) Envia e recebe o código do pedido na hora; 2) acompanha o status até o diagnóstico ficar pronto.
    // text/plain evita o preflight de CORS; o n8n aceita o corpo em texto.
    fetch(C.n8nBase + "/recorra-ja/diagnostico", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(dados) })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (res) {
        if (!res || !res.ok) { pararEtapas(); return semIA(dados, res && res.erro); }
        guardar("rj_pedido", { p: res.pedido, t: res.token });
        acompanhar(res.pedido, res.token, dados);
      })
      .catch(function (err) { pararEtapas(); semIA(dados, null, null, err && err.message); });
  });

  function pararEtapas() { clearInterval(timerEtapas); $("enviar").disabled = false; }

  // Consulta o pedido a cada 4s até sair o diagnóstico (no máximo ~6 min)
  function acompanhar(p, t, dados) {
    var tentativas = 0;
    (function consultar() {
      tentativas++;
      fetch(C.n8nBase + "/recorra-ja/pedido?p=" + encodeURIComponent(p) + "&t=" + encodeURIComponent(t))
        .then(function (r) { return r.json(); })
        .then(function (v) {
          if (v && v.ok && v.status !== "analisando") {
            pararEtapas();
            if (v.status === "falha_ia") return semIA(dados || {}, v.erro, v.pedido);
            if (v.diagnostico) return mostrarResultado(v, dados || {});
          }
          if (tentativas < 90) setTimeout(consultar, 4000);
          else { pararEtapas(); semIA(dados || {}, "Sua análise está demorando mais que o normal. Vamos te enviar o resultado por e-mail.", p); }
        })
        .catch(function () { if (tentativas < 90) setTimeout(consultar, 5000); });
    })();
  }

  // Voltou do pagamento recusado (ou abriu o link de novo): reabre o diagnóstico
  (function () {
    var q = new URLSearchParams(location.search);
    if (q.get("p") && q.get("t") && C.n8nBase) { painel("painel-carregando"); animarEtapas(); acompanhar(q.get("p"), q.get("t"), null); }
  })();

  // Quando a análise automática não está disponível, o pedido segue pelo WhatsApp.
  function semIA(dados, erro, pedido, tecnico) {
    if (tecnico && window.console) console.error("[Recorra Já]", tecnico);
    var msg = "Olá! Quero uma análise da minha multa." + (pedido ? " Pedido " + pedido + "." : "") +
      "\nNome: " + (dados.nome || "-") + "\nEstado: " + (dados.uf || "-") +
      (dados.cnh_provisoria ? "\nCNH provisória: sim" : "") + (dados.relato ? "\nO que aconteceu: " + dados.relato : "") +
      "\nVou enviar a foto da notificação aqui.";
    var w = linkWhats(msg);
    $("painel-resultado").innerHTML = '<div class="resultado">' +
      "<h2>Recebemos seu pedido</h2>" +
      "<p>" + esc(erro || "Nossa análise automática está com muita demanda agora.") + "</p>" +
      (w ? "<p>Para não perder seu prazo, envie a foto da notificação por " + CANAL + " e nossa equipe faz sua análise grátis.</p>" +
        '<a class="btn btn-whats btn-lg btn-bloco" target="_blank" rel="noopener" href="' + esc(w) + '">Enviar por ' + CANAL + '</a>'
        : '<p>Nossa equipe vai te chamar no WhatsApp informado.</p>') +
      '<p class="nota"><a href="#" id="tentar-de-novo">Tentar a análise automática de novo</a></p></div>';
    painel("painel-resultado");
    var again = $("tentar-de-novo");
    if (again) again.addEventListener("click", function (ev) { ev.preventDefault(); painel("painel-form"); });
  }

  function mostrarResultado(res, dados) {
    var d = res.diagnostico, dm = d.dados || {}, pz = res.prazo || {}, pl = res.plano || {};
    var html = '<div class="resultado">';

    html += '<div class="res-topo"><h2>Seu diagnóstico</h2><span class="res-pedido">Pedido ' + esc(res.pedido) + "</span></div>";
    // Voltou do Mercado Pago sem concluir o pagamento
    if (new URLSearchParams(location.search).get("pagamento") === "falhou" && res.pagamento_url) {
      html += '<div class="alerta">O pagamento não foi concluído. Nada foi cobrado. Você pode tentar de novo com outro cartão ou por Pix no botão abaixo.</div>';
    }

    if (!d.documento_valido) {
      html += '<div class="alerta">' + esc(d.resumo_para_cliente) + "</div>" +
        '<button class="btn btn-sec btn-bloco" id="voltar">Enviar outra foto</button></div>';
      $("painel-resultado").innerHTML = html; painel("painel-resultado");
      $("voltar").addEventListener("click", function () { painel("painel-form"); });
      return;
    }

    // Prazo
    if (pz.dias_restantes !== null && pz.dias_restantes !== undefined) {
      var dias = pz.dias_restantes, cls = dias <= 7 ? "urgente" : dias > 15 ? "ok" : "";
      var txt = dias < 0 ? "O prazo indicado já passou" : dias === 0 ? "O prazo termina hoje" : "dias para " + esc(d.recurso_cabivel || "recorrer").toLowerCase();
      html += '<div class="prazo-box ' + (dias < 0 ? "urgente" : cls) + '">' +
        (dias >= 0 ? '<span class="dias">' + esc(dias) + "</span>" : "") +
        "<div><b>" + txt + "</b><br><small>Prazo final: " + esc(dataBR(pz.data)) + (pz.estimado ? " (estimado)" : "") + "</small></div></div>";
    }

    html += "<p>" + esc(d.resumo_para_cliente) + "</p>";

    if (d.risco_suspensao) html += '<div class="alerta">Atenção: esta multa coloca sua CNH em risco (suspensão ou perda da CNH definitiva). Recorra dentro do prazo — o recurso tem efeito suspensivo.</div>';

    // Dados lidos
    var GRAV = { leve: "Leve", media: "Média", grave: "Grave", gravissima: "Gravíssima" };
    var campos = [["Infração", dm.descricao_infracao], ["Órgão", dm.orgao_autuador], ["Placa", dm.placa], ["Data", dataBR(dm.data_infracao)], ["Gravidade", GRAV[dm.gravidade] || ""], ["Valor", dm.valor_multa], ["Pontos", dm.pontos]];
    html += '<div class="dados-multa">' + campos.filter(function (c) { return c[1] !== null && c[1] !== undefined && c[1] !== "" && c[1] !== "desconhecida"; })
      .map(function (c) { return "<div><span>" + esc(c[0]) + "</span><b>" + esc(c[1]) + "</b></div>"; }).join("") + "</div>";

    // Pontos de defesa
    var pts = d.pontos_de_defesa || [];
    var fortes = pts.filter(function (p) { return p.forca === "forte"; }).length;
    html += "<h3>" + (pts.length ? pts.length + (pts.length > 1 ? " pontos de defesa encontrados" : " ponto de defesa encontrado") + (fortes ? " (" + fortes + " forte" + (fortes > 1 ? "s" : "") + ")" : "") : "Nenhum vício formal encontrado") + "</h3>";
    html += '<ul class="pontos">' + pts.map(function (p) {
      var rot = { forte: "Ponto forte", media: "Ponto médio", fraca: "Ponto fraco" }[p.forca] || p.forca;
      return '<li class="ponto ' + esc(p.forca) + '"><span class="forca">' + esc(rot) + "</span><h4>" + esc(p.titulo) + "</h4><p>" + esc(p.explicacao) + "</p><small>" + esc(p.fundamento) + "</small></li>";
    }).join("") + "</ul>";

    if (d.nao_cabe_recurso_motivo) html += '<div class="alerta">' + esc(d.nao_cabe_recurso_motivo) + "</div>";

    if ((d.pendencias || []).length) {
      html += '<div class="pendencias"><b>Para fortalecer sua defesa, vamos precisar de:</b><ul>' +
        d.pendencias.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul></div>";
    }

    // Prazo impresso já vencido: não vendemos a defesa (recurso fora do prazo quase nunca é aceito)
    if (d.bloqueio === "prazo_vencido") {
      var wv = linkWhats("Olá! Meu diagnóstico " + res.pedido + " indicou prazo vencido, mas acho que não recebi a notificação a tempo.");
      html += '<div class="oferta"><h3>O prazo desta notificação já venceu</h3>' +
        "<p>O prazo indicado na sua notificação terminou em <b>" + esc(dataBR(pz.data)) + "</b>. " +
        "Defesa ou recurso fora do prazo quase nunca é aceito pelo órgão de trânsito, por isso <b>não vamos te cobrar</b> por uma defesa.</p>" +
        "<p>Se você <b>não recebeu a notificação</b> a tempo, ou se chegou depois do prazo impresso, pode haver outro caminho. Fale com a gente.</p>" +
        (wv ? '<div class="acoes"><a class="btn btn-whats btn-lg btn-bloco" id="btn-whats" href="' + esc(wv) + '" target="_blank" rel="noopener">Falar com a gente por ' + CANAL + "</a></div>" : "") +
        "</div>";
      html += '<p class="nota">Diagnóstico gerado por inteligência artificial com base no Código de Trânsito Brasileiro. Não é consultoria jurídica.</p></div>';
      $("painel-resultado").innerHTML = html;
      painel("painel-resultado");
      return;
    }

    // Prévia bloqueada
    html += '<div class="bloqueado"><div class="borrado">ILMO(A). SR(A). PRESIDENTE DA JUNTA ADMINISTRATIVA DE RECURSOS DE INFRAÇÕES – JARI. Requerente, já qualificado, vem respeitosamente apresentar DEFESA em face do auto de infração, pelas razões de fato e de direito a seguir expostas. DOS FATOS. DO DIREITO. Do vício formal do auto de infração…</div>' +
      '<div class="cadeado">🔒 Sua defesa completa já está sendo preparada</div></div>';

    // Oferta
    var semPontos = !pts.length;
    // Link do Mercado Pago criado para este pedido; abre na mesma aba para o retorno cair na página de dados
    var refLink = res.pagamento_url || null;
    var msgW = "Olá! Quero contratar a " + pl.nome + " (" + reais(pl.preco) + "). Meu pedido é " + res.pedido + ".";
    var w = linkWhats(msgW);
    html += '<div class="oferta"><div><b>' + esc(pl.nome) + '</b></div><div class="preco">' + esc(reais(pl.preco)) + "</div>" +
      "<p class=\"muted\">Defesa completa com os seus dados, pronta para assinar, mais o passo a passo de onde e como protocolar. Na maioria dos casos fica pronta em minutos. Pix ou cartão." +
      (semPontos ? " <b>Como não encontramos vício formal, a defesa será de mérito; fale com a gente antes de contratar.</b>" : "") + "</p>" +
      '<div class="acoes">' +
      (refLink && !semPontos ? '<a class="btn btn-lg btn-bloco" id="btn-pagar" href="' + esc(refLink) + '">Quero minha defesa</a>' : "") +
      (w ? '<a class="btn ' + (refLink && !semPontos ? "btn-sec" : "btn-whats btn-lg") + ' btn-bloco" id="btn-whats" href="' + esc(w) + '" target="_blank" rel="noopener">' + (refLink && !semPontos ? "Tirar dúvidas por " + CANAL : "Contratar por " + CANAL) + "</a>" : "") +
      (!refLink && !w ? '<p>Nossa equipe vai te chamar no WhatsApp ' + esc(dados.whatsapp) + " para finalizar.</p>" : "") +
      "</div></div>";

    html += '<p class="nota">Diagnóstico gerado por inteligência artificial com base no Código de Trânsito Brasileiro. A defesa é gerada automaticamente, sem revisão humana: confira a peça antes de assinar e protocolar. Não é consultoria jurídica nem garantia de resultado.</p></div>';

    $("painel-resultado").innerHTML = html;
    painel("painel-resultado");
    var bp = $("btn-pagar"); if (bp) bp.addEventListener("click", function () { pixel("InitiateCheckout", { value: pl.preco, currency: "BRL" }); });
    var bw = $("btn-whats"); if (bw) bw.addEventListener("click", function () { pixel("Contact"); });
  }
})();
