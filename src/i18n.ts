// Alle Oberflächentexte. Englisch ist Pflicht und Rückfall.
export const LANGS = ['de', 'en', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'tr', 'ru'] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_NAMES: Record<Lang, string> = {
  de: 'Deutsch', en: 'English', fr: 'Français', es: 'Español', it: 'Italiano',
  pt: 'Português', nl: 'Nederlands', pl: 'Polski', tr: 'Türkçe', ru: 'Русский',
};

export interface Strings {
  tagline: string; daily: string; free: string; dailyDone: string; how1: string; how2: string; how3: string;
  prompt: string; get: string; type: string; go: string; next: string; finish: string;
  starts: string; ends: string; has: string;
  tiers: [string, string, string, string, string]; own: string; zero: string;
  zeroEmpty: string; zeroLetter: string; zeroBlocked: string; zeroRepeat: string; zeroTime: string;
  quips: [string, string, string, string, string];
  ownQuip: string; pts: string; rose: string;
  summary: string; height: string; best: string; better: string; share: string; copied: string; again: string; menu: string;
  language: string; sound: string; second: string; secondAsk: string; hint: string; hintAsk: string; watch: string; useCoins: string; skip: string; hintShow: string; coinsLabel: string; adblock: string; adPlaying: string; days: string; ready: string; altitude: string; score: string;
}

