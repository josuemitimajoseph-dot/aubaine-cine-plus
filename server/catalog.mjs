// Catalogue de démonstration : métadonnées factuelles (titre, année, réalisation)
// et résumés originaux. Aucun flux vidéo n'est hébergé ici.
// Renseigne TMDB_API_KEY dans .env pour basculer sur le catalogue TMDB complet.

export const PROVIDERS = [
  { key: 'netflix', name: 'Netflix', color: '#e50914', search: 'https://www.netflix.com/search?q=' },
  { key: 'prime', name: 'Prime Video', color: '#00a8e1', search: 'https://www.primevideo.com/search?phrase=' },
  { key: 'canal', name: 'Canal+', color: '#0b0b0b', search: 'https://www.canalplus.com/recherche/?q=' },
  { key: 'disney', name: 'Disney+', color: '#113ccf', search: 'https://www.disneyplus.com/fr-fr/search?q=' },
  { key: 'apple', name: 'Apple TV', color: '#1c1c1e', search: 'https://tv.apple.com/fr/search?term=' },
  { key: 'arte', name: 'Arte', color: '#ff5a00', search: 'https://www.arte.tv/fr/search/?q=' },
];

const raw = [
  ['la-haine', 'La Haine', 1995, 'movie', ['Drame', 'Policier'], 8.1, 112, 'Mathieu Kassovitz',
    'Vingt-quatre heures dans la vie de trois amis de banlieue parisienne, entre tension, amitié et colère.',
    ['Vincent Cassel', 'Hubert Koundé', 'Saïd Taghmaoui'], ['Social', 'Culte'], 18],
  ['amelie', 'Le Fabuleux Destin d’Amélie Poulain', 2001, 'movie', ['Comédie', 'Romance'], 8.3, 122, 'Jean-Pierre Jeunet',
    'Une serveuse rêveuse de Montmartre décide de changer discrètement la vie des gens qui l’entourent.',
    ['Audrey Tautou', 'Mathieu Kassovitz'], ['Romance', 'Culte'], 32],
  ['intouchables', 'Intouchables', 2011, 'movie', ['Comédie', 'Drame'], 8.5, 112, 'Olivier Nakache, Éric Toledano',
    'Un aristocrate tétraplégique engage un jeune homme de banlieue comme aide à domicile. Une amitié improbable.',
    ['François Cluzet', 'Omar Sy'], ['Feel-good', 'Succès public'], 42],
  ['les-demons', 'Les Démons de Jésus', 1997, 'movie', ['Comédie', 'Drame'], 7.4, 118, 'Bernie Bonvoisin',
    'Une famille de braqueurs dans le Nord, entre débrouille, violence et tendresse.',
    ['Gérard Depardieu', 'Patrick Bouchitey'], ['Polar', 'France'], 12],
  ['portrait-femme', 'Portrait de la jeune fille en feu', 2019, 'movie', ['Romance', 'Drame'], 8.1, 122, 'Céline Sciamma',
    'En Bretagne au XVIIIe siècle, une peintre doit réaliser le portrait d’une jeune femme qui refuse de poser.',
    ['Noémie Merlant', 'Adèle Haenel'], ['Palme', 'Cinéma d’auteur'], 350],
  ['anatomie-chute', 'Anatomie d’une chute', 2023, 'movie', ['Drame', 'Thriller'], 7.7, 151, 'Justine Triet',
    'Une écrivaine est jugée pour la mort de son mari. Le procès dissèque un couple et ses zones d’ombre.',
    ['Sandra Hüller', 'Swann Arlaud'], ['Palme d’or', 'Judiciaire'], 210],
  ['city-of-god', 'La Cité de Dieu', 2002, 'movie', ['Drame', 'Policier'], 8.6, 130, 'Fernando Meirelles',
    'Deux décennies dans une favela de Rio, racontées par un photographe qui grandit au milieu des gangs.',
    ['Alexandre Rodrigues', 'Leandro Firmino'], ['Brésil', 'Culte'], 24],
  ['parasite', 'Parasite', 2019, 'movie', ['Thriller', 'Drame'], 8.5, 132, 'Bong Joon-ho',
    'Une famille pauvre s’infiltre chez de riches Séoulites. La comédie sociale vire au cauchemar.',
    ['Song Kang-ho', 'Choi Woo-shik'], ['Palme d’or', 'Corée'], 285],
  ['in-the-mood', 'In the Mood for Love', 2000, 'movie', ['Romance', 'Drame'], 8.1, 98, 'Wong Kar-wai',
    'Hong Kong, 1962. Deux voisins découvrent l’infidélité de leurs conjoints et se rapprochent.',
    ['Tony Leung', 'Maggie Cheung'], ['Cinéma d’auteur', 'Culte'], 345],
  ['dune-2', 'Dune : Deuxième Partie', 2024, 'movie', ['Science-fiction', 'Aventure'], 8.2, 166, 'Denis Villeneuve',
    'Paul Atréides s’allie aux Fremen pour venger sa famille et éviter un futur qu’il voit déjà.',
    ['Timothée Chalamet', 'Zendaya'], ['Épopée', 'SF'], 195],
  ['oppenheimer', 'Oppenheimer', 2023, 'movie', ['Drame', 'Histoire'], 8.2, 180, 'Christopher Nolan',
    'Le père de la bombe atomique, entre génie scientifique, politique et culpabilité.',
    ['Cillian Murphy', 'Emily Blunt'], ['Biopic', 'Histoire'], 28],
  ['pulp-fiction', 'Pulp Fiction', 1994, 'movie', ['Policier', 'Drame'], 8.9, 154, 'Quentin Tarantino',
    'Des trajectoires de truands, boxeur et paire de tueurs à gages s’entrecroisent à Los Angeles.',
    ['John Travolta', 'Samuel L. Jackson'], ['Culte', 'Nouvelle vague'], 8],
  ['spirited-away', 'Le Voyage de Chihiro', 2001, 'movie', ['Animation', 'Fantastique'], 8.6, 125, 'Hayao Miyazaki',
    'Une fillette se retrouve dans un monde d’esprits et doit travailler pour sauver ses parents.',
    ['Rumi Hiiragi', 'Miyu Irino'], ['Animation', 'Family'], 175],
  ['everything-everywhere', 'Everything Everywhere All at Once', 2022, 'movie', ['Science-fiction', 'Comédie'], 7.8, 139, 'Daniel Kwan, Daniel Scheinert',
    'Une gérante de laverie doit sauver le multivers — et réparer sa famille.',
    ['Michelle Yeoh', 'Ke Huy Quan'], ['Multivers', 'Oscars'], 300],
  ['mad-max-fury', 'Mad Max: Fury Road', 2015, 'movie', ['Action', 'Aventure'], 8.1, 120, 'George Miller',
    'Dans un désert post-apocalyptique, une course-poursuite folle pour la liberté.',
    ['Tom Hardy', 'Charlize Theron'], ['Action', 'Road movie'], 15],
  ['whiplash', 'Whiplash', 2014, 'movie', ['Drame', 'Musique'], 8.5, 106, 'Damien Chazelle',
    'Un batteur ambitieux et un professeur tyrannique se livrent un duel pour l’excellence.',
    ['Miles Teller', 'J.K. Simmons'], ['Musique', 'Intense'], 5],
  ['arrival', 'Premier Contact', 2016, 'movie', ['Science-fiction', 'Drame'], 7.9, 116, 'Denis Villeneuve',
    'Une linguiste apprend à communiquer avec des visiteurs extraterrestres et découvre le temps autrement.',
    ['Amy Adams', 'Jeremy Renner'], ['SF', 'Cérébral'], 200],
  ['get-out', 'Get Out', 2017, 'movie', ['Horreur', 'Thriller'], 7.7, 104, 'Jordan Peele',
    'Un week-end chez les parents de sa compagne tourne à l’horreur pour un jeune photographe.',
    ['Daniel Kaluuya', 'Allison Williams'], ['Horreur', 'Satire'], 265],
  ['oldboy', 'Oldboy', 2003, 'movie', ['Thriller', 'Action'], 8.3, 120, 'Park Chan-wook',
    'Enfermé quinze ans sans explication, un homme cherche la vérité et sa vengeance.',
    ['Choi Min-sik', 'Yoo Ji-tae'], ['Corée', 'Vengeance'], 340],
  ['the-godfather', 'Le Parrain', 1972, 'movie', ['Policier', 'Drame'], 9.2, 175, 'Francis Ford Coppola',
    'La transmission du pouvoir dans une famille mafieuse new-yorkaise.',
    ['Marlon Brando', 'Al Pacino'], ['Classique', 'Culte'], 20],
  ['moonlight', 'Moonlight', 2016, 'movie', ['Drame'], 7.4, 111, 'Barry Jenkins',
    'Trois âges de la vie d’un jeune homme noir à Miami, entre identité et silence.',
    ['Trevante Rhodes', 'Mahershala Ali'], ['Oscars', 'Poétique'], 310],
  ['seven-samurai', 'Les Sept Samouraïs', 1954, 'movie', ['Aventure', 'Drame'], 8.6, 207, 'Akira Kurosawa',
    'Des paysans engagent sept samouraïs pour défendre leur village contre des bandits.',
    ['Toshiro Mifune', 'Takashi Shimura'], ['Classique', 'Japon'], 35],
  ['la-la-land', 'La La Land', 2016, 'movie', ['Comédie musicale', 'Romance'], 8.0, 128, 'Damien Chazelle',
    'Une actrice et un pianiste tentent de concilier amour et ambition à Los Angeles.',
    ['Ryan Gosling', 'Emma Stone'], ['Musique', 'Romance'], 45],
  ['grand-bain', 'Le Grand Bain', 2018, 'movie', ['Comédie', 'Drame'], 7.0, 121, 'Gilles Lellouche',
    'Des quarantenaires en crise montent une équipe de natation synchronisée.',
    ['Mathieu Amalric', 'Gilles Lellouche'], ['Feel-good', 'France'], 55],
  ['kaamelott', 'Kaamelott : Premier Volet', 2021, 'movie', ['Comédie', 'Aventure'], 6.6, 120, 'Alexandre Astier',
    'Le roi Arthur revient pour reprendre le pouvoir et réunir ses chevaliers.',
    ['Alexandre Astier', 'Lionnel Astier'], ['Culte', 'France'], 60],
  ['breaking-bad', 'Breaking Bad', 2008, 'series', ['Drame', 'Policier'], 9.5, 49, 'Vince Gilligan',
    'Un professeur de chimie atteint d’un cancer devient fabricant de méthamphétamine.',
    ['Bryan Cranston', 'Aaron Paul'], ['Culte', 'Série'], 0, 5],
  ['severance', 'Severance', 2022, 'series', ['Science-fiction', 'Thriller'], 8.7, 50, 'Dan Erickson',
    'Des employés séparent chirurgicalement leurs souvenirs professionnels et personnels.',
    ['Adam Scott', 'Britt Lower'], ['Dystopie', 'Série'], 220, 2],
  ['the-bear', 'The Bear', 2022, 'series', ['Drame', 'Cuisine'], 8.6, 30, 'Christopher Storer',
    'Un chef étoilé reprend le sandwicherie familiale de Chicago et son chaos.',
    ['Jeremy Allen White', 'Ayo Edebiri'], ['Cuisine', 'Série'], 70, 3],
  ['dark', 'Dark', 2017, 'series', ['Science-fiction', 'Mystère'], 8.7, 60, 'Baran bo Odar',
    'La disparition d’enfants dans une petite ville allemande révèle une boucle temporelle.',
    ['Louis Hofmann', 'Lisa Vicari'], ['Voyage temporel', 'Série'], 190, 3],
  ['succession', 'Succession', 2018, 'series', ['Drame', 'Satire'], 8.9, 60, 'Jesse Armstrong',
    'Les héritiers d’un empire médiatique se déchirent pour le pouvoir.',
    ['Brian Cox', 'Jeremy Strong'], ['Famille', 'Série'], 230, 4],
  ['fleabag', 'Fleabag', 2016, 'series', ['Comédie', 'Drame'], 8.7, 27, 'Phoebe Waller-Bridge',
    'Une Londonienne au deuil acide commente sa propre vie avec le public.',
    ['Phoebe Waller-Bridge', 'Andrew Scott'], ['Comédie', 'Série'], 250, 2],
  ['arcane', 'Arcane', 2021, 'series', ['Animation', 'Aventure'], 9.0, 40, 'Christian Linke, Alex Yee',
    'Deux sœurs se retrouvent de part et d’autre d’une guerre entre cité dorée et bas-fonds.',
    ['Hailee Steinfeld', 'Ella Purnell'], ['Animation', 'Série'], 30, 2],
  ['the-last-of-us', 'The Last of Us', 2023, 'series', ['Drame', 'Horreur'], 8.6, 55, 'Craig Mazin, Neil Druckmann',
    'Un passeur accompagne une adolescente immunisée à travers une Amérique post-pandémie.',
    ['Pedro Pascal', 'Bella Ramsey'], ['Post-apo', 'Série'], 275, 2],
  ['shogun', 'Shōgun', 2024, 'series', ['Drame', 'Histoire'], 8.6, 60, 'Rachel Kondo, Justin Marks',
    'Au Japon féodal, un navigateur anglais devient un pion dans une guerre de pouvoir.',
    ['Hiroyuki Sanada', 'Cosmo Jarvis'], ['Histoire', 'Série'], 0, 1],
  ['chernobyl', 'Chernobyl', 2019, 'series', ['Drame', 'Histoire'], 9.3, 65, 'Craig Mazin',
    'La catastrophe nucléaire de 1986 et le mensonge d’État qui l’entoure.',
    ['Jared Harris', 'Stellan Skarsgård'], ['Histoire', 'Série'], 205, 1],
];

