/**
 * CONTEÚDO DO ESTÁGIO (guias por setor e procedimentos)
 * Texto de apoio ao estudo, baseado em protocolos do Ministério da Saúde, ANVISA e COFEN.
 * Sempre siga o POP (procedimento operacional padrão) do seu campo de estágio.
 * Para corrigir ou acrescentar algo, edite este arquivo.
 */

export type Sector = {
  slug: string;
  name: string;
  resumo: string;
  rotina: string[];
  cuidados: string[];
  estudarAntes: string[];
};

export const SECTORS: Sector[] = [
  {
    slug: "ubs",
    name: "UBS",
    resumo: "Atenção Primária: promoção da saúde, prevenção e acompanhamento contínuo da população do território.",
    rotina: ["Acolhimento e classificação da demanda espontânea", "Consultas de enfermagem (pré-natal, puericultura, hipertensos, diabéticos)", "Sala de vacina e conferência do cartão", "Curativos, coleta de exames e testes rápidos", "Visitas domiciliares com o agente comunitário"],
    cuidados: ["Conferir a caderneta de vacinação a cada atendimento", "Registrar tudo no prontuário (e-SUS APS)", "Respeitar a cadeia de frio das vacinas (+2 °C a +8 °C)", "Notificar doenças e agravos de notificação compulsória"],
    estudarAntes: ["Calendário Nacional de Vacinação", "Consulta de pré-natal de baixo risco", "Hipertensão e diabetes na Atenção Primária", "Princípios do SUS e da Estratégia Saúde da Família"],
  },
  {
    slug: "clinica-medica",
    name: "Clínica médica",
    resumo: "Internação de adultos com doenças clínicas (cardíacas, respiratórias, renais, metabólicas), muitas vezes idosos.",
    rotina: ["Passagem de plantão e leitura das prescrições", "Sinais vitais e glicemia capilar nos horários", "Preparo e administração de medicamentos", "Banho, mudança de decúbito e prevenção de lesão por pressão", "Evolução de enfermagem"],
    cuidados: ["Aplicar os 9 certos em toda medicação", "Avaliar risco de queda e de lesão por pressão (escalas de Morse e Braden)", "Atenção a sinais de piora: queda de saturação, confusão, hipotensão", "Controle de diurese e balanço hídrico quando prescrito"],
    estudarAntes: ["Insuficiência cardíaca e edema agudo de pulmão", "DPOC e oxigenoterapia", "Insulinoterapia e hipoglicemia", "Escalas de Braden e Morse"],
  },
  {
    slug: "clinica-cirurgica",
    name: "Clínica cirúrgica",
    resumo: "Pacientes no pré e pós-operatório, com foco em preparo para cirurgia, dor, feridas e recuperação.",
    rotina: ["Preparo pré-operatório (jejum, tricotomia se indicada, checklist)", "Avaliação da dor com escala numérica", "Curativo da ferida operatória", "Controle de drenos e sondas", "Estímulo à deambulação precoce"],
    cuidados: ["Observar sinais de infecção na ferida (calor, rubor, secreção)", "Medir e registrar o débito dos drenos", "Prevenir trombose (deambulação, meias, profilaxia prescrita)", "Atenção à retenção urinária e ao íleo paralítico"],
    estudarAntes: ["Cuidados pré e pós-operatórios", "Tipos de drenos e cuidados", "Avaliação e manejo da dor", "Curativos e coberturas"],
  },
  {
    slug: "pronto-socorro",
    name: "Pronto-socorro",
    resumo: "Atendimento de urgência e emergência, com classificação de risco e decisões rápidas.",
    rotina: ["Acolhimento com classificação de risco", "Sinais vitais e monitorização", "Punção venosa e coleta de exames", "Administração de medicações de urgência", "Organização do carrinho de emergência"],
    cuidados: ["Usar a sequência ABCDE na avaliação", "Reconhecer sinais de choque e de AVC (escala SAMU/FAST)", "Comunicar alterações imediatamente", "Conferir o carrinho de emergência no início do plantão"],
    estudarAntes: ["Classificação de risco (Protocolo de Manchester)", "Suporte básico de vida e RCP", "Escala de Coma de Glasgow", "Choque: tipos e sinais"],
  },
  {
    slug: "uti",
    name: "UTI",
    resumo: "Pacientes críticos, com monitorização contínua, ventilação mecânica e drogas vasoativas.",
    rotina: ["Passagem de plantão leito a leito", "Monitorização (PA invasiva, saturação, ECG)", "Cuidados com ventilação mecânica e aspiração", "Controle rigoroso de infusões em bomba", "Balanço hídrico"],
    cuidados: ["Cabeceira elevada (30° a 45°) para prevenir pneumonia associada à ventilação", "Higiene oral conforme protocolo", "Dupla checagem de drogas de alta vigilância", "Prevenir infecção de cateter central (bundle)"],
    estudarAntes: ["Ventilação mecânica básica", "Drogas vasoativas (noradrenalina, dobutamina)", "Sedação e escala de RASS", "Bundles de prevenção de infecção"],
  },
  {
    slug: "maternidade",
    name: "Maternidade",
    resumo: "Cuidado à gestante, à parturiente, à puérpera e ao recém-nascido, com foco no parto humanizado.",
    rotina: ["Avaliação da dinâmica uterina e dos batimentos fetais", "Acompanhamento do trabalho de parto", "Cuidados no pós-parto imediato", "Apoio ao aleitamento materno", "Cuidados imediatos ao recém-nascido"],
    cuidados: ["Observar sangramento e tônus uterino no puerpério (globo de segurança de Pinard)", "Estimular contato pele a pele e amamentação na primeira hora", "Atenção a sinais de pré-eclâmpsia (PA alta, cefaleia, escotomas)", "Respeitar o plano de parto e a presença do acompanhante"],
    estudarAntes: ["Fases do trabalho de parto", "Hemorragia pós-parto", "Síndromes hipertensivas na gestação", "Manejo do aleitamento materno"],
  },
  {
    slug: "pediatria",
    name: "Pediatria",
    resumo: "Cuidado a crianças e adolescentes, com cálculos por peso e participação da família.",
    rotina: ["Sinais vitais com valores de referência por idade", "Medicações calculadas por peso (mg/kg)", "Avaliação de hidratação", "Curva de crescimento e desenvolvimento", "Orientação aos pais"],
    cuidados: ["Sempre conferir o peso antes de calcular a dose", "Usar linguagem e brincadeiras adequadas à idade", "Prevenir quedas (grades elevadas)", "Atenção a sinais de desidratação e de esforço respiratório"],
    estudarAntes: ["Sinais vitais por faixa etária", "Cálculo de medicação pediátrica", "Desidratação e terapia de reidratação oral", "Bronquiolite e asma na infância"],
  },
  {
    slug: "saude-mental",
    name: "Saúde mental",
    resumo: "Cuidado em CAPS e internação psiquiátrica, com escuta, vínculo e reabilitação psicossocial.",
    rotina: ["Acolhimento e escuta qualificada", "Participação em grupos e oficinas terapêuticas", "Administração e supervisão de medicação", "Construção do Projeto Terapêutico Singular", "Visitas e articulação com a família"],
    cuidados: ["Comunicação terapêutica: ouvir sem julgar", "Avaliar risco de suicídio e comunicar a equipe", "Manter a segurança do ambiente", "Respeitar a autonomia e os direitos do usuário (Lei 10.216/2001)"],
    estudarAntes: ["Rede de Atenção Psicossocial (RAPS)", "Comunicação terapêutica", "Psicofármacos e efeitos adversos", "Manejo da crise e do risco de suicídio"],
  },
  {
    slug: "centro-cirurgico",
    name: "Centro cirúrgico",
    resumo: "Sala operatória, recuperação pós-anestésica (RPA) e central de material (CME), com técnica asséptica rigorosa.",
    rotina: ["Montagem da sala operatória", "Checklist de cirurgia segura (OMS)", "Circulação de sala e contagem de compressas", "Posicionamento do paciente", "Recuperação pós-anestésica"],
    cuidados: ["Respeitar as áreas restritas e a paramentação", "Nunca virar as costas para o campo estéril", "Prevenir lesões de posicionamento e queimaduras pelo bisturi elétrico", "Avaliar o paciente na RPA (escala de Aldrete-Kroulik)"],
    estudarAntes: ["Checklist de cirurgia segura", "Tempos cirúrgicos e instrumentais básicos", "Escala de Aldrete-Kroulik", "Processamento de materiais na CME"],
  },
];

