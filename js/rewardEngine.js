export const EXTRA_OPTIONS={
  artigo:{label:"Artigo Científico",attr:"INT",measures:["Resumo de abstract","Leitura completa","Fichamento / mapa mental","Discussão com grupo"]},
  idioma:{label:"Inglês Técnico / Idioma",attr:"PER",measures:["Glossário de termos","Tradução de paper","Escuta / podcast","Revisão de flashcards"]},
  caso:{label:"Caso Clínico",attr:"WIS",measures:["Triagem de exames","Hipótese diagnóstica","Laudo simulado","Discussão de conduta"]},
  saude:{label:"Saúde / Treino",attr:"LAB",measures:["Caminhada / cardio","Treino de força","Alongamento / sono","Hidratação & foco"]},
  hobby:{label:"Hobby / Criatividade",attr:"AGI",measures:["Ilustração / esquema","Música / relaxamento","Organização de caderno","Pausa criativa"]}
};
const insights={
  study:{application:"Consolidar bases teóricas reduz erros de interpretação em provas e diagnósticos.",next:"Faça um resumo de 5 linhas sem consultar o material.",knowledge:"Base teórica reforçada."},
  lab:{application:"A prática em bancada exige precisão, biossegurança e atenção aos controles.",next:"Revise o protocolo e anote uma observação de bancada.",knowledge:"Domínio prático ampliado."},
  reading:{application:"Artigos e atlas conectam a teoria acadêmica às evidências atuais.",next:"Salve 2 referências-chave para o próximo trabalho.",knowledge:"Repertório científico expandido."},
  personal:{application:"Organização de conteúdos e revisão espaçada sustentam a retenção.",next:"Defina o próximo tópico de revisão.",knowledge:"Autogestão acadêmica ativa."},
  extra:{application:"Atividades extras fortalecem sua versatilidade como pesquisadora.",next:"Repita uma sessão curta na próxima semana.",knowledge:"Evolução extra registrada."}
};
export function buildReward(entry,state){
  const data=insights[entry.category]||insights.study;
  return {
    summary:`${entry.topic} (${entry.minutes} min). ${data.knowledge}`,
    xp:`+${entry.xp} XP`,
    attribute:`+${entry.attributeGain||1} ${entry.attribute||"INT"}`,
    gold:`+${entry.gold} GOLD`,
    insight:data.application,
    next:data.next,
    voice:`Registro concluído. ${entry.topic}. ${entry.xp} de experiência e ${entry.gold} moedas. Sequência atual: ${state.player.streak} dias.`
  };
}