export const DEMO_TITLES = raw.map((row, index) => {
  const [id, title, year, type, genres, rating, runtime, director, overview, cast, tags, hue, seasons] = row;
  const providers = pickProviders(id);
  return {
    id,
    source: 'demo',
    title,
    originalTitle: title,
    year,
    type,
    genres,
    rating,
    votes: 1200 + ((index * 7919) % 90000),
    runtime: type === 'movie' ? runtime : null,
    seasons: seasons || null,
    episodeRuntime: type === 'series' ? runtime : null,
    director,
    overview,
    cast,
    tags,
    hue,
    providers,
    trailerUrl: null,
    backdropHue: (hue + 40) % 360,
  };
});

function pickProviders(seed) {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 100000;
  const count = 1 + (hash % 3);
  const chosen = [];
  for (let i = 0; i < count; i += 1) {
    const provider = PROVIDERS[(hash + i * 7) % PROVIDERS.length];
    if (!chosen.some((entry) => entry.key === provider.key)) {
      chosen.push({
        key: provider.key,
        name: provider.name,
        color: provider.color,
        url: provider.search + encodeURIComponent(seed.replace(/-/g, ' ')),
      });
    }
  }
  return chosen;
}

export const GENRES = [...new Set(DEMO_TITLES.flatMap((item) => item.genres))].sort((a, b) => a.localeCompare(b, 'fr'));
