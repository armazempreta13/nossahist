import { Post, SiteConfig } from './types';

export const DEUSA_SYNCED_LRC = `[00:01.57] Você é uma Deusa
[00:05.83] Você é minha musa
[00:09.48] Nada disso importa
[00:13.93] As flores que eu dei estão mortas
[00:17.67] Nada é tão fácil
[00:21.61] Eu 'tô do seu lado, bem
[00:25.27] Mesmo se eu quiser que seja
[00:29.13] Mesmo se eu só quiser te beijar, meu bem
[00:34.86] Me dá seu amor
[00:38.26] Que eu visto uma fantasia de palhaço
[00:42.91] Eu me quebro em pedaços
[00:46.59] 'Pra te ter, por mais uma noite
[00:50.83] 'Pra não morrer de amor (amor)
[00:56.22] Por você (Ah, ah, ah, ah, ah)
[00:59.97] Você é uma Deusa (Ah!)
[01:03.32] Você é minha musa (Uh)
[01:07.34] Você me encanta
[01:10.64] Te toco igual música
[01:14.83] Nada é de graça
[01:18.49] Quando o nosso tempo passa, amor
[01:22.20] Nada é de graça
[01:25.99] Então para de graça, amor
[01:32.97] Você é uma Deusa
[01:36.06] Você que escreve sua vida
[01:40.04] Vem tirar uma foto
[01:43.75] Me mostra de canto, meu bem
[01:47.05] Eu bato na sua cara
[01:50.63] Você ri e acha graça, amor
[01:54.97] Me faz de palhaça
[01:58.59] Te canto aquele refrão
[02:03.70] Me dá seu amor
[02:06.95] Que eu visto uma fantasia de palhaço
[02:11.81] Eu me quebro em pedaços
[02:15.68] 'Pra te ter, por mais uma noite
[02:19.97] 'Pra não morrer de amor (amor)
[02:24.87] Por você (Ah, ah, ah, ah, ah)
[02:26.88] Eh, eh
[02:28.33] Você é uma Deusa (Ah!)
[02:32.21] Você é minha musa (Uh)
[02:35.94] Você me encanta
[02:39.61] Te toco igual música
[02:43.22] Nada é de graça
[02:46.33] Quando o nosso tempo passa, amor
[02:50.64] Nada é de graça
[02:54.65] Então para de graça, amor
[02:58.20] ♪
[03:29.51] Você é uma Deusa
[03:33.27] Você é minha musa
[03:45.28] ♪`;

export const INITIAL_CONFIG: SiteConfig = {
  coupleName: "Philippe & Cristina",
  subtitle: "cada momento guardado, cada palavra sentida",
  avatarLetter: "♡",
  startDate: "2024-05-12",
  musicTitle: "Deusa",
  musicArtist: "Venere Vai Venus",
  musicLyric: "\"As flores que eu dei estão mortas...\"",
  syncedLyrics: DEUSA_SYNCED_LRC,
  soundcloudUrl: "",
  youtubeUrl: "https://www.youtube.com/watch?v=xZV0euTYkEQ",
  proposalTitle: "Para sempre?",
  proposalText: "Cristina, você aceita escrever o resto da nossa história comigo? Quer casar comigo?",
  proposalAcceptLabel: "Sim, para sempre",
  proposalAcceptedMessage: "Agora essa história não tem mais ponto final — só capítulos novos ao seu lado.",
  defaultDarkMode: false,
  minimalMode: true,
  minimalEyebrow: "para Rosangela Cristina Vitor Nunes",
  minimalMessage: "ainda sinto a sua falta.",
  minimalSubmessage: "e ainda espero você voltar.",
  minimalImageUrl: "https://i.imgur.com/60eCSMU.png",
  minimalImageCaption: "",
  seoTitle: "Rosangela Cristina Vitor Nunes — Nossa História",
  seoDescription: "Página dedicada a Rosangela Cristina Vitor Nunes. Ainda sinto a sua falta e ainda espero você voltar. Trilha sonora: Deusa, por Venere Vai Venus.",
};

