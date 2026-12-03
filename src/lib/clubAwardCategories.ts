export interface ClubAwardCategory {
  key: string;
  emoji: string;
  title: string;
  description: string;
}

// Categorias fixas do "Oscar do Clube" - uma votação de personalidade entre
// as integrantes, no estilo premiação bem-humorada. Não vivem no banco
// porque não mudam por clube; só os votos (club_award_votes) e a edição
// (club_award_editions) são dados reais.
export const CLUB_AWARD_CATEGORIES: ClubAwardCategory[] = [
  {
    key: 'so_mais_um_capitulo',
    emoji: '🦉',
    title: 'Doutora em "Só Mais Um Capítulo"',
    description: 'Para quem vira a noite lendo e aparece com olheiras no dia seguinte.',
  },
  {
    key: 'ressaca_literaria',
    emoji: '💔',
    title: 'Embaixadora da Ressaca Literária',
    description: 'Para quem termina um livro e fica de luto por três semanas.',
  },
  {
    key: 'inimiga_meta_leitura',
    emoji: '🛒',
    title: 'Inimiga Número 1 da Meta de Leitura',
    description: 'Para quem começa dez livros ao mesmo tempo ou compra mais do que lê.',
  },
  {
    key: 'plantonista_surto_coletivo',
    emoji: '🚨',
    title: 'Plantonista do Surto Coletivo',
    description: 'Para quem manda áudios desesperados no grupo às 2h da manhã comentando um plot twist.',
  },
  {
    key: 'soberana_teorias_conspiracao',
    emoji: '🕵️‍♀️',
    title: 'Soberana das Teorias da Conspiração',
    description: 'Para quem cria cinco finais diferentes antes mesmo de chegar na página 50.',
  },
  {
    key: 'advogada_personagem_duvidoso',
    emoji: '⚖️',
    title: 'Advogada de Personagem Duvidoso',
    description: 'Para quem sempre defende o vilão ou o personagem mais problemático da história.',
  },
  {
    key: 'leitora_fantasma',
    emoji: '👻',
    title: 'Leitora Fantasma (Aparece Só na Resenha)',
    description: 'Para quem some durante o mês inteiro, mas chega no encontro com opinião formada sobre tudo.',
  },
  {
    key: 'juiza_de_capa',
    emoji: '🎨',
    title: 'Juíza de Capa (E Sem Arrependimento)',
    description: 'Para quem escolhe a leitura puramente pela beleza da edição.',
  },
  {
    key: 'sommelier_plot_twist',
    emoji: '🍷',
    title: 'Sommelier de Plot Twist',
    description: 'Para quem sempre adivinha o final na metade do livro e ainda avisa: "eu sabia!"',
  },
  {
    key: 'passadora_de_pano',
    emoji: '🧼',
    title: 'Passadora de Pano Profissional (Nível Ouro)',
    description: 'Já sai do tribunal com o personagem absolvido antes mesmo do julgamento.',
  },
];
