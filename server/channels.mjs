// Chaînes TV en direct — uniquement des liens officiels vers les plateformes
// des diffuseurs. Aucun flux n'est réhébergé par Aubaine Ciné+.
export const CHANNEL_CATEGORIES = ['Généraliste', 'Info', 'Culture', 'Cinéma', 'Sport', 'Jeunesse', 'International'];

const raw = [
  ['france-2', 'France 2', 'France Télévisions', 'Généraliste', 'FR', true, '#0a4ea2', 'Grande chaîne généraliste du service public : séries, magazines, sport et divertissement.', 'https://www.france.tv/france-2/direct.html', 'HD'],
  ['france-3', 'France 3', 'France Télévisions', 'Généraliste', 'FR', true, '#1565c0', 'Programmes régionaux, documentaires et fictions du service public.', 'https://www.france.tv/france-3/direct.html', 'HD'],
  ['france-4', 'France 4', 'France Télévisions', 'Jeunesse', 'FR', true, '#8e24aa', 'Jeunesse, culture et programmes pour les jeunes publics.', 'https://www.france.tv/france-4/direct.html', 'HD'],
  ['france-5', 'France 5', 'France Télévisions', 'Culture', 'FR', true, '#00897b', 'Documentaires, magazines de société et culture.', 'https://www.france.tv/france-5/direct.html', 'HD'],
  ['arte', 'Arte', 'Arte France', 'Culture', 'FR/DE', true, '#ff5a00', 'Chaîne franco-allemande culturelle : cinéma d’auteur, docs, concerts.', 'https://www.arte.tv/fr/direct/', 'HD'],
  ['tf1', 'TF1', 'Groupe TF1', 'Généraliste', 'FR', true, '#1e3a8a', 'Première chaîne privée française : séries, sport, information.', 'https://www.tf1.fr/direct', 'HD'],
  ['m6', 'M6', 'Groupe M6', 'Généraliste', 'FR', true, '#e2001a', 'Divertissement, magazines, séries et cinéma.', 'https://www.m6.fr/direct', 'HD'],
  ['tmc', 'TMC', 'Groupe TF1', 'Généraliste', 'FR', true, '#7c3aed', 'Chaîne généraliste de la TNT : talk-shows, séries et cinéma.', 'https://www.tf1.fr/tmc/direct', 'HD'],
  ['canal-plus', 'Canal+', 'Groupe Canal+', 'Cinéma', 'FR', false, '#0b0b0b', 'Cinéma, séries et sport en exclusivité. Accès avec abonnement.', 'https://www.canalplus.com/live/', '4K'],
  ['canal-plus-sport', 'Canal+ Sport', 'Groupe Canal+', 'Sport', 'FR', false, '#111827', 'Retransmissions sportives premium. Accès avec abonnement.', 'https://www.canalplus.com/sport/', 'HD'],
  ['cine-plus-premier', 'Ciné+ Premier', 'Groupe Canal+', 'Cinéma', 'FR', false, '#b91c1c', 'Films récents et avant-premières. Accès avec abonnement.', 'https://www.canalplus.com/cinema/', 'HD'],
  ['bfmtv', 'BFMTV', 'RMC BFM', 'Info', 'FR', true, '#0d47a1', 'Information en continu : direct, débats et reportages.', 'https://www.bfmtv.com/en-direct/', 'HD'],
  ['cnews', 'CNews', 'Groupe Canal+', 'Info', 'FR', true, '#111827', 'Chaîne d’information en continu.', 'https://www.cnews.fr/direct', 'HD'],
  ['lci', 'LCI', 'Groupe TF1', 'Info', 'FR', true, '#1d4ed8', 'Information continue et analyses politiques.', 'https://www.tf1info.fr/direct/', 'HD'],
  ['franceinfo', 'franceinfo', 'France Télévisions', 'Info', 'FR', true, '#f59e0b', 'Chaîne d’information publique en continu.', 'https://www.francetvinfo.fr/en-direct/tv.html', 'HD'],
  ['france-24', 'France 24', 'France Médias Monde', 'International', 'FR', true, '#0369a1', 'Information internationale en français, 24 h/24.', 'https://www.france24.com/fr/direct', 'HD'],
  ['tv5monde', 'TV5MONDE', 'TV5MONDE', 'International', 'FR', true, '#0f766e', 'Francophonie, culture et information dans le monde.', 'https://tv5monde.com/direct', 'HD'],
  ['euronews', 'Euronews', 'Euronews', 'Info', 'FR', true, '#0ea5e9', 'Information européenne multilingue.', 'https://fr.euronews.com/live', 'HD'],
  ['gulli', 'Gulli', 'Groupe M6', 'Jeunesse', 'FR', true, '#16a34a', 'Programmes jeunesse et familial.', 'https://www.gulli.fr/direct', 'HD'],
  ['rmc-sport', 'RMC Sport 1', 'RMC BFM', 'Sport', 'FR', false, '#dc2626', 'Football et sports premium. Accès avec abonnement.', 'https://rmcsport.tv/', 'HD'],
  ['eurosport-1', 'Eurosport 1', 'Warner Bros. Discovery', 'Sport', 'FR', false, '#2563eb', 'Cyclisme, tennis et sports olympiques. Abonnement requis.', 'https://www.eurosport.fr/', 'HD'],
  ['disney-channel', 'Disney Channel', 'Disney', 'Jeunesse', 'FR', false, '#113ccf', 'Séries et programmes familiaux. Accès avec abonnement.', 'https://www.disneyplus.com/fr-fr', 'HD'],
  ['al-jazeera', 'Al Jazeera English', 'Al Jazeera', 'International', 'EN', true, '#b45309', 'Information internationale en anglais.', 'https://www.aljazeera.com/live/', 'HD'],
  ['dw', 'DW Français', 'Deutsche Welle', 'International', 'FR', true, '#0c4a6e', 'Information et magazines allemands en français.', 'https://www.dw.com/fr/live-tv/channel-français/s-100000', 'HD'],
];

export const CHANNELS = raw.map(([id, name, network, category, lang, free, color, description, url, quality]) => ({
  id,
  name,
  network,
  category,
  lang,
  free,
  color,
  description,
  url,
  quality,
  logo: name
    .replace(/^(La|Le|Les)\s+/i, '')
    .split(/[\s+!]+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 3)
    .toUpperCase(),
  tags: free ? ['Gratuit', category] : ['Abonnement', category],
}));