export const INITIAL_POSTS: Post[] = [
  {
    id: 'comeco-sem-perceber',
    type: 'chat',
    emoji: '💜',
    title: 'o começo sem perceber',
    dateLabel: 'Capítulo I • O primeiro oi',
    location: 'Onde tudo começou',
    quote: '"não achei que uma conversa tão simples fosse bagunçar tanta coisa aqui dentro."',
    content: [
      'Parece tão simples agora. Um "oi" que mudou tudo. Mas naquele momento eu não sabia que aquela conversa seria o começo de algo que eu nem conseguia imaginar.',
      'Engraçado como as maiores histórias começam com as menores palavras. A gente nunca sabe quando um momento casual vai se transformar em algo inesquecível.'
    ],
    chatMessages: [
      { id: '1', text: 'oi, ainda lembra de mim?', time: '19:23', isRight: false, senderName: 'Cristina' },
    ],
    interludePhrase: "algumas histórias não têm aviso prévio, elas simplesmente acontecem."
  },
  {
    id: 'mensagens-madrugada',
    type: 'chat',
    emoji: '🌙',
    title: 'conversas de madrugada',
    dateLabel: 'Capítulo II • Sem hora pra dormir',
    location: 'Entre risadas e silêncios bons',
    quote: '"é estranho quando alguém aparece e você percebe que o tempo começa a passar mais rápido quando está falando com ela."',
    content: [
      'Começamos a conversar e simplesmente não paramos. Horas viravam minutos. Os assuntos nunca acabavam. Cada resposta sua me fazia querer saber mais.',
      'Eu olhava pro relógio e não acreditava — como já tinha passado tanto tempo? Parecia que tínhamos acabado de começar a falar.',
      'O sono perdeu completamente a graça perto de você.'
    ],
    chatMessages: [
      { id: 'c1', text: 'caramba, já é meia noite', time: '00:03', isRight: true, senderName: 'Philippe' },
      { id: 'c2', text: 'sério??? nem percebi', time: '00:04', isRight: false, senderName: 'Cristina' },
      { id: 'c3', text: 'eu também não', time: '00:04', isRight: true, senderName: 'Philippe' },
      { id: 'c4', text: 'mas eu não quero parar de conversar', time: '00:05', isRight: true, senderName: 'Philippe' },
      { id: 'c5', text: 'então não para...', time: '00:06', isRight: false, senderName: 'Cristina' },
    ],
    interludePhrase: "madrugadas que valeram mais que dias inteiros."
  },
  {
    id: 'primeiro-encontro',
    type: 'image',
    emoji: '✨',
    title: 'o sorriso que entregou tudo',
    dateLabel: 'Capítulo III • Primeiro encontro',
    location: 'Frente a frente',
    quote: '"você é exatamente como eu imaginava… e ao mesmo tempo completamente diferente. melhor diferente."',
    content: [
      'Eu estava nervoso. Muito nervoso. Criei mil cenários na minha cabeça de como seria te ver pessoalmente.',
      'Mas aí eu te vi. E aquele sorriso desarmou qualquer defesa que eu pudesse ter.',
      'Foi como se tudo fizesse sentido de uma vez só. Como se todas aquelas horas de conversa tivessem sido apenas a preparação para esse momento.'
    ],
    imageCaption: 'o momento em que você sorriu\ne eu esqueci todo o meu nervosismo',
    imageUrl: 'https://i.imgur.com/hFj1rz8.png',
    interludePhrase: "o instante exato em que eu soube."
  },
  {
    id: 'maos-entrelacadas',
    type: 'image',
    emoji: '🤝',
    title: 'mãos entrelaçadas',
    dateLabel: 'Capítulo IV • O encaixe',
    location: 'Caminhando sem pressa',
    quote: '"o encaixe perfeito que eu nem sabia que existia."',
    content: [
      'Não foi planejado. Estávamos andando e, de repente, nossas mãos se encontraram.',
      'Senti um choque elétrico e uma paz imensa ao mesmo tempo. Como se minha mão tivesse passado a vida inteira esperando pela sua.',
      'Tem gestos que são simples, mas carregam um universo inteiro de significado.'
    ],
    imageCaption: 'nossas mãos se encontraram\ne não quiseram mais se soltar',
    imageUrl: 'https://i.imgur.com/OBeXljE.png',
    interludePhrase: "linhas que se cruzaram pra ficar."
  },
  {
    id: 'primeiro-beijo',
    type: 'chat',
    emoji: '💋',
    title: 'o beijo que parou o tempo',
    dateLabel: 'Capítulo V • Antes e depois',
    location: 'Sob o silêncio da noite',
    quote: '"engraçado como um momento tão curto consegue dividir a vida em antes e depois."',
    content: [
      'Não foi só um beijo. Foi o momento em que o mundo ao redor desapareceu completamente.',
      'Não pensei "agora é a hora". Simplesmente aconteceu, como se fosse inevitável desde sempre.',
      'E quando nossos lábios se encontraram, eu entendi o que é estar exatamente onde você deveria estar.'
    ],
    chatMessages: [
      { id: 'b1', text: 'por que você tá me olhando assim?', time: '21:34', isRight: true, senderName: 'Philippe' },
      { id: 'b2', text: 'posso te beijar?', time: '21:35', isRight: false, senderName: 'Cristina' },
      { id: 'b3', text: '...', time: '21:35', isRight: true, senderName: 'Philippe' },
      { id: 'b4', text: 'eu achei que você nunca ia perguntar', time: '21:36', isRight: true, senderName: 'Philippe' },
    ],
    interludePhrase: "e o mundo ficou mudo por um segundo."
  },
  {
    id: 'a-despedida',
    type: 'text',
    emoji: '🥀',
    title: 'quando você precisou partir',
    dateLabel: 'Capítulo VI • O intervalo',
    location: 'Dias difíceis',
    quote: '"ver você ir embora foi como assistir o pôr do sol sabendo que a noite seria longa demais."',
    content: [
      'Houve aquele momento. Aquele momento difícil em que nossos caminhos precisaram se desencontrar temporariamente.',
      'Eu lembro da sensação física do vazio. Não era só saudade, era falta. Como se tivessem tirado uma parte vital de mim e eu tivesse que aprender a respirar de novo, só que com metade do ar.',
      'Você partiu, e as cores de tudo ficaram um pouco mais cinzas. Mas mesmo na distância, uma parte de você continuou aqui comigo.'
    ],
    interludePhrase: "tudo ficou cinza sem o teu riso."
  },
  {
    id: 'tempo-de-espera',
    type: 'image',
    emoji: '🌧️',
    title: 'os dias de espera',
    dateLabel: 'Capítulo VII • A teimosia do coração',
    location: 'Na saudade',
    quote: '"eu te procurei em cada música, em cada memória, em cada esperança."',
    content: [
      'Os dias passaram arrastados. Eu tentava seguir em frente, tentava sorrir, mas no fundo estava sempre esperando.',
      'Esperando uma mensagem, um sinal, qualquer coisa que me dissesse que você também sentia essa falta absurda.',
      'Eu guardei o seu lugar. Mesmo sem saber se você voltaria a ocupá-lo, ninguém mais poderia sentar ali. Meu coração ficou teimoso, insistindo em te esperar.'
    ],
    imageUrl: 'https://i.imgur.com/8Lx35J7.png',
    imageCaption: 'o mundo continuou girando\nmas o meu estava parado em você',
    interludePhrase: "distância é só geografia quando o coração não esquece."
  },
  {
    id: 'o-retorno',
    type: 'chat',
    emoji: '❤️‍🩹',
    title: 'quando você voltou',
    dateLabel: 'Capítulo VIII • O reencontro',
    location: 'O sinal que eu esperava',
    quote: '"e de repente, a vida voltou a fazer sentido."',
    content: [
      'Eu nunca vou esquecer o momento em que você reapareceu. O coração disparou, as mãos tremeram, o mundo parou.',
      'Era uma mensagem simples — algo sobre devolver um terço que eu tinha te dado de presente. Mas nas entrelinhas, eu li tudo: você estava voltando pra mim.',
      'Você voltou. Não porque era fácil, mas porque o que a gente tem é maior que qualquer distância, maior que qualquer tempo.',
      'Naquele instante, eu entendi: algumas pessoas viajam o mundo inteiro só pra descobrir que o lar delas é o abraço de alguém.'
    ],
    chatMessages: [
      { id: 'r1', text: 'Oi, bom dia! Fiquei com a consciência um pouquinho pesada de estar com seu terço, quer que eu te devolva?', time: '09:12', isRight: false, senderName: 'Cristina' },
      { id: 'r2', text: 'Oi, Cris, bom dia.', time: '09:15', isRight: true, senderName: 'Philippe' },
      { id: 'r3', text: 'não precisa, foi um presente', time: '09:15', isRight: true, senderName: 'Philippe' },
      { id: 'r4', text: 'mas se você quiser me ver...', time: '09:16', isRight: true, senderName: 'Philippe' },
    ],
    interludePhrase: "o destino não erra o endereço."
  },
  {
    id: 'reconstruindo-nos',
    type: 'chat',
    emoji: '💝',
    title: 'reconstruindo nós',
    dateLabel: 'Capítulo IX • Peça por peça',
    location: 'De volta ao lar',
    quote: '"obrigada por ter voltado pra mim. obrigada por não desistir de nós."',
    content: [
      'Ter você de volta me fez ter certeza de uma coisa: eu não quero viver nem mais um dia longe de você.',
      'Você voltou e trouxe a luz de volta. Trouxe a paz que eu tinha perdido, o sorriso que tinha ficado guardado.',
      'Cada conversa era uma peça sendo recolocada no lugar. Cada encontro era a certeza de que valeu a pena esperar.'
    ],
    chatMessages: [
      { id: 'a1', text: 'obrigada por não ter desistido de mim', time: '22:47', isRight: false, senderName: 'Cristina' },
      { id: 'a2', text: 'por ter ficado 🥹', time: '22:48', isRight: false, senderName: 'Cristina' },
      { id: 'a3', text: 'eu nunca vou desistir de você', time: '22:49', isRight: true, senderName: 'Philippe' },
      { id: 'a4', text: 'nunca', time: '22:49', isRight: true, senderName: 'Philippe' },
    ],
    interludePhrase: "meu lugar favorito no mundo é ao seu lado."
  },
  {
    id: 'declaracao-completa',
    type: 'chat',
    emoji: '💖',
    title: 'eu te amo (de verdade)',
    dateLabel: 'Capítulo X • A certeza',
    location: 'Sem medo de sentir',
    quote: '"com todo meu corpo, com toda a minha alma..."',
    content: [
      'E então você disse. Disse de um jeito que fez meu peito apertar e os olhos encherem.',
      'Não era mais apenas uma paixão passageira. Era amor. Aquele amor que resiste, que volta, que fica, que escolhe todos os dias.',
      'Eu reli essas mensagens mil vezes. A intensidade de cada palavra só cresce com o tempo.'
    ],
    chatMessages: [
      { id: 'd1', text: 'quero que saiba, que eu te amo', time: '22:25', isRight: false, senderName: 'Cristina' },
      { id: 'd2', text: 'de verdade mesmo', time: '22:25', isRight: false, senderName: 'Cristina' },
      { id: 'd3', text: 'com todo meu corpo', time: '22:26', isRight: false, senderName: 'Cristina' },
      { id: 'd4', text: 'com toda a minha alma', time: '22:26', isRight: false, senderName: 'Cristina' },
      { id: 'd5', text: 'tô com uma saudade imensa', time: '22:27', isRight: false, senderName: 'Cristina' },
      { id: 'd6', text: 'eu também te amo', time: '22:28', isRight: true, senderName: 'Philippe' },
      { id: 'd7', text: 'mais do que eu consigo colocar em palavras', time: '22:28', isRight: true, senderName: 'Philippe' },
    ],
    interludePhrase: "e então, éramos um. de verdade."
  },
  {
    id: 'nossa-historia-visual',
    type: 'image',
    emoji: '🎞️',
    title: 'nossa história em imagens',
    dateLabel: 'Capítulo XI • Retratos de nós',
    location: 'Em cada fotografia',
    quote: '"fecho os olhos e agradeço por cada capítulo que vivemos juntos."',
    content: [
      'Olho para as nossas fotos e vejo a nossa jornada inteira. Os sorrisos, os abraços, os momentos roubados.',
      'Cada imagem conta uma história. Cada expressão guarda um sentimento. E todas elas me levam até você.',
      'Não existe passado sem você no meu futuro. Não existe eu sem nós.'
    ],
    imageUrl: 'https://i.imgur.com/60eCSMU.png',
    imageCaption: 'cada foto é uma prova\nde que a gente foi feito um pro outro',
    interludePhrase: "cada pedaço de mim ama cada pedaço seu."
  },
  {
    id: 'hoje-o-dia',
    type: 'text',
    emoji: '📅',
    title: 'hoje',
    dateLabel: 'Capítulo XII • O presente',
    location: 'Aqui e agora',
    quote: '"tudo o que passamos foi pra nos trazer até este exato momento."',
    content: [
      'Hoje eu acordei diferente. Com uma certeza que martelava no peito e não me deixava em paz.',
      'Não quero mais perder tempo. A vida é curta demais para não estar com quem faz a nossa alma vibrar.',
      'Você foi. Você voltou. E agora, eu quero garantir que você fique. Pra sempre, se você deixar.',
      'Cada despedida, cada lágrima, cada reencontro... tudo nos trouxe até aqui.'
    ],
    interludePhrase: "chegou a hora de transformar essa história em para sempre."
  },
  {
    id: 'proxima-pagina',
    type: 'text',
    emoji: '♾️',
    title: 'a próxima página',
    dateLabel: 'Capítulo XIII • O amanhã',
    location: 'Nosso futuro',
    quote: '"talvez o sempre seja muito tempo. mas é exatamente o tempo que eu quero tentar com você."',
    content: [
      'Dizem que nada dura pra sempre. Mas eu quero provar que eles estão errados.',
      'Cristina, a gente já escreveu o começo dessa história. Sobrevivemos ao meio turbulento, ao tempo separados, à saudade.',
      'Agora só falta uma coisa pra essa história ficar completa...'
    ]
  }
];
