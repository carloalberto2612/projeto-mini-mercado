/* ==========================================================
   CONFIGURAÇÕES: edite aqui quando o dono passar os dados reais
   ========================================================== */
const CONFIG = {
  // Número com código do país + DDD, só dígitos. Troque pelo número real do mercado.
  whatsappNumero: "5521991941492",
  whatsappMensagem: "Olá! Vim pelo site do Mr Mini Mercado e gostaria de uma informação.",

  endereco: "Rua Divisória, Bento Ribeiro, Rio de Janeiro - RJ, 21331-250",

  // Horários em minutos desde 00:00. Chaves: 0 = domingo ... 6 = sábado.
  // Cada dia tem [abre, fecha]. Ex.: 8 * 60 = 08:00
  horarios: {
    0: [8 * 60, 14 * 60],   // domingo
    1: [8 * 60, 20 * 60],   // segunda
    2: [8 * 60, 20 * 60],   // terça
    3: [8 * 60, 20 * 60],   // quarta
    4: [8 * 60, 20 * 60],   // quinta
    5: [8 * 60, 20 * 60],   // sexta
    6: [8 * 60, 20 * 60]    // sábado
  },

  // Fuso do mercado: assim o selo fica certo mesmo para quem acessa de outro lugar
  fuso: "America/Sao_Paulo"
};

/* ==========================================================
   LINKS: WhatsApp e Google Maps
   ========================================================== */
document.getElementById("btn-whats").href =
  "https://wa.me/" + CONFIG.whatsappNumero + "?text=" + encodeURIComponent(CONFIG.whatsappMensagem);

document.getElementById("btn-rota").href =
  "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(CONFIG.endereco);

/* ==========================================================
   SELO "ABERTO AGORA" / "FECHADO NO MOMENTO"
   ========================================================== */

// Descobre dia da semana, hora e minuto no fuso do mercado
function agoraNoFuso() {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: CONFIG.fuso, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false
  }).formatToParts(new Date());
  const pega = tipo => partes.find(p => p.type === tipo).value;
  const dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    dia: dias[pega("weekday")],
    minutos: (parseInt(pega("hour"), 10) % 24) * 60 + parseInt(pega("minute"), 10)
  };
}

// Converte minutos em texto, ex.: 480 -> "08h"
function formatarHora(min) {
  const h = String(Math.floor(min / 60)).padStart(2, "0");
  const m = min % 60;
  return m ? h + "h" + String(m).padStart(2, "0") : h + "h";
}

function atualizarSelo() {
  const { dia, minutos } = agoraNoFuso();
  const [abre, fecha] = CONFIG.horarios[dia];
  const aberto = minutos >= abre && minutos < fecha;
  const selo = document.getElementById("selo");

  if (aberto) {
    selo.innerHTML = "🟢 Aberto agora <small>até " + formatarHora(fecha) + "</small>";
  } else {
    // Antes de abrir hoje: "abre hoje às 08h". Depois de fechar: "abre amanhã às ..."
    const dataQueAbre = minutos < abre ? { dia, quando: "hoje" } : { dia: (dia + 1) % 7, quando: "amanhã" };
    const aberturaProxima = CONFIG.horarios[dataQueAbre.dia][0];
    selo.innerHTML = "🔴 Fechado no momento <small>abre " + dataQueAbre.quando + " às " + formatarHora(aberturaProxima) + "</small>";
  }
}

// Destaca na lista de horários a linha do dia de hoje
function destacarHoje() {
  const { dia } = agoraNoFuso();
  document.querySelectorAll("#lista-horarios li").forEach(li => {
    if (li.dataset.dias.split(",").includes(String(dia))) li.classList.add("hoje");
  });
}

atualizarSelo();
destacarHoje();
setInterval(atualizarSelo, 60 * 1000); // reconfere a cada minuto

/* ==========================================================
   COPIAR ENDEREÇO E COMPARTILHAR
   ========================================================== */
const toast = document.getElementById("toast");
function avisar(texto) {
  toast.textContent = texto;
  toast.classList.add("mostrar");
  setTimeout(() => toast.classList.remove("mostrar"), 2200);
}

// Copia texto; se o navegador não permitir, usa um método antigo de reserva
async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch (e) {
    const campo = document.createElement("textarea");
    campo.value = texto;
    document.body.appendChild(campo);
    campo.select();
    const ok = document.execCommand("copy");
    campo.remove();
    return ok;
  }
}

document.getElementById("btn-copiar").addEventListener("click", async () => {
  const ok = await copiar(CONFIG.endereco);
  avisar(ok ? "Endereço copiado!" : "Não foi possível copiar. Selecione o texto manualmente.");
});

document.getElementById("btn-compartilhar").addEventListener("click", async () => {
  const dados = {
    title: "Mr Mini Mercado",
    text: "Padaria, hortifruti e mercearia em Bento Ribeiro. Confira horários e endereço:",
    url: location.href
  };
  // Celulares abrem o menu de compartilhar; no computador, copiamos o link
  if (navigator.share) {
    try { await navigator.share(dados); } catch (e) { /* pessoa cancelou */ }
  } else {
    const ok = await copiar(location.href);
    avisar(ok ? "Link copiado! Envie para um vizinho." : "Não foi possível copiar o link.");
  }
});
