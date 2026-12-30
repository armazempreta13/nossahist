export type PostType = 'text' | 'chat' | 'image';

export interface ChatMessage {
  id: string;
  text: string;
  time: string;
  isRight: boolean;
  senderName?: string;
}

export interface Post {
  id: string;
  type: PostType;
  emoji: string;
  title: string;
  quote: string;
  content: string[];
  dateLabel?: string;
  location?: string;
  chatMessages?: ChatMessage[];
  imageUrl?: string;
  imageCaption?: string;
  interludePhrase?: string;
}

export interface SiteConfig {
  coupleName: string;
  subtitle: string;
  avatarLetter: string;
  startDate: string;
  musicTitle: string;
  musicArtist: string;
  musicLyric: string;
  syncedLyrics?: string;
  soundcloudUrl: string;
  youtubeUrl?: string;
  proposalTitle: string;
  proposalText: string;
  proposalAcceptLabel: string;
  proposalAcceptedMessage: string;
  defaultDarkMode?: boolean;
  minimalMode?: boolean;
  minimalEyebrow?: string;
  minimalMessage?: string;
  minimalSubmessage?: string;
  minimalImageUrl?: string;
  minimalImageCaption?: string;
  seoTitle?: string;
  seoDescription?: string;
}
