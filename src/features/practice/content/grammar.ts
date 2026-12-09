import type { GrammarTopic } from '../../../types'
import { choice as c } from './helpers'

export const GRAMMAR_TOPICS: GrammarTopic[] = [
  {
    id: 'present-simple-continuous',
    title: 'Presente simple y presente continuo',
    level: 'A1',
    notes:
      'Presente simple (I work, she works): hábitos, rutinas y hechos. Pregunta con do/does y negación con don\'t/doesn\'t; en he/she/it el verbo lleva -s. Se usa con always, usually, every day.\n' +
      'Presente continuo (I am working): lo que pasa ahora o en estos días. Estructura: am/is/are + verbo-ing. Se usa con now, at the moment, today.\n' +
      'Los verbos de estado (know, like, want, believe, understand) casi nunca van en continuo.',
    questions: [
      c('gr-present-1', 'She ___ in a bank.', ['works', 'work', 'is working', 'working'], 0, 'Es un trabajo habitual (rutina), así que va en presente simple y con -s en la tercera persona: she works.'),
      c('gr-present-2', 'Look! The baby ___ .', ['sleeps', 'is sleeping', 'sleep', 'does sleeping'], 1, '"Look!" indica que pasa ahora mismo: presente continuo (is sleeping).'),
      c('gr-present-3', '___ you like coffee?', ['Do', 'Does', 'Are', 'Is'], 0, 'En el presente simple las preguntas con you se forman con do: Do you like...?'),
      c('gr-present-4', 'He ___ TV at the moment.', ['doesn\'t watch', 'isn\'t watching', 'not watching', 'don\'t watching'], 1, '"At the moment" pide presente continuo, y la negación es isn\'t + verbo-ing.'),
      c('gr-present-5', 'I usually ___ to work by bus, but today I ___ .', ['go / am driving', 'am going / drive', 'go / drive', 'am going / am driving'], 0, '"Usually" indica costumbre (presente simple: go); "today" indica algo temporal ahora (presente continuo: am driving).'),
      c('gr-present-6', 'My brother ___ like spicy food.', ['don\'t', 'doesn\'t', 'isn\'t', 'not'], 1, 'Con he/she/it la negación del presente simple es doesn\'t + verbo base.'),
      c('gr-present-7', 'How often ___ they play tennis?', ['do', 'does', 'are', 'is'], 0, 'How often pregunta por frecuencia (hábito): presente simple. Con they, do.'),
      c('gr-present-8', 'Which sentence is correct?', ['I am knowing the answer.', 'I know the answer.', 'I\'m know the answer.', 'I knowing the answer.'], 1, 'Know es un verbo de estado: no se usa en continuo. Se dice I know.'),
    ],
  },
  {
    id: 'articles-quantifiers',
    title: 'Artículos y cantidades (a, the, some, any, much, many)',
    level: 'A1',
    notes:
      'A/an con cosas contables en singular, no concretas: a book, an apple (an antes de sonido vocálico). The cuando ya sabemos de qué se habla o solo hay uno: the sun.\n' +
      'Contables (people, books): many, a few, few. Incontables (water, time, money): much, a little, little.\n' +
      'Some en afirmativas; any en negativas y preguntas. A lot of vale para los dos tipos.',
    questions: [
      c('gr-articles-1', 'I have ___ apple and ___ orange.', ['an / an', 'a / an', 'an / a', 'the / a'], 0, 'Apple y orange empiezan con sonido vocálico: an apple, an orange.'),
      c('gr-articles-2', 'There isn\'t ___ milk in the fridge.', ['any', 'some', 'many', 'a'], 0, 'En negativas se usa any. Milk es incontable, así que tampoco vale many ni a.'),
      c('gr-articles-3', 'How ___ people are there in your class?', ['much', 'many', 'a lot', 'any'], 1, 'People es contable en plural: how many.'),
      c('gr-articles-4', '___ sun rises in the east.', ['A', 'An', 'The', 'Some'], 2, 'Solo hay un sol: se usa the.'),
      c('gr-articles-5', 'She plays ___ guitar very well.', ['a', 'the', 'an', 'no article'], 1, 'Con los instrumentos musicales se suele usar the: play the guitar.'),
      c('gr-articles-6', 'I\'d like ___ water, please.', ['some', 'many', 'a few', 'an'], 0, 'En ofrecimientos y peticiones se usa some, incluso en preguntas: Would you like some water?'),
      c('gr-articles-7', 'We have very ___ time. Hurry up!', ['few', 'little', 'a few', 'many'], 1, 'Time es incontable: little (poco, casi nada). Few y a few son para contables.'),
      c('gr-articles-8', '___ people think English is easy.', ['Much', 'Many', 'A little', 'An'], 1, 'People es contable en plural: many people.'),
    ],
  },
  {
    id: 'past-simple-continuous',
    title: 'Pasado simple y pasado continuo',
    level: 'A2',
    notes:
      'Pasado simple: acciones terminadas en un momento concreto (I saw, she went). Negación y pregunta con did + verbo base: Did you go? I didn\'t watch.\n' +
      'Pasado continuo (was/were + -ing): una acción en desarrollo en el pasado, a menudo interrumpida por otra en pasado simple: I was cooking when she called.\n' +
      'Used to + verbo: costumbres del pasado que ya no se dan: I used to swim every day.',
    questions: [
      c('gr-past-1', 'Yesterday I ___ a great film.', ['see', 'saw', 'seen', 'was seeing'], 1, 'Acción terminada ayer: pasado simple. El pasado irregular de see es saw.'),
      c('gr-past-2', 'She ___ the door when the phone rang.', ['opened', 'was opening', 'has opened', 'opens'], 1, 'La acción larga (abrir la puerta) fue interrumpida por otra corta: pasado continuo.'),
      c('gr-past-3', '___ you go to the party last night?', ['Do', 'Did', 'Were', 'Have'], 1, 'La pregunta en pasado simple se forma con did + verbo base.'),
      c('gr-past-4', 'I didn\'t ___ the news yesterday.', ['watched', 'watch', 'watching', 'watches'], 1, 'Tras didn\'t el verbo va en forma base: didn\'t watch.'),
      c('gr-past-5', 'While we ___ dinner, the lights went out.', ['had', 'were having', 'have', 'are having'], 1, 'While introduce una acción en desarrollo: pasado continuo.'),
      c('gr-past-6', 'When I was a child, I ___ in the river every summer.', ['swim', 'used to swimming', 'used to swim', 'was used to swim'], 2, 'Para hábitos del pasado se usa used to + verbo base.'),
      c('gr-past-7', 'He ___ a letter when his boss came in.', ['wrote', 'was writing', 'has written', 'writes'], 1, 'Estaba en medio de la acción cuando ocurrió otra: pasado continuo.'),
      c('gr-past-8', 'They ___ to Paris last year.', ['were going', 'went', 'have gone', 'go'], 1, 'Last year es un tiempo terminado: pasado simple (went).'),
    ],
  },
  {
    id: 'future-forms',
    title: 'El futuro: will, going to y presente continuo',
    level: 'A2',
    notes:
      'Will: decisiones en el momento de hablar, promesas, ofrecimientos y predicciones basadas en opinión (I think it will rain).\n' +
      'Be going to: planes ya decididos y predicciones con pruebas visibles (Look at the clouds! It\'s going to rain).\n' +
      'Presente continuo: citas y planes ya organizados (I\'m meeting Sam at six).\n' +
      'Después de will va siempre el verbo base, sin to.',
    questions: [
      c('gr-future-1', 'Look at those clouds! It ___ rain.', ['will', 'is going to', 'rains', 'is going'], 1, 'Hay una prueba visible (las nubes): going to.'),
      c('gr-future-2', 'There\'s no milk. I ___ some now.', ['\'ll get', 'am going get', 'get', 'am getting'], 0, 'Decisión tomada en el momento de hablar: will (\'ll).'),
      c('gr-future-3', 'We ___ my parents on Saturday. We\'ve already booked the train.', ['are visiting', 'will visit', 'visit', 'are going visit'], 0, 'Plan ya organizado (billete comprado): presente continuo.'),
      c('gr-future-4', 'I think she ___ the job. She\'s very good.', ['will get', 'is getting', 'gets', 'is going get'], 0, 'Predicción basada en una opinión (I think): will.'),
      c('gr-future-5', 'I promise I ___ you tomorrow.', ['call', 'will call', 'am calling', 'am going call'], 1, 'Las promesas se hacen con will.'),
      c('gr-future-6', 'Don\'t worry. I ___ you with the bags.', ['help', 'will help', 'am helping', 'helping'], 1, 'Un ofrecimiento espontáneo lleva will.'),
      c('gr-future-7', 'She ___ a baby in May. She told us last week.', ['has', 'is going to have', 'had', 'is have'], 1, 'Plan o hecho ya decidido: be going to (también valdría is having).'),
      c('gr-future-8', 'Which sentence is NOT correct?', ['I\'m meeting Sam at six.', 'It will to rain later.', 'We\'re going to move house.', 'The shop opens at nine.'], 1, 'Después de will va el verbo base sin to: It will rain.'),
    ],
  },
  {
    id: 'comparatives-superlatives',
    title: 'Comparativos y superlativos',
    level: 'A2',
    notes:
      'Adjetivos cortos: taller, the tallest. Adjetivos largos: more expensive, the most expensive. Irregulares: good - better - the best; bad - worse - the worst.\n' +
      'Comparación de igualdad: as + adjetivo + as (not as tall as). Se compara con than.\n' +
      'Much/far/a lot + comparativo = mucho más. The + comparativo, the + comparativo: cuanto más..., más...',
    questions: [
      c('gr-comp-1', 'My sister is ___ than me.', ['tall', 'taller', 'more tall', 'the tallest'], 1, 'Adjetivo corto + -er + than: taller than.'),
      c('gr-comp-2', 'This is the ___ book I\'ve ever read.', ['more good', 'best', 'better', 'most good'], 1, 'Good es irregular: good - better - best. Superlativo: the best.'),
      c('gr-comp-3', 'London is ___ expensive than Madrid.', ['more', 'most', 'very', 'as'], 0, 'Adjetivo largo en comparativo: more expensive than.'),
      c('gr-comp-4', 'He isn\'t as ___ as his brother.', ['taller', 'tall', 'tallest', 'more tall'], 1, 'En as...as el adjetivo va en su forma base: as tall as.'),
      c('gr-comp-5', 'Today is ___ day of the year.', ['the hottest', 'hottest', 'the most hot', 'more hot'], 0, 'Hot es corto y duplica la t: the hottest.'),
      c('gr-comp-6', 'The more I practise, ___ I speak.', ['the better', 'better', 'the best', 'more better'], 0, 'Estructura the + comparativo, the + comparativo: the more..., the better.'),
      c('gr-comp-7', 'She drives ___ than her father.', ['more careful', 'more carefully', 'carefuller', 'most carefully'], 1, 'Para comparar un verbo hace falta un adverbio: more carefully.'),
      c('gr-comp-8', 'Their flat is much ___ than ours.', ['biggest', 'more big', 'bigger', 'the bigger'], 2, 'Much + comparativo: much bigger than.'),
    ],
  },
  {
    id: 'conditionals-0-1',
    title: 'Condicionales 0 y 1',
    level: 'A2',
    notes:
      'Condicional 0: verdades generales. If + presente, presente (If you heat ice, it melts).\n' +
      'Condicional 1: situaciones reales o posibles en el futuro. If + presente, will + verbo base (If it rains, we will stay home).\n' +
      'Después de if nunca se usa will para el futuro. Unless = if not.',
    questions: [
      c('gr-cond01-1', 'If you heat ice, it ___ .', ['melts', 'will melt', 'melted', 'would melt'], 0, 'Es una verdad general: condicional 0, presente en las dos partes.'),
      c('gr-cond01-2', 'If it rains tomorrow, we ___ at home.', ['stay', 'will stay', 'would stay', 'stayed'], 1, 'Posibilidad real en el futuro: if + presente, will + verbo.'),
      c('gr-cond01-3', 'If I ___ time, I\'ll call you.', ['will have', 'have', 'had', 'would have'], 1, 'Tras if se usa presente, no will.'),
      c('gr-cond01-4', 'She\'ll be late if she ___ the bus.', ['will miss', 'misses', 'missed', 'would miss'], 1, 'If + presente simple: misses.'),
      c('gr-cond01-5', '___ you leave now, you\'ll catch the train.', ['Unless', 'If', 'While', 'Because'], 1, 'Unless significa if not; aquí el sentido es afirmativo: If.'),
      c('gr-cond01-6', 'We won\'t go out ___ the weather improves.', ['if', 'unless', 'because', 'so that'], 1, 'Unless = a menos que: no saldremos a menos que mejore el tiempo.'),
      c('gr-cond01-7', 'If you mix blue and yellow, you ___ green.', ['get', 'will got', 'getting', 'gets'], 0, 'Verdad general con you: presente simple, get.'),
      c('gr-cond01-8', 'What will you do if you ___ your keys?', ['will lose', 'lose', 'lost', 'losing'], 1, 'If + presente simple, aunque el sentido sea futuro.'),
    ],
  },
  {
    id: 'present-perfect',
    title: 'Present perfect',
    level: 'B1',
    notes:
      'Estructura: have/has + participio (I have seen, she has gone).\n' +
      'Se usa para experiencias (Have you ever...?), acciones que continúan hasta ahora (I have lived here for five years) y resultados presentes.\n' +
      'For + duración; since + punto de partida. Already, yet, just, ever, never.\n' +
      'No se usa con tiempos terminados (yesterday, last year, ago): ahí va pasado simple. Has been = ha estado/ido y volvió; has gone = ha ido y sigue allí.',
    questions: [
      c('gr-pp-1', 'I ___ in Madrid since 2019.', ['live', 'have lived', 'lived', 'am lived'], 1, 'Acción que empezó en el pasado y continúa, con since: present perfect.'),
      c('gr-pp-2', 'She has ___ finished her homework.', ['yet', 'already', 'since', 'ago'], 1, 'Already va en afirmativas entre have/has y el participio.'),
      c('gr-pp-3', 'Have you ever ___ sushi?', ['ate', 'eaten', 'eat', 'eating'], 1, 'Have + participio: eaten.'),
      c('gr-pp-4', 'I ___ him yesterday.', ['have seen', 'saw', 'had seen', 'see'], 1, 'Yesterday es un tiempo terminado: pasado simple.'),
      c('gr-pp-5', 'How long ___ you known her?', ['did', 'have', 'do', 'are'], 1, 'How long + have you known: duración hasta ahora.'),
      c('gr-pp-6', 'They\'ve been married ___ ten years.', ['since', 'for', 'ago', 'during'], 1, 'For se usa con una duración (ten years).'),
      c('gr-pp-7', 'He hasn\'t called me ___ Monday.', ['for', 'since', 'in', 'from'], 1, 'Since se usa con el punto de partida (Monday).'),
      c('gr-pp-8', 'Ben ___ to Rome twice. (He\'s not there now.)', ['has been', 'has gone', 'went', 'is been'], 0, 'Has been = ha estado (y ha vuelto). Has gone significaría que aún está allí.'),
    ],
  },
  {
    id: 'modal-verbs',
    title: 'Verbos modales: obligación, deducción y consejo',
    level: 'B1',
    notes:
      'Obligación: must / have to. Prohibición: mustn\'t. Ausencia de obligación: don\'t have to / needn\'t.\n' +
      'Consejo: should / ought to. Habilidad en el pasado: could.\n' +
      'Deducción: must be (seguro que sí), might/may/could be (quizá), can\'t be (seguro que no).\n' +
      'Críticas del pasado: should have + participio. Los modales van seguidos de verbo base sin to.',
    questions: [
      c('gr-modal-1', 'You ___ wear a seatbelt. It\'s the law.', ['might', 'must', 'would', 'could'], 1, 'Una obligación legal se expresa con must o have to.'),
      c('gr-modal-2', 'You ___ wear a suit. Jeans are fine.', ['mustn\'t', 'don\'t have to', 'can\'t', 'shouldn\'t'], 1, 'No es obligatorio: don\'t have to. Mustn\'t significaría que está prohibido.'),
      c('gr-modal-3', 'It ___ be Tom. He\'s in Paris this week.', ['mustn\'t', 'can\'t', 'needn\'t', 'shouldn\'t'], 1, 'Deducción negativa segura: can\'t be.'),
      c('gr-modal-4', 'I think you ___ see a doctor.', ['should', 'must to', 'have', 'would to'], 0, 'Para dar un consejo: should + verbo base.'),
      c('gr-modal-5', 'She ___ be at home. I\'m not sure.', ['might', 'ought', 'would', 'has'], 0, 'Posibilidad no segura: might be.'),
      c('gr-modal-6', 'When I was younger, I ___ run 10 km easily.', ['can', 'could', 'am able', 'might'], 1, 'Habilidad en el pasado: could.'),
      c('gr-modal-7', '___ I borrow your pen, please?', ['May', 'Must', 'Should', 'Would'], 0, 'Para pedir permiso de forma educada: May I...? (o Can/Could I...?).'),
      c('gr-modal-8', 'You ___ have told me! I was so worried.', ['should', 'can', 'might to', 'need'], 0, 'Crítica sobre el pasado: should have + participio.'),
    ],
  },
  {
    id: 'second-conditional',
    title: 'Segundo condicional',
    level: 'B1',
    notes:
      'Situaciones irreales o improbables en el presente o futuro: If + pasado simple, would + verbo base (If I had more money, I would travel).\n' +
      'Con el verbo be se usa were para todas las personas en registro cuidado: If I were you...\n' +
      'If I were you, I would... sirve para dar consejos.',
    questions: [
      c('gr-cond2-1', 'If I ___ rich, I would travel the world.', ['am', 'were', 'will be', 'would be'], 1, 'Situación irreal: If + pasado, y con be se usa were.'),
      c('gr-cond2-2', 'She would help you if she ___ time.', ['has', 'had', 'would have', 'will have'], 1, 'If + pasado simple: had.'),
      c('gr-cond2-3', 'What ___ you do if you won the lottery?', ['will', 'would', 'did', 'do'], 1, 'Segundo condicional: would + verbo base en la otra parte.'),
      c('gr-cond2-4', 'If I were you, I ___ that job.', ['take', 'would take', 'will take', 'took'], 1, 'Consejo con If I were you: would + verbo.'),
      c('gr-cond2-5', 'I wouldn\'t say that if I ___ you.', ['am', 'were', 'will be', 'have been'], 1, 'If I were you, la fórmula de consejo.'),
      c('gr-cond2-6', 'If he ___ harder, he could pass.', ['would study', 'studied', 'studies', 'has studied'], 1, 'Tras if va pasado simple, nunca would.'),
      c('gr-cond2-7', 'Which sentence is a second conditional?', ['If I see her, I\'ll tell her.', 'If I had wings, I would fly.', 'If I had seen her, I would have told her.', 'If you heat water, it boils.'], 1, 'If + pasado simple, would + verbo: situación imaginaria.'),
      c('gr-cond2-8', 'They ___ a bigger house if they had more money.', ['will buy', 'would buy', 'bought', 'buy'], 1, 'Resultado imaginario: would buy.'),
    ],
  },
  {
    id: 'relative-clauses',
    title: 'Oraciones de relativo',
    level: 'B1',
    notes:
      'Who para personas, which para cosas, that para ambos en las especificativas. Whose indica posesión; where, lugar.\n' +
      'Especificativas (sin comas): dan información necesaria y se puede omitir el pronombre si no es sujeto (The book I bought).\n' +
      'Explicativas (con comas): información extra; no admiten that. My brother, who lives in Rome, is an architect.',
    questions: [
      c('gr-rel-1', 'The woman ___ lives next door is a nurse.', ['which', 'who', 'whose', 'where'], 1, 'Se refiere a una persona y es el sujeto: who.'),
      c('gr-rel-2', 'This is the house ___ I grew up.', ['who', 'which', 'where', 'whose'], 2, 'Where sustituye a un lugar: la casa donde crecí.'),
      c('gr-rel-3', 'That\'s the man ___ car was stolen.', ['who', 'whose', 'which', 'whom\'s'], 1, 'Whose indica posesión: el hombre cuyo coche...'),
      c('gr-rel-4', 'The book ___ I bought yesterday is great.', ['who', 'whose', 'which', 'where'], 2, 'Se refiere a una cosa: which (o that).'),
      c('gr-rel-5', 'Is this the restaurant ___ you told me about?', ['where', 'what', 'whose', 'that'], 3, 'Con about al final no vale where: that (o which, o nada).'),
      c('gr-rel-6', 'My brother, ___ lives in Rome, is an architect.', ['that', 'who', 'which', 'whose'], 1, 'En una explicativa (con comas) no se usa that: who.'),
      c('gr-rel-7', 'Which sentence is correct?', ['The film what we saw was great.', 'The film that we saw was great.', 'The film we saw it was great.', 'The film who we saw was great.'], 1, 'What no es un pronombre relativo; y no se repite el objeto (it).'),
      c('gr-rel-8', 'Everything ___ she said was true.', ['which', 'what', 'that', 'who'], 2, 'Tras everything, all, nothing se usa that.'),
    ],
  },
  {
    id: 'passive-voice',
    title: 'La voz pasiva',
    level: 'B2',
    notes:
      'Be + participio. El tiempo lo marca el verbo be: is built, was built, has been built, will be built, is being built, had been built.\n' +
      'Se usa cuando el agente no importa o no se conoce. Con by se añade quién hace la acción.\n' +
      'Verbos con dos objetos: She was given a prize (la persona pasa a sujeto).\n' +
      'Después de preposición, gerundio pasivo: being told.',
    questions: [
      c('gr-passive-1', 'The bridge ___ in 1932.', ['built', 'was built', 'is built', 'has built'], 1, 'Pasivo en pasado simple: was + participio.'),
      c('gr-passive-2', 'English ___ all over the world.', ['speaks', 'is spoken', 'is speaking', 'spoke'], 1, 'Pasivo en presente simple: is spoken.'),
      c('gr-passive-3', 'My car ___ at the moment.', ['repairs', 'is repaired', 'is being repaired', 'has repaired'], 2, 'Acción en curso en pasivo: is being + participio.'),
      c('gr-passive-4', 'The letters ___ by the time we arrived.', ['had been sent', 'had sent', 'were sending', 'have been sent'], 0, 'Acción anterior a otra en el pasado y en pasivo: had been sent.'),
      c('gr-passive-5', 'The new law ___ next month.', ['will introduce', 'will be introduced', 'is introduce', 'will introduced'], 1, 'Futuro pasivo: will be + participio.'),
      c('gr-passive-6', 'What is the passive of "They gave her a prize"?', ['She was given a prize.', 'A prize gave her.', 'She gave a prize.', 'A prize has been gave to her.'], 0, 'La persona pasa a ser sujeto: She was given a prize.'),
      c('gr-passive-7', 'I don\'t like ___ what to do.', ['being told', 'telling', 'to tell', 'be told'], 0, 'Tras like (gusto) va gerundio, y en pasivo es being + participio.'),
      c('gr-passive-8', 'Nothing ___ yet about the accident.', ['has been said', 'has said', 'is saying', 'said'], 0, 'Present perfect pasivo: has been said.'),
    ],
  },
  {
    id: 'reported-speech',
    title: 'Estilo indirecto',
    level: 'B2',
    notes:
      'Al contar lo que otro dijo, el verbo suele "retroceder": presente → pasado, pasado → past perfect, will → would, can → could.\n' +
      'Preguntas: sin inversión y con if/whether (She asked if I liked it) o con la palabra interrogativa (He asked where she lived).\n' +
      'Órdenes: told/asked + persona + (not) to + verbo. Say no lleva persona; tell sí (She told me).\n' +
      'Cambian también las referencias: here → there, today → that day.',
    questions: [
      c('gr-reported-1', '"I\'m tired," she said. → She said she ___ tired.', ['is', 'was', 'has been', 'were'], 1, 'El presente retrocede a pasado simple: was.'),
      c('gr-reported-2', '"I\'ll call you," he said. → He said he ___ me.', ['will call', 'would call', 'called', 'calls'], 1, 'Will pasa a would en estilo indirecto.'),
      c('gr-reported-3', '"Do you like pizza?" she asked me. → She asked me ___ pizza.', ['if I liked', 'do I like', 'if did I like', 'that I liked'], 0, 'Las preguntas de sí/no se introducen con if o whether y sin inversión.'),
      c('gr-reported-4', '"Don\'t touch it!" he told us. → He told us ___ it.', ['not touch', 'not to touch', 'to don\'t touch', 'didn\'t touch'], 1, 'Orden negativa en indirecto: told + persona + not to + verbo.'),
      c('gr-reported-5', '"I\'ve finished," said Jo. → Jo said she ___ finished.', ['has', 'had', 'was', 'have'], 1, 'Present perfect pasa a past perfect: had finished.'),
      c('gr-reported-6', '"Where do you live?" he asked her. → He asked her where ___ .', ['did she live', 'she lived', 'she live', 'lives she'], 1, 'Sin inversión y con el verbo en pasado: where she lived.'),
      c('gr-reported-7', 'She ___ me that she was leaving.', ['said', 'told', 'spoke', 'asked'], 1, 'Tell lleva complemento de persona (told me); say no.'),
      c('gr-reported-8', 'He asked me ___ I could help him.', ['that', 'if', 'what', 'to'], 1, 'Una pregunta de sí/no se introduce con if.'),
    ],
  },
  {
    id: 'gerund-infinitive',
    title: 'Gerundio o infinitivo',
    level: 'B2',
    notes:
      'Gerundio (-ing) tras: enjoy, avoid, suggest, finish, mind, keep, look forward to, preposiciones.\n' +
      'Infinitivo con to tras: decide, want, hope, afford, manage, refuse, promise.\n' +
      'Cambian de significado: stop doing (dejar de hacer) / stop to do (parar para hacer); remember doing (recordar algo hecho) / remember to do (acordarse de hacer).\n' +
      'Be/get used to + gerundio = estar acostumbrado.',
    questions: [
      c('gr-gerund-1', 'I enjoy ___ to music.', ['listen', 'to listen', 'listening', 'listened'], 2, 'Enjoy va seguido de gerundio.'),
      c('gr-gerund-2', 'She decided ___ a new car.', ['buying', 'to buy', 'buy', 'bought'], 1, 'Decide va seguido de infinitivo con to.'),
      c('gr-gerund-3', 'He suggested ___ to the cinema.', ['to go', 'going', 'go', 'went'], 1, 'Suggest va seguido de gerundio.'),
      c('gr-gerund-4', 'I\'m looking forward to ___ you.', ['see', 'to see', 'seeing', 'saw'], 2, 'En look forward to, to es una preposición: va gerundio.'),
      c('gr-gerund-5', 'I stopped ___ because I was tired.', ['to run', 'running', 'run', 'ran'], 1, 'Stop + gerundio = dejar de hacer algo.'),
      c('gr-gerund-6', 'Remember ___ the door when you leave.', ['locking', 'to lock', 'lock', 'locked'], 1, 'Remember to do = acordarse de hacer algo (en el futuro).'),
      c('gr-gerund-7', 'She\'s used to ___ up early.', ['get', 'getting', 'got', 'be got'], 1, 'Be used to + gerundio = estar acostumbrada a.'),
      c('gr-gerund-8', 'He can\'t afford ___ a new phone.', ['buying', 'to buy', 'buy', 'for buying'], 1, 'Afford va seguido de infinitivo con to.'),
    ],
  },
  {
    id: 'third-conditional',
    title: 'Tercer condicional y condicionales mixtos',
    level: 'B2',
    notes:
      'Tercer condicional: situaciones imaginarias en el pasado, a menudo con arrepentimiento. If + past perfect, would have + participio (If I had studied, I would have passed).\n' +
      'Mixto: pasado que afecta al presente: If I had taken the job, I would be living in Berlin now.\n' +
      'Forma formal con inversión: Had I known, I would have told you.',
    questions: [
      c('gr-cond3-1', 'If I ___ harder, I would have passed.', ['studied', 'had studied', 'would study', 'have studied'], 1, 'Tercer condicional: if + past perfect.'),
      c('gr-cond3-2', 'She ___ the bus if she had left earlier.', ['wouldn\'t miss', 'wouldn\'t have missed', 'won\'t miss', 'hadn\'t missed'], 1, 'Resultado imaginario en el pasado: would have + participio.'),
      c('gr-cond3-3', 'If we ___ the map, we wouldn\'t have got lost.', ['took', 'had taken', 'would take', 'take'], 1, 'If + past perfect: had taken.'),
      c('gr-cond3-4', 'If I had taken the job, I ___ in Berlin now.', ['would have lived', 'would be living', 'had lived', 'will live'], 1, 'Condicional mixto: causa en el pasado, resultado en el presente (would be living).'),
      c('gr-cond3-5', 'I would be happier now if I ___ that job.', ['didn\'t leave', 'hadn\'t left', 'wouldn\'t leave', 'haven\'t left'], 1, 'Causa en el pasado: past perfect, hadn\'t left.'),
      c('gr-cond3-6', 'Had I known, I ___ you.', ['would tell', 'would have told', 'told', 'had told'], 1, 'Had I known = If I had known: would have told.'),
      c('gr-cond3-7', 'What would you have done if you ___ him?', ['had met', 'met', 'would meet', 'have met'], 0, 'If + past perfect: had met.'),
      c('gr-cond3-8', 'Which sentence expresses regret about the past?', ['If it rains, I\'ll stay in.', 'If I had more time, I\'d read more.', 'If I had listened, I wouldn\'t have made that mistake.', 'If you heat it, it melts.'], 2, 'Tercer condicional: lamenta algo que ya no se puede cambiar.'),
    ],
  },
  {
    id: 'wish-if-only',
    title: 'Wish e if only',
    level: 'B2',
    notes:
      'Deseo sobre el presente: wish + pasado simple (I wish I had more time). Se usa were con todas las personas.\n' +
      'Arrepentimiento del pasado: wish + past perfect (I wish I hadn\'t lost my keys).\n' +
      'Queja o deseo de cambio de conducta ajena: wish + would (I wish it would stop raining).\n' +
      'If only es más enfático. It\'s time + pasado simple: ya es hora de que...',
    questions: [
      c('gr-wish-1', 'I wish I ___ more free time.', ['have', 'had', 'would have', 'will have'], 1, 'Deseo sobre el presente: wish + pasado simple.'),
      c('gr-wish-2', 'She wishes she ___ the exam. (She failed it.)', ['passed', 'had passed', 'would pass', 'has passed'], 1, 'Arrepentimiento del pasado: wish + past perfect.'),
      c('gr-wish-3', 'I wish it ___ raining.', ['stops', 'would stop', 'will stop', 'stopping'], 1, 'Para quejarse de algo y desear que cambie: wish + would.'),
      c('gr-wish-4', 'If only I ___ the answer! (I don\'t know it.)', ['know', 'knew', 'had known', 'would know'], 1, 'If only + pasado simple para el presente.'),
      c('gr-wish-5', 'I wish I ___ the keys. Now I\'m locked out.', ['hadn\'t lost', 'didn\'t lose', 'wouldn\'t lose', 'haven\'t lost'], 0, 'Arrepentimiento del pasado: past perfect.'),
      c('gr-wish-6', 'If only we ___ earlier! We missed the train.', ['left', 'had left', 'would leave', 'leave'], 1, 'Arrepentimiento sobre el pasado: if only + past perfect.'),
      c('gr-wish-7', 'He wishes he ___ taller.', ['is', 'were', 'would be', 'has been'], 1, 'Deseo sobre el presente: pasado, con were.'),
      c('gr-wish-8', 'It\'s time we ___ home.', ['go', 'went', 'will go', 'are going'], 1, 'It\'s time + pasado simple (valor de presente): ya es hora de irnos.'),
    ],
  },
  {
    id: 'inversion',
    title: 'Inversión tras adverbios negativos',
    level: 'C1',
    notes:
      'Tras adverbios negativos o restrictivos al principio de la frase, el auxiliar va antes del sujeto: Never have I seen..., Rarely do we see..., Not only did he..., Hardly had she... when..., No sooner had we... than...\n' +
      'Only after / Only then + inversión: Only after the meeting did I learn the truth.\n' +
      'Under no circumstances / On no account + inversión. Condicional formal: Should you need help (= If you need help), Were I you, Had I known.',
    questions: [
      c('gr-inv-1', 'Never ___ such a beautiful view.', ['I have seen', 'have I seen', 'I saw', 'did I saw'], 1, 'Never al principio exige inversión: have I seen.'),
      c('gr-inv-2', 'Not only ___ late, but he also forgot the documents.', ['he arrived', 'did he arrive', 'he did arrive', 'arrived he'], 1, 'Not only + auxiliar + sujeto: did he arrive.'),
      c('gr-inv-3', 'Hardly ___ the house when it started to rain.', ['she had left', 'had she left', 'she left', 'did she leave'], 1, 'Hardly + had + sujeto + participio, seguido de when.'),
      c('gr-inv-4', 'Rarely ___ such generosity.', ['we see', 'do we see', 'we do see', 'see we'], 1, 'Rarely al principio: do we see.'),
      c('gr-inv-5', 'Only after the meeting ___ the truth.', ['I learned', 'did I learn', 'I did learn', 'learned I'], 1, 'Only after + inversión: did I learn.'),
      c('gr-inv-6', 'No sooner had we sat down ___ the music started.', ['than', 'when', 'that', 'as'], 0, 'No sooner se acompaña de than (hardly de when).'),
      c('gr-inv-7', 'Under no circumstances ___ the door.', ['you should open', 'should you open', 'you open', 'do you should open'], 1, 'Under no circumstances + inversión: should you open.'),
      c('gr-inv-8', 'Which sentence means "If you need any help, call me"?', ['Should you need any help, call me.', 'Did you need any help, call me.', 'Need you should help, call me.', 'Were you need any help, call me.'], 0, 'Should you + verbo es la forma formal de if you.'),
    ],
  },
]
