import type { ReadingArticle } from '../../../types'
import { choice as c } from './helpers'

/** Los párrafos se separan con una línea en blanco. */
export const READING_ARTICLES: ReadingArticle[] = [
  {
    id: 're-market',
    title: 'Saturday at the Market',
    level: 'A1',
    body: [
      'Every Saturday, my mother and I go to the market near our house. It opens at eight o\'clock in the morning and it is always busy. There are many small shops. We buy vegetables, fruit, bread and cheese there. It is a lovely place with bright colours and good smells.',
      'My mother likes the tomatoes. They are red and very fresh. I like the oranges. They are sweet and cheap. My mother always talks to the woman who sells flowers. One kilo of oranges is two euros. An old man sells honey. He is very friendly and he always gives me a small piece of bread with honey.',
      'After shopping, we have a hot chocolate in a café next to the market. My mother reads the newspaper and I watch the people. At twelve o\'clock we go home by bus. Then we cook a big lunch with our new food. For me, Saturday is the best day of the week.',
    ].join('\n\n'),
    questions: [
      c('re-market-q1', 'What time does the market open?', ['At seven', 'At eight', 'At nine', 'At twelve'], 1, 'El texto dice: "It opens at eight o\'clock in the morning".'),
      c('re-market-q2', 'Which fruit does the writer like?', ['Tomatoes', 'Apples', 'Oranges', 'Bananas'], 2, '"I like the oranges." A su madre le gustan los tomates, no las naranjas.'),
      c('re-market-q3', 'What does the old man give the writer?', ['Cheese', 'Bread with honey', 'A hot chocolate', 'Oranges'], 1, 'Vende miel y siempre le da un trozo de pan con miel.'),
      c('re-market-q4', 'How do they go home?', ['By bus', 'On foot', 'By car', 'By bike'], 0, '"At twelve o\'clock we go home by bus."'),
    ],
  },
  {
    id: 're-neighbour',
    title: 'A New Neighbour',
    level: 'A1',
    body: [
      'Last week a new neighbour moved into the flat next to ours. His name is Daniel and he is from Canada. He is thirty years old and he works as a nurse at the city hospital. He lives with his dog, Max. Max is big and brown, and he is very quiet.',
      'On Monday I met Daniel in the lift. He said, "Hello! I\'m Daniel. Nice to meet you." I was a little shy, but I answered, "Hi, I\'m Marta." Then he asked, "Is there a good supermarket near here?" I told him about the one on Green Street. It is five minutes from our building and it closes at nine in the evening.',
      'On Wednesday Daniel brought us a cake. It was an apple cake and it was delicious. My little sister ate three pieces! Now we are friends, and sometimes I walk with Daniel and Max in the park.',
    ].join('\n\n'),
    questions: [
      c('re-neighbour-q1', 'Where is Daniel from?', ['England', 'Canada', 'Spain', 'Australia'], 1, '"He is from Canada."'),
      c('re-neighbour-q2', 'What is Daniel\'s job?', ['Teacher', 'Doctor', 'Nurse', 'Driver'], 2, '"He works as a nurse at the city hospital."'),
      c('re-neighbour-q3', 'What did Daniel bring on Wednesday?', ['A dog', 'An apple cake', 'Some bread', 'A present for Marta'], 1, '"On Wednesday Daniel brought us a cake. It was an apple cake."'),
      c('re-neighbour-q4', 'What time does the supermarket close?', ['At five', 'At eight', 'At nine', 'At ten'], 2, 'Cierra "at nine in the evening". Cinco minutos es lo que se tarda en llegar.'),
    ],
  },
  {
    id: 're-screens',
    title: 'A Week Without Screens',
    level: 'A2',
    body: [
      'Last month, a school in the north of England asked its students to try an unusual challenge: seven days without screens after six o\'clock in the evening. No phones, no tablets, no television and no computer games. At first, many students thought it was impossible.',
      'Tom, who is fourteen, says the first two days were the hardest. "I felt bored and I kept checking my pocket for my phone," he explains. But on the third day he started reading a book he found under his bed. By the end of the week he had finished it. "I never read books before," he says, "but this one was really exciting."',
      'Other students discovered new hobbies. Some learned to cook with their parents, and a group of friends played football in the park every evening. Many also noticed that they slept better.',
      'After the challenge, the teachers asked the students if they wanted to continue. About half of them said yes, at least on weekdays. "I will not give up my phone completely," Tom says with a smile, "but now I know I can live without it for a few hours."',
    ].join('\n\n'),
    questions: [
      c('re-screens-q1', 'What was the challenge?', ['No phone at school', 'No screens after six in the evening for a week', 'No television for a month', 'No homework for a week'], 1, 'Siete días sin pantallas después de las seis de la tarde.'),
      c('re-screens-q2', 'Which days were hardest for Tom?', ['The last two', 'The first two', 'The weekend', 'The third day'], 1, '"The first two days were the hardest."'),
      c('re-screens-q3', 'What did Tom do on the third day?', ['He played football', 'He started reading a book', 'He cooked with his parents', 'He gave up the challenge'], 1, '"On the third day he started reading a book he found under his bed."'),
      c('re-screens-q4', 'What happened after the challenge?', ['Everybody stopped using phones', 'About half wanted to continue', 'The school cancelled it', 'Nobody wanted to continue'], 1, '"About half of them said yes, at least on weekdays."'),
    ],
  },
  {
    id: 're-bikes',
    title: 'Cycling in the City',
    level: 'A2',
    body: [
      'In many big cities, more and more people are choosing to cycle to work. In the Danish city of Odense, for example, almost a third of all journeys are made by bike. The city has wide cycle lanes, special traffic lights for cyclists and safe places to park.',
      'Why is cycling so popular? First, it is cheap. You don\'t need to buy petrol, and a bike is much cheaper than a car. Second, it is often faster. In busy city centres, a bike can be quicker than a bus because it doesn\'t wait in traffic. Third, it is good for your health. Doctors say that thirty minutes of cycling a day helps you to stay fit and feel happier.',
      'Of course, cycling also has some problems. When it rains, you get wet, and in winter it can be cold and dark. Some people are afraid of cars, especially in cities without cycle lanes.',
      'Many cities are now trying to solve these problems. They build more lanes, offer free lights for bikes and even give money to people who buy electric bikes. Perhaps, in the future, our streets will be quieter and cleaner.',
    ].join('\n\n'),
    questions: [
      c('re-bikes-q1', 'What is special about Odense?', ['It has no cars', 'Almost a third of journeys are made by bike', 'It is the biggest city in Denmark', 'It has free bikes'], 1, 'Casi un tercio de todos los trayectos se hacen en bici.'),
      c('re-bikes-q2', 'Why can a bike be faster than a bus?', ['It is lighter', 'It doesn\'t wait in traffic', 'It is electric', 'It uses special roads only'], 1, '"A bike can be quicker than a bus because it doesn\'t wait in traffic."'),
      c('re-bikes-q3', 'Which of these is NOT mentioned as a problem?', ['Rain', 'Cold and dark winters', 'Fear of cars', 'Bikes are expensive'], 3, 'Lo contrario: dice que una bici es mucho más barata que un coche.'),
      c('re-bikes-q4', 'What are some cities doing to help cyclists?', ['Closing all roads', 'Building more lanes and giving money for electric bikes', 'Banning buses', 'Making bikes cheaper than shoes'], 1, 'Construyen más carriles, ofrecen luces gratis y ayudan a comprar bicis eléctricas.'),
    ],
  },
  {
    id: 're-remote-work',
    title: 'Working from Home: Freedom or Isolation?',
    level: 'B1',
    body: [
      'Before 2020, only a small number of employees worked from home regularly. Today, millions of people split their week between the office and their living room, and the effects of this change are still being discussed.',
      'Supporters of remote work point out the obvious advantages. There is no need to spend an hour in a crowded train, so workers save both time and money. Many say they are more productive because they are interrupted less often, and parents can be at home when their children return from school. Companies can also save money by renting smaller offices.',
      'However, working from home is not perfect. Some people feel lonely, especially if they live alone. Without colleagues to chat to, it is easy to feel disconnected from the team. Others find it hard to separate work from free time: the laptop is always on the kitchen table, so they answer emails late in the evening. There is also the question of fairness. Not every job can be done remotely, and workers such as nurses, drivers or shop assistants don\'t have the same flexibility.',
      'Many experts now recommend a "hybrid" system, with two or three days at home and the rest in the office. This way, employees enjoy freedom without losing contact with their colleagues. Whether this model will last is something only time will tell.',
    ].join('\n\n'),
    questions: [
      c('re-remote-q1', 'What is one advantage for workers?', ['Higher salaries', 'They save time and money on travel', 'Longer holidays', 'Bigger offices'], 1, 'Evitan una hora de tren: ahorran tiempo y dinero.'),
      c('re-remote-q2', 'Which problem is mentioned?', ['The internet is too slow', 'It is hard to separate work from free time', 'Bosses are stricter', 'Computers are expensive'], 1, 'Dicen que el portátil siempre está en la mesa de la cocina y contestan correos por la noche.'),
      c('re-remote-q3', 'Why is remote work described as unfair?', ['It is badly paid', 'Not every job can be done from home', 'Only young people can do it', 'It is illegal in some places'], 1, 'Enfermeros, conductores o dependientes no tienen esa flexibilidad.'),
      c('re-remote-q4', 'What do many experts recommend?', ['Everyone working only at home', 'Everyone returning to the office', 'A mix of home and office days', 'Working four days a week'], 2, 'Recomiendan un sistema "hybrid": dos o tres días en casa y el resto en la oficina.'),
    ],
  },
  {
    id: 're-beach',
    title: 'Teenagers Clean Up Their Beach',
    level: 'B1',
    body: [
      'On a cold Sunday morning in March, more than two hundred volunteers arrived at a beach on the south coast of Portugal. They carried gloves, bags and a simple aim: to clean up the sand before the tourist season began.',
      'The event was organised by a group of local teenagers who were tired of seeing plastic bottles and old fishing nets on their favourite beach. "We started with just ten friends last year," says Inês, who is seventeen. "We never expected so many people to come this time." Using social media, they invited their neighbours, and soon schools, shops and even the town council offered to help.',
      'By lunchtime the volunteers had collected almost three tonnes of rubbish. A marine biologist explained that most of the plastic does not come from the beach itself, but from rivers and boats far away. "The sea brings it here," she said. "Cleaning is useful, but we also need to produce less waste."',
      'At the end of the day, the volunteers shared a free lunch of soup and bread. Inês is already planning the next event. "It is tiring work," she admits, "but when you see a clean beach, you feel proud."',
    ].join('\n\n'),
    questions: [
      c('re-beach-q1', 'Who organised the event?', ['The town council', 'A group of local teenagers', 'A marine biologist', 'The tourist office'], 1, 'Lo organizó un grupo de adolescentes de la zona.'),
      c('re-beach-q2', 'How much rubbish did the volunteers collect by lunchtime?', ['About ten kilos', 'Almost three tonnes', 'More than two hundred bags', 'Nearly ten tonnes'], 1, '"Almost three tonnes of rubbish." Doscientas es el número de voluntarios.'),
      c('re-beach-q3', 'Where does most of the plastic come from, according to the biologist?', ['From the tourists on the beach', 'From local shops', 'From rivers and boats far away', 'From fishing nets only'], 2, 'Dice que la mayor parte llega del mar: de ríos y barcos lejanos.'),
      c('re-beach-q4', 'How does Inês feel about the work?', ['Exhausted and unhappy', 'Tired but proud', 'Bored', 'Angry with the volunteers'], 1, 'Admite que es agotador, pero se siente orgullosa al ver la playa limpia.'),
    ],
  },
  {
    id: 're-four-day-week',
    title: 'The Four-Day Week: Dream or Reality?',
    level: 'B2',
    body: [
      'In recent years, a growing number of companies have experimented with a four-day working week, and the early results have surprised even the sceptics. In one large trial involving more than sixty organisations, employees worked 80 per cent of their usual hours for the same pay. After six months, most firms reported that productivity had remained stable, while staff absence had dropped sharply.',
      'Advocates argue that the model works because people use their time more carefully when they know it is limited. Meetings become shorter, unnecessary emails are avoided, and workers return on Monday more rested. Several participants also said it was easier to recruit talented staff, who valued the extra free day more than a small pay rise.',
      'Nevertheless, the idea is not without critics. Some economists warn that the results may not apply to every sector. A hospital or a restaurant cannot simply close for one day a week, and squeezing the same tasks into fewer hours could increase stress rather than reduce it. Others point out that most trials have involved volunteer companies that were already enthusiastic, so the figures may paint an overly rosy picture.',
      'What seems clear is that the conversation has changed. Ten years ago, the idea of working fewer hours for the same salary would have been dismissed as unrealistic. Today, governments are drawing up pilot schemes, and workers increasingly expect flexibility as a basic condition of employment rather than a perk.',
    ].join('\n\n'),
    questions: [
      c('re-four-day-q1', 'What happened to productivity during the trial?', ['It fell sharply', 'It stayed more or less the same', 'It doubled', 'It was not measured'], 1, 'Casi todas las empresas informaron de que la productividad se mantuvo estable.'),
      c('re-four-day-q2', 'Why might a four-day week help companies recruit staff?', ['It offers higher salaries', 'Talented people value the extra free day', 'It reduces the number of meetings', 'It is required by law'], 1, 'Los candidatos con talento valoraban el día libre más que una pequeña subida de sueldo.'),
      c('re-four-day-q3', 'What is one criticism mentioned?', ['The trials were too short', 'Results may not apply to every sector', 'Workers earn less', 'Companies lose customers'], 1, 'Un hospital o un restaurante no pueden cerrar un día a la semana.'),
      c('re-four-day-q4', 'What does the writer conclude?', ['The four-day week will soon be law', 'The trials were useless', 'Attitudes to working time have changed', 'Workers prefer longer hours'], 2, '"What seems clear is that the conversation has changed."'),
    ],
  },
  {
    id: 're-ai-tutor',
    title: 'Learning with a Machine Tutor',
    level: 'B2',
    body: [
      'When the first chatbots appeared in classrooms, many teachers feared the worst: essays written by machines and students who would never learn to think for themselves. A few years on, the picture is more complicated.',
      'Some schools now use artificial intelligence as a personal tutor. A student who struggles with fractions, for instance, can ask the same question five times and receive five slightly different explanations without feeling embarrassed. The software can also detect patterns in mistakes and suggest exercises targeted at the exact point where the student gets confused. Teachers say this frees them to spend more time on discussion and individual attention.',
      'Yet the risks are real. Researchers have found that students who rely on automatic answers retain less than those who struggle with a problem first. In addition, these systems sometimes produce confident but incorrect information, which beginners find hard to spot. As a result, several education authorities now require pupils to cite their sources and explain, in their own words, how they reached a conclusion.',
      'The most promising approach seems to be a balanced one. Rather than banning the tools or accepting them blindly, schools are teaching students to treat them like a calculator: useful for checking and exploring, but never a replacement for understanding. In that sense, the real lesson of the technology may be an old one: learning requires effort.',
    ].join('\n\n'),
    questions: [
      c('re-ai-q1', 'What did many teachers fear at first?', ['That computers would break', 'That students would stop thinking for themselves', 'That lessons would be longer', 'That classes would be cancelled'], 1, 'Temían redacciones escritas por máquinas y alumnos que no aprendieran a pensar.'),
      c('re-ai-q2', 'What advantage of AI tutors is mentioned?', ['They grade exams automatically', 'Students can ask repeatedly without embarrassment', 'They replace the teacher', 'They are cheaper than books'], 1, 'Un alumno puede preguntar cinco veces lo mismo sin sentir vergüenza.'),
      c('re-ai-q3', 'Which risk do researchers identify?', ['Students remember less if they rely on ready answers', 'Students become too ambitious', 'The software is too slow', 'Teachers lose their jobs'], 0, 'Quienes dependen de respuestas automáticas retienen menos que quienes luchan primero con el problema.'),
      c('re-ai-q4', 'What does the comparison with a calculator suggest?', ['The tools should be banned', 'The tools are useful but do not replace understanding', 'The tools are always correct', 'Only teachers should use them'], 1, 'Sirven para comprobar y explorar, pero nunca sustituyen la comprensión.'),
    ],
  },
  {
    id: 're-slow-travel',
    title: 'The Case for Travelling Slowly',
    level: 'C1',
    body: [
      'For decades, the tourism industry promoted a simple formula: see as much as possible in as little time as possible. Itineraries promised six cities in seven days, and the success of a holiday was measured by the number of photographs taken. Recently, however, a counter-movement known as "slow travel" has begun to challenge that logic.',
      'Slow travellers choose to stay longer in fewer places, favouring trains, buses or even walking over short flights. They rent a flat rather than a hotel room, shop at local markets and try to learn a few words of the language. The aim is not to tick off landmarks but to understand how ordinary people live. "I used to come home exhausted and unable to remember what I had seen," says one convert, a teacher from Leeds. "Now I remember the conversations, the smells, the small surprises."',
      'The environmental argument is also compelling. Aviation accounts for a significant share of global emissions, and a single long-haul flight can produce more carbon than some people in poorer countries emit in a year. By travelling overland and staying put, slow travellers reduce their footprint while spending money in smaller communities that rarely benefit from mass tourism.',
      'Critics, naturally, point out that this style of travel is a privilege. Not everyone has the time, flexibility or income to spend three weeks in one village. There is also a risk that popular "hidden gems" will be overrun once enough travellers discover them. Nonetheless, even those who cannot adopt the philosophy entirely may find value in its central insight: that the quality of an experience is rarely proportional to the quantity of places visited.',
    ].join('\n\n'),
    questions: [
      c('re-slow-q1', 'What did the traditional tourism formula emphasise?', ['Depth of experience', 'Seeing as much as possible quickly', 'Low prices', 'Learning languages'], 1, 'Prometía "six cities in seven days" y medía el éxito por las fotos.'),
      c('re-slow-q2', 'What does the teacher from Leeds say about her former holidays?', ['They were too expensive', 'She remembered little of what she had seen', 'She never got tired', 'She travelled alone'], 1, 'Volvía agotada y sin poder recordar lo que había visto.'),
      c('re-slow-q3', 'Which environmental benefit is suggested?', ['Fewer tourists overall', 'Lower emissions and money for small communities', 'Cheaper flights', 'More hotels'], 1, 'Viajar por tierra reduce la huella y el dinero llega a comunidades pequeñas.'),
      c('re-slow-q4', 'What is the writer\'s attitude in the last paragraph?', ['Completely against slow travel', 'Neutral and uninterested', 'Acknowledges the criticism but sees value in the idea', 'Convinced everyone can afford it'], 2, 'Reconoce que es un privilegio, pero defiende que hasta quien no pueda adoptarlo entero puede aprovechar su idea central.'),
    ],
  },
  {
    id: 're-nostalgia',
    title: 'The Hidden Power of Nostalgia',
    level: 'C1',
    body: [
      'Nostalgia was once classified as a disease. In the seventeenth century, a Swiss doctor used the term to describe the debilitating homesickness of soldiers serving far from home, and for the next two hundred years it was treated as a psychiatric disorder. Today, psychologists take a very different view: far from being a symptom of weakness, nostalgia appears to be a resource that helps us cope.',
      'Experiments suggest that recalling cherished memories increases feelings of social connection and gives people a stronger sense that their lives have meaning. In one study, participants who had been asked to remember a happy event from the past tolerated discomfort, such as holding their hands in cold water, for noticeably longer than those who thought about an ordinary day. Researchers interpret this as evidence that nostalgia acts as a psychological buffer against stress and loneliness.',
      'None of this means that longing for the past is entirely harmless. When nostalgia becomes collective, it can be manipulated. Politicians and advertisers have long understood that invoking a golden age, however imaginary, is a powerful way to win loyalty. The danger lies in the selective nature of memory: we tend to preserve the pleasant details and quietly discard the hardships, so the past that we miss may never have existed in quite that form.',
      'Perhaps the healthiest approach is to treat nostalgia as a companion rather than a destination. Remembering the best of what we have lived can steady us in difficult times, provided we do not mistake it for a map of where we ought to go next.',
    ].join('\n\n'),
    questions: [
      c('re-nostalgia-q1', 'How was nostalgia originally regarded?', ['As a talent', 'As an illness affecting soldiers', 'As a religious feeling', 'As a form of laziness'], 1, 'Se usó para describir la añoranza de los soldados y se trató como un trastorno.'),
      c('re-nostalgia-q2', 'What did the experiment with cold water suggest?', ['Cold water improves memory', 'Happy memories helped people endure discomfort longer', 'Ordinary days are more memorable', 'Nostalgia causes stress'], 1, 'Quienes recordaron un suceso feliz aguantaron más tiempo la incomodidad.'),
      c('re-nostalgia-q3', 'Why can collective nostalgia be dangerous?', ['It makes people forget the future', 'It can be manipulated and relies on selective memory', 'It is always inaccurate', 'It reduces social connection'], 1, 'Políticos y publicistas explotan una "edad de oro" imaginaria; la memoria es selectiva.'),
      c('re-nostalgia-q4', 'What does "a companion rather than a destination" mean?', ['Nostalgia is a goal to reach', 'Nostalgia can support us but should not guide our decisions', 'We should avoid nostalgia', 'Nostalgia needs other people'], 1, 'Acompaña y reconforta, pero no es un mapa de hacia dónde ir.'),
    ],
  },
]
