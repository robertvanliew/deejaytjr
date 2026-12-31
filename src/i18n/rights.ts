import type { Locale } from '../lib/markets';

/**
 * Text for photo licensing: the card that replaces "Save image as", and the
 * request form. Portuguese and French are drafts for a native reviewer, like
 * the rest of the translated interface text (i18n/ui.ts).
 */
const en = {
  card: 'This photo is protected.',
  cardRecord: 'This artwork is protected.',
  by: 'Photograph:',
  request: 'Request a licence',
  copy: 'Copy link to this photo',
  copied: 'Link copied',
  title: 'Request a photo licence.',
  lede: 'Tell us which photo and what it is for. We will reply by email to say whether it can be licensed, and on what terms.',
  photo: 'Which photo',
  use: 'What it is for',
  message: 'Where it will appear, and for how long',
  submit: 'Send licence request',
  sentText: 'We have your request and will reply by email.',
  record: 'The record artwork',
  uses: {
    'News or editorial': 'News or editorial',
    'Promoting an event she is playing': 'Promoting an event she is playing',
    'Advertising or a product': 'Advertising or a product',
    'Social media': 'Social media',
    'Print, poster or merchandise': 'Print, poster or merchandise',
    'Something else': 'Something else',
  } as Record<string, string>,
  errors: {
    use: 'Choose what the photo is for.',
    message: 'Tell us where it will appear and for how long.',
  } as Record<string, string>,
};
export type RightsText = typeof en;

const ptbr: RightsText = {
  card: 'Esta foto é protegida.',
  cardRecord: 'Esta arte é protegida.',
  by: 'Fotografia:',
  request: 'Solicitar licença',
  copy: 'Copiar link desta foto',
  copied: 'Link copiado',
  title: 'Solicitar licença de uma foto.',
  lede: 'Diga qual é a foto e para que será usada. Respondemos por e-mail se ela pode ser licenciada e em quais condições.',
  photo: 'Qual foto',
  use: 'Finalidade',
  message: 'Onde será publicada e por quanto tempo',
  submit: 'Enviar solicitação',
  sentText: 'Recebemos sua solicitação e responderemos por e-mail.',
  record: 'A arte do disco',
  uses: {
    'News or editorial': 'Notícia ou uso editorial',
    'Promoting an event she is playing': 'Divulgação de um evento com ela',
    'Advertising or a product': 'Publicidade ou produto',
    'Social media': 'Redes sociais',
    'Print, poster or merchandise': 'Impresso, cartaz ou merchandising',
    'Something else': 'Outro',
  },
  errors: {
    use: 'Escolha a finalidade da foto.',
    message: 'Informe onde a foto será publicada e por quanto tempo.',
  },
};

const fr: RightsText = {
  card: 'Cette photo est protégée.',
  cardRecord: 'Cette création est protégée.',
  by: 'Photographie :',
  request: 'Demander une licence',
  copy: 'Copier le lien vers cette photo',
  copied: 'Lien copié',
  title: 'Demander une licence photo.',
  lede: 'Indiquez la photo et l’usage prévu. Nous vous répondrons par e-mail pour vous dire si une licence est possible, et à quelles conditions.',
  photo: 'Quelle photo',
  use: 'Usage prévu',
  message: 'Où elle paraîtra, et pendant combien de temps',
  submit: 'Envoyer la demande',
  sentText: 'Nous avons bien reçu votre demande et vous répondrons par e-mail.',
  record: 'Le visuel du disque',
  uses: {
    'News or editorial': 'Presse ou éditorial',
    'Promoting an event she is playing': 'Promotion d’un événement où elle joue',
    'Advertising or a product': 'Publicité ou produit',
    'Social media': 'Réseaux sociaux',
    'Print, poster or merchandise': 'Imprimé, affiche ou merchandising',
    'Something else': 'Autre',
  },
  errors: {
    use: 'Choisissez l’usage prévu.',
    message: 'Indiquez où la photo paraîtra, et pendant combien de temps.',
  },
};

export const RIGHTS: Record<Locale, RightsText> = { en, 'pt-br': ptbr, fr };
