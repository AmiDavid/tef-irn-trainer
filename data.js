window.TEF_DATA = {
  official: {
    checked: '1 octobre 2026',
    requirement: 'Objectif personnel : viser 400/499 ou plus dans chacune des quatre compétences. Règle globale officielle B2 : au moins 400 dans trois épreuves et au moins 367 dans la quatrième.',
    validityYears: 2,
    format: {
      reading: {questions:20, minutes:30, parts:2},
      listening: {questions:20, minutes:20, parts:2, audioOnce:true},
      writing: {minutes:30, sections:[{id:'A',minutes:10,minWords:40},{id:'B',minutes:20,minWords:100}]},
      speaking: {minutes:10, sections:[{id:'A',minutes:5},{id:'B',minutes:5}]}
    },
    qaReviewed: '2026-10-01',
    links: [
      {label:'TEF IRN — présentation (site de l’organisateur)', url:'https://www.lefrancaisdesaffaires.fr/candidat/test-evaluation-francais/tef-irn/presentation/'},
      {label:'TEF IRN — déroulement et règles', url:'https://www.lefrancaisdesaffaires.fr/candidat/test-evaluation-francais/tef-irn/passation/'},
      {label:'TEF IRN — préparation (site de l’organisateur)', url:'https://www.lefrancaisdesaffaires.fr/candidat/test-evaluation-francais/tef-irn/preparation/'},
      {label:'Naturalisation — ministère de l’Intérieur', url:'https://www.immigration.interieur.gouv.fr/devenir-francais/procedures-dacces-a-nationalite-francaise'}
    ]
  },
  profile: {
    name: 'Amichai',
    diagnosticDate: '2026-09-30',
    skills: [
      {id:'reading', name:'Compréhension écrite', level:'B2 probable', readiness:74, status:'strength'},
      {id:'listening', name:'Compréhension orale', level:'B1+ → B2', readiness:67, status:'watch'},
      {id:'writing', name:'Expression écrite', level:'B1', readiness:49, status:'priority'},
      {id:'speaking', name:'Expression orale', level:'B1+', readiness:58, status:'priority'}
    ],
    priorities: [
      'Stabiliser les phrases quand tu improvises',
      'Articles, genre et accords',
      'Prépositions et contractions',
      'Subjonctif et structures verbales',
      'Lexique précis de la vie quotidienne',
      'Argumentation orale B2',
      'Orthographe et accents à l’écrit'
    ]
  },
  errors: [
    {id:'e1', category:'Lexique', wrong:'une course de cuisine', correct:'un cours de cuisine', note:'cours = lesson; course = race/shopping errand', severity:'high', seen:4, next:'today'},
    {id:'e2', category:'Lexique', wrong:'un magazine du quartier', correct:'un magasin / un commerce du quartier', note:'magazine = revue; magasin = shop', severity:'high', seen:3, next:'today'},
    {id:'e3', category:'Quantité', wrong:'beaucoup des commerces', correct:'beaucoup de commerces', note:'Après beaucoup, peu, assez, trop : de + nom.', severity:'high', seen:3, next:'today'},
    {id:'e4', category:'Articles', wrong:'la opinion de les habitants', correct:'l’opinion des habitants', note:'Élision + de + les = des.', severity:'high', seen:2, next:'tomorrow'},
    {id:'e5', category:'Subjonctif', wrong:'pour que vous prendre en compte', correct:'pour que vous preniez en compte', note:'pour que + subjonctif', severity:'high', seen:2, next:'today'},
    {id:'e6', category:'Négation', wrong:'le quartier est pas assez bien desservi', correct:'le quartier n’est pas assez bien desservi', note:'À l’écrit formel, conserve ne…pas.', severity:'medium', seen:2, next:'3d'},
    {id:'e7', category:'Accord', wrong:'la semaine dernier', correct:'la semaine dernière', note:'Accord de l’adjectif avec semaine.', severity:'medium', seen:1, next:'3d'},
    {id:'e8', category:'Genre', wrong:'une nouvelle travaille', correct:'un nouveau travail', note:'travail = nom masculin; travaille = verbe.', severity:'high', seen:1, next:'today'},
    {id:'e9', category:'Expression', wrong:'prendre son retrait', correct:'prendre sa retraite', note:'Expression fixe.', severity:'medium', seen:1, next:'7d'},
    {id:'e10', category:'Registre', wrong:'changer de tu à vous', correct:'garder le même registre', note:'Choisir tu ou vous et rester cohérent.', severity:'medium', seen:2, next:'3d'}
  ],
  vocab: [
    {id:'v1', front:'tenir compte de', back:'to take into account', example:'Il faut tenir compte de l’avis des habitants.', tag:'argumentation'},
    {id:'v2', front:'être desservi par', back:'to be served by (transport)', example:'Le quartier est bien desservi par le métro.', tag:'ville'},
    {id:'v3', front:'un compromis', back:'a compromise', example:'Il faut trouver un compromis acceptable.', tag:'argumentation'},
    {id:'v4', front:'une solution équilibrée', back:'a balanced solution', example:'La mairie cherche une solution équilibrée.', tag:'argumentation'},
    {id:'v5', front:'cela vaut le coup', back:'it is worth it', example:'À mon avis, cela vaut le coup d’essayer.', tag:'oral'},
    {id:'v6', front:'en revanche', back:'on the other hand', example:'C’est pratique. En revanche, c’est cher.', tag:'connecteur'},
    {id:'v7', front:'cependant', back:'however', example:'Le projet est utile. Cependant, il coûte cher.', tag:'connecteur'},
    {id:'v8', front:'pourtant', back:'yet / however', example:'Il était fatigué. Pourtant, il a continué.', tag:'connecteur'},
    {id:'v9', front:'progressivement', back:'gradually', example:'La ville peut réduire le trafic progressivement.', tag:'adverbe'},
    {id:'v10', front:'un cours d’essai', back:'a trial lesson', example:'Je voudrais réserver un cours d’essai.', tag:'quotidien'},
    {id:'v11', front:'prendre sa retraite', back:'to retire', example:'Mon père va prendre sa retraite.', tag:'quotidien'},
    {id:'v12', front:'les transports en commun', back:'public transport', example:'Je prends les transports en commun.', tag:'ville'},
    {id:'v13', front:'accéder à', back:'to access / get to', example:'Il est difficile d’accéder au centre en voiture.', tag:'ville'},
    {id:'v14', front:'d’ailleurs', back:'besides / moreover', example:'C’est moins cher. D’ailleurs, c’est plus écologique.', tag:'connecteur'},
    {id:'v15', front:'par conséquent', back:'therefore / consequently', example:'Le trafic augmente ; par conséquent, le bruit aussi.', tag:'connecteur'}
  ],
  grammar: [
    {
      id:'g1', section:'Les déterminants et accords', order:12, title:'Quantité + de', status:'weak', short:'Après beaucoup, peu, assez, trop, combien : de + nom.',
      details:'On emploie généralement de après une expression de quantité : beaucoup de commerces, peu de temps, assez d’argent, trop de voitures. Devant une voyelle, de devient d’ : beaucoup d’idées. On ne met pas automatiquement des après beaucoup.',
      examples:['beaucoup de magasins','assez de temps','trop d’erreurs','beaucoup d’idées'],
      mistakes:[
        {wrong:"Il y a beaucoup des gens.", right:"Il y a beaucoup de gens.", why:"Après une expression de quantité : de + nom, sans article."},
        {wrong:"J’ai plusieurs de questions.", right:"J’ai plusieurs questions.", why:"Plusieurs et quelques se placent directement devant le nom, sans de."},
        {wrong:"Il faut un peu de jours.", right:"Il faut quelques jours.", why:"Un peu de s’emploie avec un nom non comptable ; avec un nom comptable pluriel, on dit quelques."},
        {wrong:"La plupart des gens pense que c’est cher.", right:"La plupart des gens pensent que c’est cher.", why:"Après la plupart des + nom pluriel, le verbe est au pluriel."}
      ],
      drill:{prompt:'Complète : Il y a ___ commerces dans ce quartier.', choices:['beaucoup des','beaucoup de','beaucoup les'], answer:1}
    },
    {
      id:'g2', section:'Les déterminants et accords', order:15, title:'De + les = des', status:'weak', short:'La contraction de + les devient des.',
      details:'Certaines prépositions et certains articles se contractent. de + le = du, de + les = des, à + le = au, à + les = aux. On dit l’opinion des habitants, l’accès au métro, parler aux voisins.',
      examples:['l’opinion des habitants','près du métro','accéder au centre','parler aux voisins'],
      mistakes:[
        {wrong:"Je vais à le marché.", right:"Je vais au marché.", why:"À + le (article) se contracte toujours en au."},
        {wrong:"le bureau de le directeur", right:"le bureau du directeur", why:"De + le (article) se contracte toujours en du."},
        {wrong:"J’habite à la France.", right:"J’habite en France.", why:"Devant un pays féminin, on emploie en (et de pour la provenance)."},
        {wrong:"J’ai besoin des conseils pour mon CV.", right:"J’ai besoin de conseils pour mon CV.", why:"Après avoir besoin de, un pluriel indéfini perd des : de + des → de."}
      ],
      drill:{prompt:'Choisis : l’avis ___ habitants.', choices:['de les','des','du'], answer:1}
    },
    {
      id:'g3', section:'Les modes', order:54, title:'Pour que + subjonctif', status:'weak', short:'Après pour que, le verbe se met au subjonctif.',
      details:'Pour exprimer un but avec deux sujets différents, on utilise pour que + subjonctif : Je vous écris pour que vous preniez ma demande en compte. Si le sujet est le même, on préfère pour + infinitif : Je travaille pour réussir.',
      examples:['pour que vous preniez','pour qu’il puisse venir','pour que nous trouvions une solution'],
      mistakes:[
        {wrong:"Je parle lentement pour que tu comprends.", right:"Je parle lentement pour que tu comprennes.", why:"Pour que est toujours suivi du subjonctif."},
        {wrong:"Je travaille dur pour que je réussisse.", right:"Je travaille dur pour réussir.", why:"Même sujet dans les deux parties : pour + infinitif."},
        {wrong:"Je vous écris pour que vous pouvez m’aider.", right:"Je vous écris pour que vous puissiez m’aider.", why:"Pouvoir au subjonctif : que vous puissiez."}
      ],
      drill:{prompt:'Complète : Je vous écris pour que vous ___ ma demande.', choices:['prenez','prendre','preniez'], answer:2}
    },
    {
      id:'g4', section:'La phrase complexe', order:9, title:'Négation : ne…pas', status:'learning', short:'À l’oral courant, « ne » est souvent omis ; à l’écrit soigné, garde-le.',
      details:'En français standard écrit : sujet + ne/n’ + verbe + pas. Il n’est pas assez bien desservi. Je ne comprends pas. À l’oral familier, on entend souvent « je sais pas », mais évite cette forme dans la production écrite du TEF.',
      examples:['Je ne suis pas disponible.','Le quartier n’est pas bien desservi.','Nous n’avons pas assez de temps.'],
      mistakes:[
        {wrong:"Je n’ai vu pas personne.", right:"Je n’ai vu personne.", why:"Personne remplace pas et se place après le participe."},
        {wrong:"Il n’a pas une voiture.", right:"Il n’a pas de voiture.", why:"Après une négation, un / une / des deviennent de (sauf avec être)."},
        {wrong:"Merci de ne fumer pas.", right:"Merci de ne pas fumer.", why:"Devant un infinitif, ne pas se place en bloc avant le verbe."},
        {wrong:"J’ai pas reçu le colis.", right:"Je n’ai pas reçu le colis.", why:"À l’écrit, le ne est obligatoire."}
      ],
      drill:{prompt:'Version écrite correcte : “Le quartier est pas pratique.”', choices:['Le quartier ne pas est pratique.','Le quartier n’est pas pratique.','Le quartier n’est pratique pas.'], answer:1}
    },
    {
      id:'g5', section:'Les déterminants et accords', order:3, title:'Genre et accord', status:'weak', short:'Déterminant, nom et adjectif doivent s’accorder.',
      details:'Repère le genre du nom, puis accorde les éléments qui dépendent de lui. « semaine » est féminin : la semaine dernière. « travail » est masculin : un nouveau travail. Les erreurs de genre sont particulièrement visibles dans une production courte.',
      examples:['la semaine dernière','un nouveau travail','une solution équilibrée','des transports publics'],
      mistakes:[
        {wrong:"une problème", right:"un problème", why:"Problème, système, programme : noms masculins malgré le -e final."},
        {wrong:"un nouveau appartement", right:"un nouvel appartement", why:"Devant une voyelle ou un h muet : nouvel, bel, vieil."},
        {wrong:"ma amie", right:"mon amie", why:"Devant une voyelle, ma devient mon, même pour un nom féminin."},
        {wrong:"Les factures sont cher.", right:"Les factures sont chères.", why:"Après être, l’adjectif s’accorde avec le sujet (féminin pluriel)."}
      ],
      drill:{prompt:'Choisis la bonne forme : ___ travail intéressant.', choices:['une nouvelle','un nouveau','un nouvelle'], answer:1}
    },
    {
      id:'g6', section:'Les temps', order:21, title:'Passé composé ou imparfait', status:'untested', short:'Action terminée vs contexte/habitude dans le passé.',
      details:'Le passé composé présente généralement un événement borné : J’ai commencé un nouveau travail lundi. L’imparfait décrit un état, une habitude ou un arrière-plan : Quand j’habitais à Lyon, je prenais le tram tous les jours.',
      examples:['J’ai commencé lundi.','Je travaillais souvent le soir.','Il pleuvait quand je suis sorti.'],
      mistakes:[
        {wrong:"Quand j’étais petit, je suis allé à l’école à pied tous les jours.", right:"Quand j’étais petit, j’allais à l’école à pied tous les jours.", why:"Une habitude passée (tous les jours) se met à l’imparfait."},
        {wrong:"Je lisais quand le téléphone sonnait.", right:"Je lisais quand le téléphone a sonné.", why:"L’événement qui interrompt une action en cours est au passé composé."},
        {wrong:"J’habitais à Lyon pendant cinq ans.", right:"J’ai habité à Lyon pendant cinq ans.", why:"Une durée limitée et terminée se met au passé composé."}
      ],
      drill:{prompt:'Quand j’___ à Paris, je prenais souvent le métro.', choices:['ai habité','habitais','habiterai'], answer:1}
    },
    {
      id:'g7', section:'Les modes', order:58, title:'Hypothèse avec si', status:'untested', short:'Si + imparfait → conditionnel présent pour une hypothèse.',
      details:'Pour une situation hypothétique au présent : si + imparfait, conditionnel présent. Si j’avais plus de temps, je suivrais deux cours. Pour une condition réelle ou possible : si + présent, puis présent, futur ou impératif selon le sens.',
      examples:['Si j’avais le temps, je viendrais.','Si je peux, je viendrai.'],
      mistakes:[
        {wrong:"Si j’aurais le temps, je viendrais.", right:"Si j’avais le temps, je viendrais.", why:"Jamais de conditionnel après le si de condition : si + imparfait."},
        {wrong:"Si tu viendras, je serai content.", right:"Si tu viens, je serai content.", why:"Jamais de futur après le si de condition : si + présent → futur."},
        {wrong:"Si il pleut, on reste à la maison.", right:"S’il pleut, on reste à la maison.", why:"Si + il → s’il (mais si elle, si on)."}
      ],
      drill:{prompt:'Si j’___ plus de temps, je suivrais deux cours.', choices:['aurais','avais','ai'], answer:1}
    },
    {
      id:'g8', section:'Argumenter', order:70, title:'Connecteurs B2', status:'learning', short:'Relie les idées avec précision, sans empiler les connecteurs.',
      details:'Cependant introduit une opposition ou une nuance ; pourtant marque une contradiction ou une concession ; en revanche met deux éléments en contraste ; en effet apporte une explication ou une justification ; par conséquent introduit une conséquence ; d’ailleurs ajoute un argument ou une précision. Au B2, le but est surtout de choisir le lien logique qui correspond exactement au rapport entre les idées.',
      examples:['C’est pratique. Cependant, c’est cher.','Il n’y a pas de métro ; par conséquent, beaucoup prennent la voiture.','Le projet est utile. D’ailleurs, il réduit le bruit.'],
      mistakes:[
        {wrong:"Le loyer est élevé, mais cependant l’appartement est grand.", right:"Le loyer est élevé ; cependant, l’appartement est grand.", why:"Un seul connecteur par lien logique : mais ou cependant, pas les deux."},
        {wrong:"Je pensais que c’était gratuit. En effet, c’est payant.", right:"Je pensais que c’était gratuit. En fait, c’est payant.", why:"En fait corrige une idée (= actually) ; en effet confirme ce qui précède."},
        {wrong:"D’un côté, c’est pratique ; d’autre part, c’est cher.", right:"D’un côté, c’est pratique ; de l’autre, c’est cher.", why:"Les paires sont fixes : d’un côté… de l’autre ; d’une part… d’autre part."}
      ],
      drill:{prompt:'Il n’y a pas de métro ; ___, beaucoup prennent la voiture.', choices:['par conséquent','cependant','tandis que'], answer:0}
    },
    {
      id:'g9', section:'Les pronoms', order:20, title:'Pronoms relatifs : qui, que, dont, où', status:'untested', short:'Choisis le pronom selon sa fonction dans la proposition.',
      details:'« qui » est sujet ; « que » est complément d’objet direct ; « dont » remplace un complément introduit par « de » ; « où » renvoie à un lieu ou à un moment. Avec « à », on peut employer « auquel / à laquelle / auxquels / auxquelles » pour une chose, ou « à qui » pour une personne : C’est l’examen auquel je me prépare.',
      examples:['Le livre qui est ici','Le livre que je lis','Le sujet dont je parle','La ville où j’habite','L’examen auquel je me prépare'],
      mistakes:[
        {wrong:"le formulaire qui j’ai rempli", right:"le formulaire que j’ai rempli", why:"Le formulaire est le COD de remplir : que."},
        {wrong:"le document que j’ai besoin", right:"le document dont j’ai besoin", why:"Avoir besoin de → dont."},
        {wrong:"le jour que je suis arrivé", right:"le jour où je suis arrivé", why:"Pour un moment, on emploie où."},
        {wrong:"C’est moi qui a payé.", right:"C’est moi qui ai payé.", why:"Après moi qui, le verbe se conjugue avec je."}
      ],
      drill:{prompt:'Le sujet ___ je parle est important.', choices:['que','dont','qui'], answer:1}
    },
    {
      id:'g10', section:'Les pronoms', order:19, title:'Y et en', status:'untested', short:'« y » remplace souvent un lieu ou « à + chose » ; « en » remplace souvent « de + chose » ou une quantité.',
      details:'« y » remplace souvent un complément de lieu ou un complément introduit par « à » lorsqu’il s’agit d’une chose : J’y vais ; j’y pense. « en » remplace souvent un complément introduit par « de » ou une quantité : J’en parle ; j’en voudrais deux. Pour des personnes, on emploie généralement un pronom adapté à la construction du verbe.',
      examples:['J’y vais demain.','J’en ai besoin.','J’en voudrais deux.'],
      mistakes:[
        {wrong:"Des billets ? J’ai trois.", right:"Des billets ? J’en ai trois.", why:"Quand le nom n’est pas répété après une quantité, en est obligatoire."},
        {wrong:"Il en y a encore.", right:"Il y en a encore.", why:"Y se place toujours avant en."},
        {wrong:"Va-y !", right:"Vas-y !", why:"Devant y et en, l’impératif des verbes en -er (et d’aller) reprend un s."},
        {wrong:"Mon frère ? J’y pense souvent.", right:"Mon frère ? Je pense souvent à lui.", why:"Pour une personne, on n’emploie pas y : à lui, à elle."}
      ],
      drill:{prompt:'J’ai parlé de ce problème. → J’___ ai parlé.', choices:['y','en','lui'], answer:1}
    }
  ],
  games: [
    {id:'article', title:'Défi des articles', icon:'⚡', blurb:'Répare tes erreurs de de/des, genre et accord.', minutes:3},
    {id:'connector', title:'Défi des connecteurs', icon:'🔗', blurb:'Choisis le lien logique qui exprime vraiment ton idée.', minutes:4},
    {id:'error', title:'Trouve mon erreur', icon:'🧯', blurb:'Tes propres erreurs reviennent sous une nouvelle forme.', minutes:4},
    {id:'speed', title:'Vocabulaire express', icon:'⏱️', blurb:'10 mots à reconnaître rapidement.', minutes:3}
  ],
  listening: [
    {
      id:'l1', level:'B1', genre:'repondeur', theme:'loisirs', explain:'La personne explique que son train arrive à onze heures et demande à rejoindre le groupe de l’après-midi : elle veut changer d’horaire.', text:'Bonjour, je vous appelle au sujet de l’atelier de samedi. J’avais réservé une place pour dix heures, mais mon train arrive finalement à onze heures. Est-ce qu’il serait possible de participer au groupe de l’après-midi à la place ?',
      question:'Pourquoi la personne appelle-t-elle ?', choices:['Pour demander le remboursement d’un billet','Pour changer d’horaire','Pour réserver un train','Pour annuler définitivement'], answer:1
    },
    {
      id:'l2', level:'B2', genre:'chronique', theme:'travail', explain:'« Ce n’est donc pas un rejet du travail à distance » : les salariés cherchent un équilibre, donc un compromis.', text:'Le télétravail reste apprécié pour la souplesse qu’il offre, mais plusieurs salariés disent désormais qu’ils préfèrent venir au bureau deux ou trois jours par semaine. Ce n’est donc pas un rejet du travail à distance : ils cherchent surtout un meilleur équilibre entre autonomie et échanges avec leurs collègues.',
      question:'Quelle idée principale est exprimée ?', choices:['Les salariés veulent supprimer le télétravail','Les salariés cherchent un compromis','Les entreprises refusent le travail hybride','Le bureau est toujours plus efficace'], answer:1
    },
    {
      id:'l3', level:'B2', genre:'radio', theme:'environnement', explain:'La mairie maintient l’accès le matin pour les livraisons et les personnes à mobilité réduite ; l’objectif reste le même.', text:'Au départ, la mairie voulait fermer entièrement la rue aux voitures. Après plusieurs réunions avec les habitants, elle a finalement décidé de maintenir l’accès le matin pour les livraisons et les personnes à mobilité réduite. Le projet a donc été modifié, mais son objectif environnemental reste le même.',
      question:'Qu’est-ce qui a changé ?', choices:['L’objectif environnemental','La possibilité d’un accès limité','Le nombre d’habitants','La date du projet'], answer:1
    }
  ],
  reading: [
    {
      id:'r1', level:'B1', genre:'avis', theme:'environnement', explain:'Le texte indique que la mesure « vise à réduire les retards ».', text:'La mairie expérimente pendant six mois une nouvelle organisation de la collecte des déchets. Les habitants devront sortir les bacs le soir précédant le passage, et non plus le matin même. Cette mesure vise à réduire les retards, particulièrement fréquents aux heures de pointe. Un bilan sera réalisé avant toute décision définitive.',
      question:'Pourquoi la mairie change-t-elle l’organisation ?', choices:['Pour supprimer la collecte','Pour réduire les retards','Pour faire payer les habitants','Pour diminuer le nombre de bacs'], answer:1
    },
    {
      id:'r2', level:'B2', genre:'article', theme:'travail', explain:'La dernière phrase conclut que le choix dépend « des objectifs de la formation ».', text:'De nombreux salariés apprécient les formations en ligne parce qu’elles sont faciles à intégrer à leur emploi du temps. Toutefois, lorsque le contenu exige beaucoup d’échanges ou de pratique, le présentiel reste souvent privilégié. Le choix dépend donc moins d’une opposition entre ancien et moderne que des objectifs de la formation.',
      question:'Quelle est la conclusion du texte ?', choices:['Le présentiel est toujours meilleur','Le numérique remplace toutes les formations','Le format doit dépendre du but recherché','Les salariés refusent les formations en ligne'], answer:2
    }
  ],
  writingPrompts: [
    {id:'wA0', type:'A', minutes:10, minWords:40, title:'Reprendre contact', prompt:'Tu écris à une connaissance que tu n’as pas vue depuis longtemps. Prends de ses nouvelles et propose de reprendre contact.', checklist:['Saluer et expliquer pourquoi tu écris','Poser des questions sur sa vie actuelle','Donner une ou deux nouvelles de toi','Proposer une façon de se revoir']}
  ],
  speakingPrompts: [
    {id:'sA0', type:'A', minutes:5, title:'Cours du soir', prompt:'Tu téléphones à une association qui propose des cours du soir. Demande les horaires, le prix, le niveau, la durée et les modalités d’inscription.', points:['les horaires','le prix','le niveau demandé','la durée de la formation','les modalités d’inscription'], examiner:'Tu joues M. Lambert, accueil de l’association Savoirs du Soir. Cours le lundi et le jeudi de 19 h à 21 h ; 180 € par semestre, 120 € pour les demandeurs d’emploi ; un test de niveau gratuit de vingt minutes est obligatoire ; la formation dure de septembre à juin ; inscription en ligne puis paiement au premier cours. Complication : le groupe du jeudi est presque complet. Réponds naturellement, sans tout dire d’un coup.'},
    {id:'sB0', type:'B', minutes:5, title:'Une activité le samedi', prompt:'Ton ami hésite à s’inscrire avec toi à une activité le samedi matin. Aide-le à prendre une décision : pose-lui des questions, examine avec lui les avantages et les inconvénients, puis donne-lui ton conseil.', examiner:'Tu joues Karim, un ami du candidat. Tu hésites à t’inscrire à un club de randonnée le samedi matin. Hésitations, une par une : 1) l’adhésion coûte 90 € par an et ton budget est serré ; 2) tu as peur de ne pas avoir le niveau physique ; 3) le samedi matin est ton seul moment pour faire les courses. Réagis aux questions et aux arguments, et ne te décide qu’à la fin.'}
  ],
  quests: [
    {id:'q1', title:'Maîtriser 10 mots faibles', target:10, progress:0},
    {id:'q2', title:'Faire 2 sessions orales', target:2, progress:0},
    {id:'q3', title:'Écrire une réponse de 100 mots', target:1, progress:0},
    {id:'q4', title:'Atteindre 80% sur de/des', target:5, progress:1}
  ]
};

