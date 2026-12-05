// Répertoire éditorial de diffuseurs officiels, pas un programme de matchs.
// La disponibilité et les droits se vérifient sur le site du diffuseur.
export const SPORT_SOURCES = [
  {
    id: 'france-tv-sport',
    name: 'france.tv Sport',
    url: 'https://www.france.tv/sport/direct.html',
    scheduleUrl: 'https://www.france.tv/sport/multisports/8440965-nos-directs-a-venir.html',
    description: 'Sports et compétitions diffusés par France Télévisions.',
    cost: 'free',
    account: 'Compte possiblement requis',
    ads: 'Publicités possibles sur le site externe',
    territory: 'Selon les droits en France',
    color: '#1671c9',
  },
  {
    id: 'eurovision-sport',
    name: 'Eurovision Sport',
    url: 'https://www.eurovisionsport.com/',
    scheduleUrl: 'https://www.eurovisionsport.com/',
    description: 'Compétitions internationales gratuites et programme des directs.',
    cost: 'free',
    account: 'Compte gratuit requis après un aperçu',
    ads: 'Plateforme externe financée par la publicité',
    territory: 'Certains événements sont géobloqués',
    color: '#6548e8',
  },
];