export const T: Record<Lang, Strings> = {
  en: {
    tagline: 'the rarer your answer, the higher you rise', daily: "TODAY'S FLIGHT", free: 'FREE FLIGHT', dailyDone: 'Done for today. Come back tomorrow!',
    how1: '7 prompts. Same for everyone each day.', how2: '25 seconds to type one answer.', how3: 'Rare answers lift you higher. The obvious ones barely float.',
    prompt: 'PROMPT {n} OF {m}', get: 'get ready', type: 'type one answer…', go: 'GO', next: 'NEXT', finish: 'LANDING',
    starts: 'that starts with {L}', ends: 'that ends with {L}', has: 'that contains the letter {L}',
    tiers: ['COMMON GROUND', 'CLASSIC', 'INSIDER TIP', 'RARITY', 'ONE OF A KIND'], own: 'YOUR OWN', zero: 'GROUNDED',
    zeroEmpty: 'No answer counted.', zeroLetter: 'Wrong letter.', zeroBlocked: 'That one does not count.', zeroRepeat: 'You already said that.', zeroTime: 'Time ran out.',
    quips: ['Everyone said that.', 'A solid, familiar pick.', 'Now we are getting somewhere.', 'Very few people think of that.', 'Almost nobody finds this one.'],
    ownQuip: 'Not on our list, but we will take it.', pts: 'PTS', rose: 'up',
    summary: 'LANDING REPORT', height: 'HEIGHT', best: 'Best', better: 'Could have scored more with', share: 'COPY RESULT', copied: 'Copied!', again: 'FLY AGAIN', menu: 'MENU',
    second: "SECOND CHANCE", secondAsk: "Try this prompt once more?", hint: "HINT", hintAsk: "Get a hint for the next prompt?", watch: "WATCH A VIDEO", useCoins: "USE {n} COINS", skip: "CONTINUE WITHOUT AD", hintShow: "Hint: {n} letters, starts with {L}", coinsLabel: "COINS", adblock: "Ad blocker detected: the video bonuses are off. Everything else works.", adPlaying: "Ad playing…",
    days: "DAYS FLOWN",
    language: 'Language', sound: 'Sound', ready: 'READY', altitude: 'HEIGHT', score: 'SCORE',
  },
  de: {
    tagline: 'je seltener deine Antwort, desto höher steigst du', daily: 'TAGESFLUG', free: 'FREIER FLUG', dailyDone: 'Für heute geschafft. Komm morgen wieder!',
    how1: '7 Fragen. Jeden Tag für alle gleich.', how2: '25 Sekunden, um eine Antwort zu tippen.', how3: 'Seltene Antworten tragen dich höher. Die naheliegenden bringen kaum etwas.',
    prompt: 'FRAGE {n} VON {m}', get: 'mach dich bereit', type: 'tippe eine Antwort…', go: 'LOS', next: 'WEITER', finish: 'LANDUNG',
    starts: 'mit dem Anfangsbuchstaben {L}', ends: 'die auf {L} endet', has: 'in dem der Buchstabe {L} vorkommt',
    tiers: ['ALLTAG', 'KLASSIKER', 'GEHEIMTIPP', 'RARITÄT', 'UNIKAT'], own: 'EIGENES', zero: 'BODENKONTAKT',
    zeroEmpty: 'Keine Antwort gezählt.', zeroLetter: 'Falscher Buchstabe.', zeroBlocked: 'Das zählt nicht.', zeroRepeat: 'Das hast du schon gesagt.', zeroTime: 'Zeit abgelaufen.',
    quips: ['Das sagt jeder.', 'Solide, aber bekannt.', 'Lowkey stark.', 'Das crazy, daran denken nur wenige.', 'Fast niemand findet das. Aura!'],
    ownQuip: 'Nicht auf unserer Liste, aber wir lassen es gelten.', pts: 'PKT', rose: 'höher',
    summary: 'LANDEBERICHT', height: 'HÖHE', best: 'Bestwert', better: 'Mehr Punkte hätte gegeben', share: 'ERGEBNIS KOPIEREN', copied: 'Kopiert!', again: 'NOCHMAL FLIEGEN', menu: 'MENÜ',
    second: "ZWEITE CHANCE", secondAsk: "Diese Frage noch einmal versuchen?", hint: "TIPP", hintAsk: "Einen Tipp für die nächste Frage holen?", watch: "VIDEO ANSEHEN", useCoins: "{n} MÜNZEN EINSETZEN", skip: "OHNE WERBUNG WEITER", hintShow: "Tipp: {n} Buchstaben, beginnt mit {L}", coinsLabel: "MÜNZEN", adblock: "Werbeblocker erkannt: Die Video-Boni sind aus. Alles andere funktioniert.", adPlaying: "Werbung läuft…",
    days: "TAGE GEFLOGEN",
    language: 'Sprache', sound: 'Ton', ready: 'BEREIT', altitude: 'HÖHE', score: 'PUNKTE',
  },
  fr: {
    tagline: 'plus ta réponse est rare, plus tu montes', daily: 'VOL DU JOUR', free: 'VOL LIBRE', dailyDone: "C'est fait pour aujourd'hui. Reviens demain !",
    how1: '7 questions. Les mêmes pour tout le monde chaque jour.', how2: '25 secondes pour taper une réponse.', how3: "Les réponses rares te font monter. Les évidentes te font à peine flotter.",
    prompt: 'QUESTION {n} SUR {m}', get: 'prépare-toi', type: 'tape une réponse…', go: 'OK', next: 'SUIVANT', finish: 'ATTERRISSAGE',
    starts: 'qui commence par {L}', ends: 'qui finit par {L}', has: 'qui contient la lettre {L}',
    tiers: ['BANAL', 'CLASSIQUE', 'BON PLAN', 'RARETÉ', 'UNIQUE'], own: 'À TOI', zero: 'AU SOL',
    zeroEmpty: 'Aucune réponse comptée.', zeroLetter: 'Mauvaise lettre.', zeroBlocked: 'Ça ne compte pas.', zeroRepeat: 'Tu l\'as déjà dit.', zeroTime: 'Temps écoulé.',
    quips: ['Tout le monde dit ça.', 'Un choix solide et connu.', 'Ça devient intéressant.', 'Très peu de gens y pensent.', 'Presque personne ne trouve ça.'],
    ownQuip: "Pas dans notre liste, mais on l'accepte.", pts: 'PTS', rose: 'plus haut',
    summary: "BILAN D'ATTERRISSAGE", height: 'ALTITUDE', best: 'Record', better: 'Tu aurais gagné plus avec', share: 'COPIER LE RÉSULTAT', copied: 'Copié !', again: 'REVOLER', menu: 'MENU',
    second: "SECONDE CHANCE", secondAsk: "Réessayer cette question ?", hint: "INDICE", hintAsk: "Un indice pour la question suivante ?", watch: "REGARDER UNE VIDÉO", useCoins: "UTILISER {n} PIÈCES", skip: "CONTINUER SANS PUB", hintShow: "Indice : {n} lettres, commence par {L}", coinsLabel: "PIÈCES", adblock: "Bloqueur de pub détecté : les bonus vidéo sont désactivés. Tout le reste fonctionne.", adPlaying: "Pub en cours…",
    days: "JOURS DE VOL",
    language: 'Langue', sound: 'Son', ready: 'PRÊT', altitude: 'ALTITUDE', score: 'SCORE',
  },
  es: {
    tagline: 'cuanto más rara tu respuesta, más alto subes', daily: 'VUELO DE HOY', free: 'VUELO LIBRE', dailyDone: '¡Listo por hoy! Vuelve mañana.',
    how1: '7 preguntas. Iguales para todos cada día.', how2: '25 segundos para escribir una respuesta.', how3: 'Las respuestas raras te elevan. Las obvias apenas flotan.',
    prompt: 'PREGUNTA {n} DE {m}', get: 'prepárate', type: 'escribe una respuesta…', go: 'VA', next: 'SIGUIENTE', finish: 'ATERRIZAJE',
    starts: 'que empiece por {L}', ends: 'que acabe en {L}', has: 'que contenga la letra {L}',
    tiers: ['LO DE SIEMPRE', 'CLÁSICO', 'JOYA OCULTA', 'RAREZA', 'ÚNICO'], own: 'TUYO', zero: 'EN TIERRA',
    zeroEmpty: 'Respuesta no válida.', zeroLetter: 'Letra equivocada.', zeroBlocked: 'Eso no cuenta.', zeroRepeat: 'Ya lo dijiste.', zeroTime: 'Se acabó el tiempo.',
    quips: ['Todos dicen eso.', 'Una elección sólida y conocida.', 'Ahora sí.', 'Muy pocos piensan en eso.', 'Casi nadie lo encuentra.'],
    ownQuip: 'No está en nuestra lista, pero la aceptamos.', pts: 'PTS', rose: 'más alto',
    summary: 'INFORME DE ATERRIZAJE', height: 'ALTURA', best: 'Récord', better: 'Habrías sumado más con', share: 'COPIAR RESULTADO', copied: '¡Copiado!', again: 'VOLAR OTRA VEZ', menu: 'MENÚ',
    second: "SEGUNDA OPORTUNIDAD", secondAsk: "¿Intentar esta pregunta otra vez?", hint: "PISTA", hintAsk: "¿Una pista para la siguiente pregunta?", watch: "VER UN VÍDEO", useCoins: "USAR {n} MONEDAS", skip: "CONTINUAR SIN ANUNCIO", hintShow: "Pista: {n} letras, empieza por {L}", coinsLabel: "MONEDAS", adblock: "Bloqueador de anuncios detectado: los bonus de vídeo están desactivados. Todo lo demás funciona.", adPlaying: "Anuncio en curso…",
    days: "DÍAS VOLADOS",
    language: 'Idioma', sound: 'Sonido', ready: 'LISTO', altitude: 'ALTURA', score: 'PUNTOS',
  },
  it: {
    tagline: 'più la risposta è rara, più sali', daily: 'VOLO DEL GIORNO', free: 'VOLO LIBERO', dailyDone: 'Per oggi hai finito. Torna domani!',
    how1: '7 domande. Uguali per tutti ogni giorno.', how2: '25 secondi per scrivere una risposta.', how3: 'Le risposte rare ti fanno salire. Quelle ovvie quasi non ti sollevano.',
    prompt: 'DOMANDA {n} DI {m}', get: 'preparati', type: 'scrivi una risposta…', go: 'VAI', next: 'AVANTI', finish: 'ATTERRAGGIO',
    starts: 'che inizia con {L}', ends: 'che finisce con {L}', has: 'che contiene la lettera {L}',
    tiers: ['SCONTATO', 'CLASSICO', 'DA INTENDITORI', 'RARITÀ', 'UNICO'], own: 'TUA', zero: 'A TERRA',
    zeroEmpty: 'Nessuna risposta valida.', zeroLetter: 'Lettera sbagliata.', zeroBlocked: 'Non conta.', zeroRepeat: 'Lo hai già detto.', zeroTime: 'Tempo scaduto.',
    quips: ['Lo dicono tutti.', 'Una scelta solida e nota.', 'Ora si ragiona.', 'In pochissimi ci pensano.', 'Quasi nessuno lo trova.'],
    ownQuip: 'Non è nella nostra lista, ma la accettiamo.', pts: 'PT', rose: 'più su',
    summary: 'RAPPORTO DI ATTERRAGGIO', height: 'ALTEZZA', best: 'Record', better: 'Avresti fatto di più con', share: 'COPIA RISULTATO', copied: 'Copiato!', again: 'VOLA ANCORA', menu: 'MENU',
    second: "SECONDA POSSIBILITÀ", secondAsk: "Riprovare questa domanda?", hint: "INDIZIO", hintAsk: "Un indizio per la prossima domanda?", watch: "GUARDA UN VIDEO", useCoins: "USA {n} MONETE", skip: "CONTINUA SENZA PUBBLICITÀ", hintShow: "Indizio: {n} lettere, inizia con {L}", coinsLabel: "MONETE", adblock: "Blocco pubblicità rilevato: i bonus video sono disattivati. Tutto il resto funziona.", adPlaying: "Pubblicità in corso…",
    days: "GIORNI DI VOLO",
    language: 'Lingua', sound: 'Suono', ready: 'PRONTO', altitude: 'ALTEZZA', score: 'PUNTI',
  },
  pt: {
    tagline: 'quanto mais rara a resposta, mais alto você sobe', daily: 'VOO DO DIA', free: 'VOO LIVRE', dailyDone: 'Por hoje é só. Volte amanhã!',
    how1: '7 perguntas. Iguais para todos todos os dias.', how2: '25 segundos para digitar uma resposta.', how3: 'Respostas raras te levam mais alto. As óbvias mal flutuam.',
    prompt: 'PERGUNTA {n} DE {m}', get: 'prepare-se', type: 'digite uma resposta…', go: 'VAI', next: 'PRÓXIMA', finish: 'POUSO',
    starts: 'que comece com {L}', ends: 'que termine em {L}', has: 'que tenha a letra {L}',
    tiers: ['COMUM', 'CLÁSSICO', 'DICA DE OURO', 'RARIDADE', 'ÚNICO'], own: 'SUA', zero: 'NO CHÃO',
    zeroEmpty: 'Resposta não contada.', zeroLetter: 'Letra errada.', zeroBlocked: 'Essa não conta.', zeroRepeat: 'Você já disse isso.', zeroTime: 'O tempo acabou.',
    quips: ['Todo mundo diz isso.', 'Uma escolha sólida e conhecida.', 'Agora sim.', 'Poucos pensam nisso.', 'Quase ninguém acha essa.'],
    ownQuip: 'Não está na nossa lista, mas aceitamos.', pts: 'PTS', rose: 'mais alto',
    summary: 'RELATÓRIO DE POUSO', height: 'ALTURA', best: 'Recorde', better: 'Teria somado mais com', share: 'COPIAR RESULTADO', copied: 'Copiado!', again: 'VOAR DE NOVO', menu: 'MENU',
    second: "SEGUNDA CHANCE", secondAsk: "Tentar esta pergunta de novo?", hint: "DICA", hintAsk: "Uma dica para a próxima pergunta?", watch: "ASSISTIR A UM VÍDEO", useCoins: "USAR {n} MOEDAS", skip: "CONTINUAR SEM ANÚNCIO", hintShow: "Dica: {n} letras, começa com {L}", coinsLabel: "MOEDAS", adblock: "Bloqueador de anúncios detectado: os bônus em vídeo estão desligados. O resto funciona.", adPlaying: "Anúncio em andamento…",
    days: "DIAS DE VOO",
    language: 'Idioma', sound: 'Som', ready: 'PRONTO', altitude: 'ALTURA', score: 'PONTOS',
  },
  nl: {
    tagline: 'hoe zeldzamer je antwoord, hoe hoger je komt', daily: 'VLUCHT VAN VANDAAG', free: 'VRIJE VLUCHT', dailyDone: 'Klaar voor vandaag. Kom morgen terug!',
    how1: '7 vragen. Elke dag hetzelfde voor iedereen.', how2: '25 seconden om één antwoord te typen.', how3: 'Zeldzame antwoorden tillen je hoger. De voor de hand liggende blijven laag.',
    prompt: 'VRAAG {n} VAN {m}', get: 'maak je klaar', type: 'typ één antwoord…', go: 'GA', next: 'VOLGENDE', finish: 'LANDING',
    starts: 'die begint met {L}', ends: 'die eindigt op {L}', has: 'met de letter {L} erin',
    tiers: ['GEWOON', 'KLASSIEKER', 'GEHEIME TIP', 'ZELDZAAMHEID', 'UNIEK'], own: 'EIGEN', zero: 'AAN DE GROND',
    zeroEmpty: 'Geen antwoord geteld.', zeroLetter: 'Verkeerde letter.', zeroBlocked: 'Dat telt niet.', zeroRepeat: 'Dat zei je al.', zeroTime: 'Tijd is om.',
    quips: ['Dat zegt iedereen.', 'Een degelijke bekende keuze.', 'Nu komen we ergens.', 'Heel weinig mensen denken daaraan.', 'Bijna niemand vindt dit.'],
    ownQuip: 'Niet op onze lijst, maar we laten het gelden.', pts: 'PNT', rose: 'hoger',
    summary: 'LANDINGSRAPPORT', height: 'HOOGTE', best: 'Record', better: 'Meer punten had gegeven', share: 'RESULTAAT KOPIËREN', copied: 'Gekopieerd!', again: 'OPNIEUW VLIEGEN', menu: 'MENU',
    second: "TWEEDE KANS", secondAsk: "Deze vraag nog een keer proberen?", hint: "HINT", hintAsk: "Een hint voor de volgende vraag?", watch: "VIDEO KIJKEN", useCoins: "{n} MUNTEN GEBRUIKEN", skip: "DOORGAAN ZONDER ADVERTENTIE", hintShow: "Hint: {n} letters, begint met {L}", coinsLabel: "MUNTEN", adblock: "Adblocker gedetecteerd: de videobonussen staan uit. Al het andere werkt.", adPlaying: "Advertentie bezig…",
    days: "DAGEN GEVLOGEN",
    language: 'Taal', sound: 'Geluid', ready: 'KLAAR', altitude: 'HOOGTE', score: 'SCORE',
  },
  pl: {
    tagline: 'im rzadsza odpowiedź, tym wyżej lecisz', daily: 'LOT DNIA', free: 'LOT SWOBODNY', dailyDone: 'Na dziś koniec. Wróć jutro!',
    how1: '7 pytań. Codziennie takie same dla wszystkich.', how2: '25 sekund na wpisanie jednej odpowiedzi.', how3: 'Rzadkie odpowiedzi unoszą wyżej. Oczywiste ledwo się unoszą.',
    prompt: 'PYTANIE {n} Z {m}', get: 'przygotuj się', type: 'wpisz jedną odpowiedź…', go: 'DALEJ', next: 'NASTĘPNE', finish: 'LĄDOWANIE',
    starts: 'na literę {L}', ends: 'kończące się na {L}', has: 'zawierające literę {L}',
    tiers: ['ZWYCZAJNE', 'KLASYK', 'PERŁA', 'RZADKOŚĆ', 'JEDYNE W SWOIM RODZAJU'], own: 'TWOJE', zero: 'NA ZIEMI',
    zeroEmpty: 'Odpowiedź nie została zaliczona.', zeroLetter: 'Zła litera.', zeroBlocked: 'To się nie liczy.', zeroRepeat: 'Już to mówiłeś.', zeroTime: 'Czas minął.',
    quips: ['Wszyscy tak mówią.', 'Solidny, znany wybór.', 'Robi się ciekawie.', 'Mało kto o tym pomyśli.', 'Prawie nikt tego nie znajduje.'],
    ownQuip: 'Nie ma tego na naszej liście, ale uznajemy.', pts: 'PKT', rose: 'wyżej',
    summary: 'RAPORT Z LĄDOWANIA', height: 'WYSOKOŚĆ', best: 'Rekord', better: 'Więcej punktów dałoby', share: 'KOPIUJ WYNIK', copied: 'Skopiowano!', again: 'LEĆ JESZCZE RAZ', menu: 'MENU',
    second: "DRUGA SZANSA", secondAsk: "Spróbować tego pytania jeszcze raz?", hint: "PODPOWIEDŹ", hintAsk: "Podpowiedź do następnego pytania?", watch: "OBEJRZYJ FILM", useCoins: "UŻYJ {n} MONET", skip: "DALEJ BEZ REKLAMY", hintShow: "Podpowiedź: {n} liter, zaczyna się na {L}", coinsLabel: "MONETY", adblock: "Wykryto blokadę reklam: bonusy wideo są wyłączone. Reszta działa.", adPlaying: "Trwa reklama…",
    days: "DNI LOTU",
    language: 'Język', sound: 'Dźwięk', ready: 'GOTOWY', altitude: 'WYSOKOŚĆ', score: 'PUNKTY',
  },
  tr: {
    tagline: 'cevabın ne kadar nadirse o kadar yükselirsin', daily: 'GÜNLÜK UÇUŞ', free: 'SERBEST UÇUŞ', dailyDone: 'Bugünlük bu kadar. Yarın tekrar gel!',
    how1: '7 soru. Her gün herkes için aynı.', how2: 'Tek bir cevap yazmak için 25 saniye.', how3: 'Nadir cevaplar seni yükseltir. Bariz olanlar pek kaldırmaz.',
    prompt: 'SORU {n} / {m}', get: 'hazırlan', type: 'tek bir cevap yaz…', go: 'GİT', next: 'SONRAKİ', finish: 'İNİŞ',
    starts: '{L} ile başlayan', ends: '{L} ile biten', has: 'içinde {L} harfi olan',
    tiers: ['HERKESİN CEVABI', 'KLASİK', 'İÇERDEN BİLGİ', 'NADİR', 'TEK'], own: 'SENİN', zero: 'YERDE',
    zeroEmpty: 'Cevap sayılmadı.', zeroLetter: 'Yanlış harf.', zeroBlocked: 'Bu sayılmaz.', zeroRepeat: 'Bunu zaten söyledin.', zeroTime: 'Süre doldu.',
    quips: ['Herkes bunu söylüyor.', 'Sağlam, tanıdık bir seçim.', 'Şimdi oldu.', 'Çok az kişi bunu düşünür.', 'Neredeyse kimse bunu bulamaz.'],
    ownQuip: 'Listemizde yok ama kabul ediyoruz.', pts: 'PUAN', rose: 'yukarı',
    summary: 'İNİŞ RAPORU', height: 'YÜKSEKLİK', best: 'Rekor', better: 'Şununla daha çok puan alırdın:', share: 'SONUCU KOPYALA', copied: 'Kopyalandı!', again: 'TEKRAR UÇ', menu: 'MENÜ',
    second: "İKİNCİ ŞANS", secondAsk: "Bu soruyu bir kez daha denemek ister misin?", hint: "İPUCU", hintAsk: "Sonraki soru için ipucu alınsın mı?", watch: "VİDEO İZLE", useCoins: "{n} JETON KULLAN", skip: "REKLAMSIZ DEVAM ET", hintShow: "İpucu: {n} harf, {L} ile başlıyor", coinsLabel: "JETON", adblock: "Reklam engelleyici bulundu: video bonusları kapalı. Geri kalan her şey çalışır.", adPlaying: "Reklam oynuyor…",
    days: "UÇUŞ GÜNÜ",
    language: 'Dil', sound: 'Ses', ready: 'HAZIR', altitude: 'YÜKSEKLİK', score: 'PUAN',
  },
  ru: {
    tagline: 'чем реже ответ, тем выше ты взлетаешь', daily: 'ПОЛЁТ ДНЯ', free: 'СВОБОДНЫЙ ПОЛЁТ', dailyDone: 'На сегодня всё. Приходи завтра!',
    how1: '7 вопросов. Каждый день одинаковые для всех.', how2: '25 секунд, чтобы ввести один ответ.', how3: 'Редкие ответы поднимают выше. Очевидные едва держатся в воздухе.',
    prompt: 'ВОПРОС {n} ИЗ {m}', get: 'приготовься', type: 'введи один ответ…', go: 'ВПЕРЁД', next: 'ДАЛЬШЕ', finish: 'ПОСАДКА',
    starts: 'на букву {L}', ends: 'которое заканчивается на {L}', has: 'в котором есть буква {L}',
    tiers: ['ОБЫЧНОЕ', 'КЛАССИКА', 'СЕКРЕТНЫЙ ХОД', 'РЕДКОСТЬ', 'ЕДИНСТВЕННОЕ'], own: 'СВОЁ', zero: 'НА ЗЕМЛЕ',
    zeroEmpty: 'Ответ не засчитан.', zeroLetter: 'Не та буква.', zeroBlocked: 'Это не считается.', zeroRepeat: 'Ты уже это говорил.', zeroTime: 'Время вышло.',
    quips: ['Так говорят все.', 'Надёжный, знакомый выбор.', 'Вот теперь интересно.', 'Об этом думают единицы.', 'Почти никто такое не находит.'],
    ownQuip: 'Нет в нашем списке, но засчитаем.', pts: 'ОЧК', rose: 'выше',
    summary: 'ОТЧЁТ О ПОСАДКЕ', height: 'ВЫСОТА', best: 'Рекорд', better: 'Больше очков дало бы', share: 'КОПИРОВАТЬ РЕЗУЛЬТАТ', copied: 'Скопировано!', again: 'ЛЕТЕТЬ СНОВА', menu: 'МЕНЮ',
    second: "ВТОРОЙ ШАНС", secondAsk: "Попробовать этот вопрос ещё раз?", hint: "ПОДСКАЗКА", hintAsk: "Подсказка к следующему вопросу?", watch: "СМОТРЕТЬ ВИДЕО", useCoins: "ПОТРАТИТЬ {n} МОНЕТ", skip: "ДАЛЬШЕ БЕЗ РЕКЛАМЫ", hintShow: "Подсказка: {n} букв, начинается на {L}", coinsLabel: "МОНЕТЫ", adblock: "Обнаружен блокировщик рекламы: видео бонусы отключены. Всё остальное работает.", adPlaying: "Идёт реклама…",
    days: "ДНЕЙ В ПОЛЁТЕ",
    language: 'Язык', sound: 'Звук', ready: 'ГОТОВ', altitude: 'ВЫСОТА', score: 'ОЧКИ',
  },
};

export function detectLang(): Lang {
  const saved = localStorage.getItem('updraft.lang');
  if (saved && (LANGS as readonly string[]).includes(saved)) return saved as Lang;
  const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return ((LANGS as readonly string[]).includes(nav) ? nav : 'en') as Lang;
}