// Profile helpers. They must work when the profile has no name, no diagnostic date and no scores
// (the neutral first run), and they are plain functions so that tests/firstrun.test.cjs can run them.
window.TEF_PROFILE = {
  greeting(hour, name) {
    const hello = (hour >= 18 || hour < 5) ? 'Bonsoir' : 'Bonjour';
    const n = String(name || '').trim();
    return n ? hello + ', ' + n : hello;
  },
  scored(skill) { return Boolean(skill) && Number.isFinite(skill.readiness); },
  seedNote(profile) {
    const t = profile && profile.diagnosticDate ? new Date(profile.diagnosticDate) : null;
    return t && !isNaN(t) ? 'Diagnostic du ' + t.toLocaleDateString('fr-FR') : 'à évaluer';
  },
  // What in the default data belongs to one person. An empty list means the defaults are neutral.
  personal(data) {
    const p = (data && data.profile) || {}, out = [];
    if (p.name) out.push('profile.name');
    if (p.diagnosticDate) out.push('profile.diagnosticDate');
    for (const s of p.skills || []) {
      if (s.readiness != null) out.push('profile.skills.' + s.id + '.readiness');
      if (s.level) out.push('profile.skills.' + s.id + '.level');
    }
    if ((p.priorities || []).length) out.push('profile.priorities');
    if (((data && data.errors) || []).length) out.push('errors');
    return out;
  },
  // Build 48 (choice A1): a device that already has saved progress keeps its own copy of the seeded profile and error
  // list in that saved state, so the next build can take them out of this file. Guests and new learners get nothing.
  // Returns {profile, errors} to copy, or null.
  adopt(saved, data, guest) {
    if (guest || !saved || typeof saved !== 'object' || Array.isArray(saved) || !Object.keys(saved).length) return null;
    if (saved.profile && typeof saved.profile === 'object') return null;
    const p = (data && data.profile) || {};
    if (!this.personal(data).length) return null;
    return { profile: JSON.parse(JSON.stringify(p)), errors: JSON.parse(JSON.stringify((data && data.errors) || [])) };
  },
  // The first run is shown only to someone with no saved state at all, never in guest mode.
  firstRunDue(raw, guest) {
    if (guest) return false;
    if (raw == null || raw === '') return true;
    try { const o = JSON.parse(raw); return !o || typeof o !== 'object' || !Object.keys(o).length; } catch { return false; }
  },
  LEVELS: ['A2', 'B1', 'B2'],
  MINUTES: [10, 20, 30, 45],
  // A profile that belongs to nobody: the four skills by id and name, no score, no list.
  neutral(data) {
    const skills = (((data && data.profile) || {}).skills || []).map(s => ({ id: s.id, name: s.name }));
    return { name: '', skills, priorities: [] };
  },
  // The first run's answers as a profile. Every answer is optional; anything not recognised is dropped.
  fromAnswers(a, data) {
    a = a || {};
    const p = this.neutral(data);
    p.name = String(a.name || '').replace(/[<>]/g, '').trim().slice(0, 30);
    if (this.LEVELS.includes(a.level)) p.selfLevel = a.level;
    const m = Number(a.minutes);
    if (this.MINUTES.includes(m)) p.minutesPerDay = m;
    const d = String(a.examDate || '');
    return { profile: p, examDate: /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(new Date(d)) ? d : '' };
  },
  // The week's counter, with the learner's own target when the first run set one.
  weekLine(minutes, profile) {
    const m = Number(minutes) || 0, per = Number(profile && profile.minutesPerDay) || 0;
    return per ? '🔥 ' + m + ' / ' + per * 7 + ' min cette semaine' : '🔥 ' + m + ' min cette semaine';
  }
};