export type Procedure = {
  slug: string;
  name: string;
  material: string[];
  passos: string[];
  atencao: string[];
};

export const PROCEDURES: Procedure[] = [
  {
    slug: "sinais-vitais",
    name: "Aferição de sinais vitais",
    material: ["Estetoscópio e esfigmomanômetro", "Termômetro", "Oxímetro de pulso", "Relógio com ponteiro de segundos", "Algodão com álcool 70%"],
    passos: ["Higienizar as mãos e desinfetar o material", "Identificar o paciente e explicar o procedimento", "Medir a temperatura axilar com a axila seca", "Contar o pulso radial por 1 minuto", "Contar a respiração por 1 minuto sem avisar o paciente", "Aferir a pressão arterial com o manguito do tamanho certo e o braço na altura do coração", "Verificar a saturação e avaliar a dor", "Higienizar as mãos e registrar os valores"],
    atencao: ["Adulto: FC 60–100 bpm; FR 12–20 irpm; temperatura axilar 35,8–37 °C", "Repouso de 5 minutos antes da pressão arterial", "Comunicar valores alterados"],
  },
  {
    slug: "puncao-venosa",
    name: "Punção venosa periférica",
    material: ["Cateter periférico do calibre adequado", "Garrote", "Algodão com álcool 70% ou clorexidina alcoólica", "Luvas de procedimento", "Película transparente ou fixação estéril", "Seringa com soro fisiológico para salinizar"],
    passos: ["Conferir a prescrição e identificar o paciente", "Higienizar as mãos e reunir o material", "Escolher a veia, de distal para proximal, evitando articulações", "Garrotear a cerca de 10 cm acima do local", "Calçar luvas e fazer a antissepsia sem tocar novamente o local", "Puncionar com o bisel para cima, num ângulo de 15° a 30°", "Ao ver o refluxo, avançar o cateter e retirar o mandril", "Soltar o garrote, conectar e salinizar", "Fixar e identificar com data, hora, calibre e nome", "Descartar o perfurocortante e registrar"],
    atencao: ["No máximo 2 tentativas por profissional", "Avaliar sinais de flebite e infiltração diariamente", "Nunca reencapar agulhas"],
  },
  {
    slug: "sondagem-vesical",
    name: "Sondagem vesical de demora",
    material: ["Kit de cateterismo estéril", "Sonda de Foley do calibre adequado", "Bolsa coletora de sistema fechado", "Luvas estéreis", "Gel lubrificante estéril", "Antisséptico conforme o protocolo", "Seringa com água destilada"],
    passos: ["Conferir a indicação e identificar o paciente", "Garantir a privacidade e posicionar o paciente", "Fazer a higiene íntima com água e sabão", "Higienizar as mãos e abrir o material com técnica asséptica", "Calçar luvas estéreis e testar o balonete", "Conectar a sonda à bolsa (sistema fechado)", "Fazer a antissepsia do meato urinário", "Lubrificar e introduzir a sonda até a drenagem de urina", "Insuflar o balonete com água destilada e tracionar levemente", "Fixar (coxa na mulher, região suprapúbica no homem) e manter a bolsa abaixo da bexiga", "Registrar o procedimento e o aspecto da urina"],
    atencao: ["Técnica totalmente asséptica", "Bolsa sempre abaixo do nível da bexiga e fora do chão", "Reavaliar diariamente a necessidade da sonda"],
  },
  {
    slug: "curativo",
    name: "Curativo de ferida operatória",
    material: ["Pacote de curativo estéril", "Soro fisiológico 0,9% morno", "Gazes estéreis", "Luvas de procedimento e estéreis", "Cobertura prescrita", "Fita adesiva hipoalergênica"],
    passos: ["Higienizar as mãos e explicar o procedimento", "Retirar o curativo anterior com luvas de procedimento", "Avaliar a ferida: bordas, secreção, odor, sinais de infecção", "Higienizar as mãos e abrir o material estéril", "Limpar com soro fisiológico, da área menos para a mais contaminada", "Secar a pele ao redor", "Aplicar a cobertura indicada e fixar", "Registrar o aspecto da ferida e o material usado"],
    atencao: ["Feridas limpas: do centro para as bordas", "Comunicar sinais de infecção ou deiscência", "Datar o curativo"],
  },
  {
    slug: "injecao-im",
    name: "Administração intramuscular",
    material: ["Medicamento prescrito", "Seringa e agulha adequadas ao volume e à região", "Algodão com álcool 70%", "Luvas de procedimento"],
    passos: ["Aplicar os 9 certos e conferir a prescrição", "Preparar a medicação com técnica asséptica", "Identificar o paciente e explicar o procedimento", "Escolher o local: ventroglútea (preferencial), vasto lateral ou deltoide", "Fazer a antissepsia e esperar secar", "Introduzir a agulha a 90°", "Injetar lentamente", "Retirar a agulha e comprimir levemente, sem massagear", "Descartar o perfurocortante e registrar"],
    atencao: ["Deltoide: até 2 mL em adultos", "Região ventroglútea é a mais segura", "Fazer rodízio dos locais"],
  },
  {
    slug: "glicemia-capilar",
    name: "Glicemia capilar",
    material: ["Glicosímetro e fita", "Lanceta", "Algodão", "Luvas de procedimento"],
    passos: ["Higienizar as mãos e identificar o paciente", "Pedir que lave as mãos com água morna (ou limpar o dedo e esperar secar)", "Calçar luvas e preparar o glicosímetro", "Puncionar a lateral da polpa digital", "Desprezar a primeira gota se o protocolo indicar e encostar a fita na gota", "Comprimir o local com algodão", "Ler, comunicar e registrar o valor"],
    atencao: ["Jejum normal: 70 a 99 mg/dL", "Abaixo de 70 mg/dL: hipoglicemia, comunicar e seguir o protocolo", "Fazer rodízio dos dedos"],
  },
];
