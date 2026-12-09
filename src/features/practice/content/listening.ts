import type { ListeningScenario } from '../../../types'
import { choice as c } from './helpers'

/**
 * Formato del guion: una línea por intervención. Una línea puede empezar con "Nombre: ".
 * Los huecos se marcan [[n:texto]]: n es el índice del hueco y "texto" lo que se oye.
 */
const gap = (index: number, ...accept: string[]) => ({ index, answer: { accept } })

export const LISTENING_SCENARIOS: ListeningScenario[] = [
  {
    id: 'li-cafe',
    title: 'En la cafetería',
    level: 'A1',
    script: [
      'Waiter: Good morning! What would you like?',
      'Customer: Hello. I\'d like a coffee with milk, please.',
      'Waiter: Of course. Anything to eat?',
      'Customer: Yes. A cheese sandwich and [[0:two]] bottles of water, please.',
      'Waiter: Would you like to sit inside or outside?',
      'Customer: Inside, please. It\'s cold today.',
      'Waiter: Of course. Take any table you like.',
      'Waiter: OK. That\'s a coffee, a sandwich and two bottles of water. That\'s [[1:eight]] euros fifty.',
      'Customer: Here you are. [[2:Ten]] euros.',
      'Waiter: Thank you. Here\'s your change: one euro fifty. Have a nice day!',
      'Customer: Thanks. You too!',
    ].join('\n'),
    gaps: [gap(0, 'two', '2'), gap(1, 'eight', '8'), gap(2, 'ten', '10')],
    questions: [
      c('li-cafe-q1', 'What does the customer order to drink?', ['Tea with milk', 'A coffee with milk', 'Orange juice', 'A hot chocolate'], 1, 'Dice: "I\'d like a coffee with milk, please", y además pide agua.'),
      c('li-cafe-q2', 'How much is the total?', ['Eight euros fifty', 'Ten euros', 'One euro fifty', 'Two euros'], 0, 'El camarero dice "That\'s eight euros fifty".'),
      c('li-cafe-q3', 'How much change does the customer get?', ['Ten euros', 'Two euros', 'One euro fifty', 'Eight euros fifty'], 2, 'Paga diez euros por 8,50: le devuelven one euro fifty.'),
    ],
  },
  {
    id: 'li-family',
    title: 'Mi familia',
    level: 'A1',
    script: [
      'My name is Lucía and I\'m [[0:eleven]] years old. I live in a small flat in Valencia with my mum, my dad and my little brother. His name is Pablo and he\'s [[1:six]]. We have a cat called Luna. She\'s [[2:black]] and white and she sleeps on my bed every night.',
      'My favourite day is Saturday. In the morning I play football with my friends. In the afternoon we visit my grandparents. They live near the beach. My grandma makes delicious paella and my grandpa tells funny stories. I love my family!',
    ].join('\n'),
    gaps: [gap(0, 'eleven', '11'), gap(1, 'six', '6'), gap(2, 'black')],
    questions: [
      c('li-family-q1', 'Who does Lucía live with?', ['Her grandparents', 'Her parents and her brother', 'Her friends', 'Only her mum'], 1, 'Vive con "my mum, my dad and my little brother".'),
      c('li-family-q2', 'What does Lucía do on Saturday morning?', ['She visits her grandparents', 'She plays football', 'She goes to the beach', 'She cooks paella'], 1, '"In the morning I play football with my friends."'),
      c('li-family-q3', 'Where do her grandparents live?', ['In Valencia city centre', 'In a small flat', 'Near the beach', 'Far away'], 2, '"They live near the beach."'),
    ],
  },
  {
    id: 'li-cinema',
    title: 'Reservar entradas de cine',
    level: 'A2',
    script: [
      'Receptionist: Grand Cinema, good afternoon.',
      'Caller: Hello. I\'d like to book tickets for the film tonight, please.',
      'Receptionist: Which film?',
      'Caller: The new comedy, Seven Days. What time does it start?',
      'Receptionist: There are two showings, at [[0:six thirty]] and at nine fifteen.',
      'Caller: Nine fifteen is better. Four tickets, please: two adults and two children.',
      'Receptionist: Adult tickets are [[1:nine]] pounds and children\'s tickets are six pounds. That\'s thirty pounds in total.',
      'Caller: Fine. Can I pay when I arrive?',
      'Receptionist: Yes, but please come at least [[2:twenty]] minutes before the film. Name, please?',
      'Caller: Brown. B-R-O-W-N.',
      'Receptionist: Thank you, Mr Brown. See you tonight!',
    ].join('\n'),
    gaps: [
      gap(0, 'six thirty', '6 30', '6.30', '6:30', 'half past six', 'half six'),
      gap(1, 'nine', '9'),
      gap(2, 'twenty', '20'),
    ],
    questions: [
      c('li-cinema-q1', 'Which showing does the caller choose?', ['The six thirty one', 'The nine fifteen one', 'The afternoon one', 'The midnight one'], 1, 'Dice: "Nine fifteen is better."'),
      c('li-cinema-q2', 'How much do the four tickets cost altogether?', ['Twenty pounds', 'Twenty-four pounds', 'Thirty pounds', 'Thirty-six pounds'], 2, 'Dos adultos a nueve libras y dos niños a seis libras son treinta en total.'),
      c('li-cinema-q3', 'When can the caller pay?', ['By phone now', 'When he arrives at the cinema', 'Tomorrow', 'He doesn\'t have to pay'], 1, 'Pregunta "Can I pay when I arrive?" y la respuesta es que sí.'),
    ],
  },
  {
    id: 'li-directions',
    title: 'Cómo llegar al museo',
    level: 'A2',
    script: [
      'Woman: Excuse me, how do I get to the museum?',
      'Man: It\'s quite easy. Go straight on along this street for about [[0:five]] minutes. Then turn left at the traffic lights.',
      'Woman: Left at the lights. OK.',
      'Man: After that, take the [[1:second]] street on the right. You\'ll see a big bookshop on the corner. The museum is opposite the bookshop, next to a small park.',
      'Woman: Is it far?',
      'Man: No, it\'s about [[2:ten]] minutes on foot. But be careful: it closes at four o\'clock on Sundays.',
      'Woman: Thank you so much. It\'s two thirty now, so I have time.',
      'Man: You\'re welcome. Enjoy your visit!',
    ].join('\n'),
    gaps: [gap(0, 'five', '5'), gap(1, 'second', '2nd'), gap(2, 'ten', '10')],
    questions: [
      c('li-directions-q1', 'Where should the woman turn left?', ['At the bookshop', 'At the park', 'At the traffic lights', 'At the museum'], 2, '"Then turn left at the traffic lights."'),
      c('li-directions-q2', 'What is opposite the museum?', ['A park', 'A bookshop', 'A café', 'A bus stop'], 1, '"The museum is opposite the bookshop, next to a small park."'),
      c('li-directions-q3', 'What time does the museum close on Sundays?', ['At two thirty', 'At four o\'clock', 'At five o\'clock', 'At six o\'clock'], 1, '"It closes at four o\'clock on Sundays." Las dos y media es la hora actual.'),
    ],
  },
  {
    id: 'li-voicemail',
    title: 'Un mensaje de voz: cambio de planes',
    level: 'B1',
    script: [
      'Hi Sara, it\'s Tom. Sorry to bother you, but I have bad news about Saturday. My car broke down this morning and the mechanic says it won\'t be ready until [[0:Monday]]. So I can\'t drive to the lake. I\'ve checked the trains: there\'s one at [[1:ten forty]], but it takes nearly two hours and costs [[2:twenty-eight]] pounds, which is a bit expensive. Would you mind picking me up from the station? If not, don\'t worry; I can take a taxi from there, though it might cost another fifteen pounds. Anyway, I really don\'t want to miss the barbecue, and I\'m bringing the dessert: a chocolate cake. Call me back tonight, after eight, please. I\'ll be at home all evening. Bye!',
    ].join('\n'),
    gaps: [
      gap(0, 'Monday'),
      gap(1, 'ten forty', '10 40', '10.40', '10:40', 'twenty to eleven'),
      gap(2, 'twenty-eight', 'twenty eight', '28'),
    ],
    questions: [
      c('li-voicemail-q1', 'Why can\'t Tom drive to the lake?', ['He has no petrol', 'His car is being repaired', 'He is ill', 'The road is closed'], 1, 'Su coche se estropeó y el mecánico no lo tendrá listo hasta el lunes.'),
      c('li-voicemail-q2', 'What does Tom say about the train?', ['It is cheap and fast', 'It is slow and quite expensive', 'It doesn\'t go to the lake', 'It leaves at night'], 1, 'Tarda casi dos horas y cuesta 28 libras, "a bit expensive".'),
      c('li-voicemail-q3', 'What is Tom going to bring to the barbecue?', ['Drinks', 'Bread', 'A chocolate cake', 'Nothing'], 2, '"I\'m bringing the dessert: a chocolate cake."'),
    ],
  },
  {
    id: 'li-interview',
    title: 'Entrevista de trabajo',
    level: 'B1',
    script: [
      'Interviewer: Thanks for coming, Ms Ortega. Tell me about your last job.',
      'Ms Ortega: I worked for a travel agency for [[0:three]] years, mainly dealing with customers by phone and email.',
      'Interviewer: Why did you leave?',
      'Ms Ortega: The company moved to another city, and I didn\'t want to relocate. Also, I wanted a job where I could use my languages. I speak English, French and a little [[1:German]].',
      'Interviewer: Good. This position involves some weekend work. Would that be a problem?',
      'Ms Ortega: Not at all, as long as I know the timetable in advance.',
      'Interviewer: We publish it a month before. The salary is [[2:twenty-four]] thousand a year. You would start on the first of March.',
      'Ms Ortega: That sounds fine to me.',
    ].join('\n'),
    gaps: [
      gap(0, 'three', '3'),
      gap(1, 'German'),
      gap(2, 'twenty-four', 'twenty four', '24'),
    ],
    questions: [
      c('li-interview-q1', 'Why did Ms Ortega leave her last job?', ['She was fired', 'The company moved to another city', 'She wanted more money', 'She disliked her boss'], 1, 'La empresa se mudó de ciudad y ella no quiso mudarse.'),
      c('li-interview-q2', 'What kind of job is she looking for?', ['One with no weekend work', 'One where she can use languages', 'One abroad', 'One working from home'], 1, 'Quería "a job where I could use my languages".'),
      c('li-interview-q3', 'What does the interviewer say about the timetable?', ['It changes every day', 'It is published a month in advance', 'It is decided by the employee', 'There is no fixed timetable'], 1, '"We publish it a month before."'),
    ],
  },
  {
    id: 'li-sleep',
    title: 'Podcast: por qué dormimos',
    level: 'B2',
    script: [
      'Welcome back to Everyday Science. Today we\'re looking at sleep. Many adults believe they can survive on five or six hours a night, but research suggests that most of us need between [[0:seven]] and nine. When we sleep too little, our concentration drops and we are more likely to make mistakes.',
      'One study followed [[1:two hundred]] office workers for a month and found that those who slept less than six hours were [[2:thirty]] per cent less productive. The researchers also noticed that people who looked at their phones in bed took, on average, twenty minutes longer to fall asleep.',
      'So what can we do? Experts recommend keeping a regular schedule, avoiding caffeine after lunch, and leaving screens outside the bedroom. It sounds simple, but it works.',
    ].join('\n'),
    gaps: [
      gap(0, 'seven', '7'),
      gap(1, 'two hundred', '200', '2 hundred'),
      gap(2, 'thirty', '30'),
    ],
    questions: [
      c('li-sleep-q1', 'What happens when we sleep too little?', ['We eat more', 'We concentrate less and make more mistakes', 'We dream more', 'We wake up earlier'], 1, 'Dice que baja la concentración y hay más probabilidad de cometer errores.'),
      c('li-sleep-q2', 'What did the researchers notice about phone users?', ['They slept longer', 'They took longer to fall asleep', 'They were more productive', 'They woke up less often'], 1, 'Tardaban de media veinte minutos más en dormirse.'),
      c('li-sleep-q3', 'Which advice is given at the end?', ['Drink coffee in the evening', 'Sleep only six hours', 'Avoid caffeine after lunch', 'Keep your phone in bed'], 2, 'Recomiendan "avoiding caffeine after lunch".'),
    ],
  },
  {
    id: 'li-flat',
    title: 'Visitando un piso de alquiler',
    level: 'B2',
    script: [
      'Agent: Come in. As you can see, the living room gets lots of light in the morning.',
      'Client: It\'s bigger than I expected. How many bedrooms are there?',
      'Agent: Two, and a small study that could be a third bedroom for a child. The kitchen was refitted last year.',
      'Client: And the rent?',
      'Agent: It\'s [[0:nine hundred and fifty]] pounds a month, excluding bills. You\'d need to pay a deposit equal to [[1:two]] months\' rent.',
      'Client: Hmm, that\'s slightly over my budget. Is it negotiable?',
      'Agent: The owner might consider reducing it to nine hundred if you sign for [[2:two years]] instead of one.',
      'Client: Let me think about it. Is there a parking space?',
      'Agent: Unfortunately not, but there\'s a public car park two streets away. A monthly pass costs about forty pounds.',
    ].join('\n'),
    gaps: [
      gap(0, 'nine hundred and fifty', 'nine hundred fifty', '950'),
      gap(1, 'two', '2'),
      gap(2, 'two years', '2 years'),
    ],
    questions: [
      c('li-flat-q1', 'What is the client\'s concern about the flat?', ['It is too small', 'The rent is slightly too high', 'It is too dark', 'The kitchen is old'], 1, 'Dice que el alquiler está "slightly over my budget".'),
      c('li-flat-q2', 'What might the owner agree to?', ['Lowering the rent for a longer contract', 'Adding a bedroom', 'Paying the bills', 'Removing the deposit'], 0, 'Podría bajar el alquiler a 900 si firma por dos años.'),
      c('li-flat-q3', 'What does the agent say about parking?', ['The flat has a garage', 'There is none, but a public car park is nearby', 'It is free in the street', 'It costs a hundred pounds'], 1, 'No hay plaza, pero hay un aparcamiento público a dos calles.'),
    ],
  },
  {
    id: 'li-green-cities',
    title: 'Conferencia: espacios verdes en la ciudad',
    level: 'C1',
    script: [
      'Good evening, everyone. Tonight I\'d like to talk about urban green spaces and why they matter more than we tend to assume. Cities now house over [[0:fifty-five]] per cent of the world\'s population, and by 2050 that figure is expected to approach [[1:seventy]] per cent.',
      'Planners used to treat parks as a luxury, something to be added once the housing and roads were finished. But evidence has accumulated that trees and gardens lower summer temperatures by up to [[2:five]] degrees, absorb rainwater that would otherwise overwhelm the drains and, perhaps most surprisingly, reduce stress levels in people who live nearby.',
      'Of course, such benefits depend on design. A neglected patch of grass between two motorways does little for anyone. What works is a network of small, well-maintained spaces within a ten-minute walk of every home. That, I would argue, is the real challenge: not finding money for one spectacular park, but spreading modest green areas fairly across the whole city.',
    ].join('\n'),
    gaps: [
      gap(0, 'fifty-five', 'fifty five', '55'),
      gap(1, 'seventy', '70'),
      gap(2, 'five', '5'),
    ],
    questions: [
      c('li-green-q1', 'How did planners traditionally see parks?', ['As a basic necessity', 'As an optional extra added at the end', 'As a danger to housing', 'As a source of income'], 1, 'Los trataban como un lujo que se añadía "once the housing and roads were finished".'),
      c('li-green-q2', 'Which benefit does the speaker find most surprising?', ['Lower temperatures', 'Absorbing rainwater', 'Reduced stress for nearby residents', 'Cleaner air'], 2, 'Dice "perhaps most surprisingly, reduce stress levels".'),
      c('li-green-q3', 'What is the speaker\'s main argument?', ['Cities need one huge central park', 'Small green spaces should be spread across the city', 'Parks are too expensive', 'Motorways should be removed'], 1, 'Defiende una red de espacios pequeños y bien cuidados repartidos de forma justa.'),
    ],
  },
  {
    id: 'li-procrastination',
    title: 'Entrevista de radio: por qué lo dejamos para luego',
    level: 'C1',
    script: [
      'Presenter: With me today is Dr Helen Marsh, whose new book examines why we procrastinate. Helen, is it simply laziness?',
      'Dr Marsh: Quite the opposite, in fact. Procrastination is rarely about time management; it\'s about managing emotions. We put off tasks that make us feel anxious or bored, and the relief we feel in the short term reinforces the habit.',
      'Presenter: So what actually helps?',
      'Dr Marsh: One surprisingly effective technique is to commit to just [[0:five]] minutes. Once people start, they usually carry on. I also suggest forgiving yourself. In one experiment, students who were kind to themselves after delaying revision procrastinated far less before the next exam than those who felt guilty.',
      'Presenter: That\'s counterintuitive.',
      'Dr Marsh: It is. The book is out on the [[1:fourteenth]] of September, and I\'ll be signing copies at the city library on [[2:Thursday]] evening.',
    ].join('\n'),
    gaps: [
      gap(0, 'five', '5'),
      gap(1, 'fourteenth', '14th', '14'),
      gap(2, 'Thursday'),
    ],
    questions: [
      c('li-procrastination-q1', 'According to Dr Marsh, procrastination is mainly about…', ['laziness', 'poor time management', 'managing emotions', 'lack of intelligence'], 2, 'Dice que "is rarely about time management; it\'s about managing emotions".'),
      c('li-procrastination-q2', 'What technique does she recommend?', ['Working all night', 'Committing to just five minutes', 'Deleting social media', 'Punishing yourself'], 1, 'Comprometerse a trabajar solo cinco minutos, porque después se suele continuar.'),
      c('li-procrastination-q3', 'What did the experiment with students show?', ['Guilt helped them study', 'Self-kindness led to less procrastination', 'Exams were easier', 'Nothing changed'], 1, 'Quienes se trataron con amabilidad procrastinaron mucho menos antes del siguiente examen.'),
    ],
  },
]
