const WHATSAPP_PETIS = "5551999999999";
const STORAGE_KEY = "petis_agendamentos_v1";

const form = document.getElementById("form-agendamento-whatsapp");
const campos = {
    nome: document.getElementById("inome"),
    pet: document.getElementById("ipet"),
    servico: document.getElementById("iservico"),
    telefone: document.getElementById("whatsapp"),
    data: document.getElementById("idata"),
    hora: document.getElementById("ihora"),
    obs: document.getElementById("mensagem")
};

const hojeIso = obterDataHojeIso();
campos.data.min = hojeIso < "2026-01-01" ? "2026-01-01" : hojeIso;

// Mantém apenas números no telefone e limita a 11 dígitos (DDD + celular 9 dígitos)
campos.telefone.addEventListener("input", () => {
    campos.telefone.value = campos.telefone.value.replace(/\D/g, "").slice(0, 11);
});

form.addEventListener("submit", (event) => {
    event.preventDefault();

    const dados = {
        nome: campos.nome.value.trim(),
        pet: campos.pet.value.trim(),
        servico: campos.servico.value,
        telefone: campos.telefone.value.replace(/\D/g, ""),
        data: campos.data.value,
        hora: campos.hora.value,
        obs: campos.obs.value.trim()
    };

    const erro = validarFormulario(dados);
    if (erro) {
        alert(erro);
        return;
    }

    salvarAgendamento(dados.data, dados.hora);
    abrirWhatsApp(dados);
});

// --- Funções auxiliares ---

function obterDataHojeIso() {
    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

function formatarDataBR(dataIso) {
    if (!dataIso || !dataIso.includes("-")) return dataIso;
    const [ano, mes, dia] = dataIso.split("-");
    return `${dia}/${mes}/${ano}`;
}

function validarFormulario(dados) {
    if (!dados.nome || !dados.pet || !dados.servico || !dados.telefone || !dados.data || !dados.hora) {
        return "Por favor, preencha todos os campos obrigatórios.";
    }

    if (dados.telefone.length !== 11 || dados.telefone[2] !== "9") {
        return "Informe um celular válido com DDD e 9 dígitos (apenas números, ex.: 51999999999).";
    }

    return validarDataEHora(dados.data, dados.hora);
}

function validarDataEHora(dataIso, hora) {
    const [anoStr, mesStr, diaStr] = dataIso.split("-");
    const ano = Number(anoStr);
    const mes = Number(mesStr);
    const dia = Number(diaStr);

    if (ano < 2026) {
        return "As datas são permitidas apenas a partir de 2026.";
    }

    if (dataIso < hojeIso) {
        return "Não é possível agendar uma data passada.";
    }

    if (dia === 20 || (dia === 24 && mes === 2)) {
        return `A data ${formatarDataBR(dataIso)} não está disponível para agendamento.`;
    }

    const ocupados = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const jaExiste = ocupados.some((item) => item.data === dataIso && item.hora === hora);

    if (jaExiste) {
        return `O horário das ${hora} no dia ${formatarDataBR(dataIso)} não está disponível.`;
    }

    return null;
}

function salvarAgendamento(dataIso, hora) {
    const ocupados = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    ocupados.push({ data: dataIso, hora });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ocupados));
}

function abrirWhatsApp(dados) {
    const linhas = [
        "Olá, *Petis*! Gostaria de solicitar um agendamento:",
        "",
        `*Tutor(a):* ${dados.nome}`,
        `*Pet:* ${dados.pet}`,
        `*Serviço:* ${dados.servico}`,
        `*WhatsApp:* ${dados.telefone}`,
        `*Data desejada:* ${formatarDataBR(dados.data)}`,
        `*Horário preferencial:* ${dados.hora}`
    ];

    if (dados.obs) {
        linhas.push(`*Observações:* ${dados.obs}`);
    }

    const url = `https://wa.me/${WHATSAPP_PETIS}?text=${encodeURIComponent(linhas.join("\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");
}