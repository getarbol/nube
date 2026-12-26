// Written by scripts/generate-schema-org.ts from schema.org 30.1. Edit the script, not this file.

import { entity } from '../entity';
import type { EntitySchema, Typed } from '../entity';
import {
  model3DFields,
  aPIReferenceFields,
  answerFields,
  archiveComponentFields,
  articleFields,
  audioObjectFields,
  audiobookFields,
  blogFields,
  bookFields,
  categoryCodeSetFields,
  certificationFields,
  chapterFields,
  claimFields,
  claimReviewFields,
  clipFields,
  collectionFields,
  comicIssueFields,
  comicStoryFields,
  commentFields,
  courseFields,
  creativeWorkFields,
  creativeWorkSeasonFields,
  creativeWorkSeriesFields,
  credentialFields,
  dataCatalogFields,
  dataDownloadFields,
  dataFeedFields,
  datasetFields,
  definedTermSetFields,
  digitalDocumentFields,
  educationalOccupationalCredentialFields,
  episodeFields,
  gameFields,
  guideFields,
  healthTopicContentFields,
  howToFields,
  howToDirectionFields,
  hyperTocFields,
  hyperTocEntryFields,
  imageObjectFields,
  itemListFields,
  learningResourceFields,
  legislationFields,
  legislationObjectFields,
  listItemFields,
  liveBlogPostingFields,
  mapFields,
  mathSolverFields,
  mediaObjectFields,
  mediaReviewFields,
  mediaReviewItemFields,
  menuFields,
  menuSectionFields,
  messageFields,
  mobileApplicationFields,
  movieFields,
  movieSeriesFields,
  musicAlbumFields,
  musicCompositionFields,
  musicPlaylistFields,
  musicRecordingFields,
  musicReleaseFields,
  newsArticleFields,
  podcastSeriesFields,
  publicationIssueFields,
  publicationVolumeFields,
  questionFields,
  quotationFields,
  radioSeriesFields,
  realEstateListingFields,
  recipeFields,
  recommendationFields,
  reportFields,
  reviewFields,
  socialMediaPostingFields,
  softwareApplicationFields,
  softwareSourceCodeFields,
  specialAnnouncementFields,
  tVEpisodeFields,
  tVSeasonFields,
  tVSeriesFields,
  techArticleFields,
  thesisFields,
  videoGameFields,
  videoGameSeriesFields,
  videoObjectFields,
  visualArtworkFields,
  webApplicationFields,
  webPageFields,
  webPageElementFields,
  webSiteFields,
} from './fields';
import type {
  Model3DFields,
  APIReferenceFields,
  AnswerFields,
  ArchiveComponentFields,
  ArticleFields,
  AudioObjectFields,
  AudiobookFields,
  BlogFields,
  BookFields,
  CategoryCodeSetFields,
  CertificationFields,
  ChapterFields,
  ClaimFields,
  ClaimReviewFields,
  ClipFields,
  CollectionFields,
  ComicIssueFields,
  ComicStoryFields,
  CommentFields,
  CourseFields,
  CreativeWorkFields,
  CreativeWorkSeasonFields,
  CreativeWorkSeriesFields,
  CredentialFields,
  DataCatalogFields,
  DataDownloadFields,
  DataFeedFields,
  DatasetFields,
  DefinedTermSetFields,
  DigitalDocumentFields,
  EducationalOccupationalCredentialFields,
  EpisodeFields,
  GameFields,
  GuideFields,
  HealthTopicContentFields,
  HowToFields,
  HowToDirectionFields,
  HyperTocFields,
  HyperTocEntryFields,
  ImageObjectFields,
  ItemListFields,
  LearningResourceFields,
  LegislationFields,
  LegislationObjectFields,
  ListItemFields,
  LiveBlogPostingFields,
  MapFields,
  MathSolverFields,
  MediaObjectFields,
  MediaReviewFields,
  MediaReviewItemFields,
  MenuFields,
  MenuSectionFields,
  MessageFields,
  MobileApplicationFields,
  MovieFields,
  MovieSeriesFields,
  MusicAlbumFields,
  MusicCompositionFields,
  MusicPlaylistFields,
  MusicRecordingFields,
  MusicReleaseFields,
  NewsArticleFields,
  PodcastSeriesFields,
  PublicationIssueFields,
  PublicationVolumeFields,
  QuestionFields,
  QuotationFields,
  RadioSeriesFields,
  RealEstateListingFields,
  RecipeFields,
  RecommendationFields,
  ReportFields,
  ReviewFields,
  SocialMediaPostingFields,
  SoftwareApplicationFields,
  SoftwareSourceCodeFields,
  SpecialAnnouncementFields,
  TVEpisodeFields,
  TVSeasonFields,
  TVSeriesFields,
  TechArticleFields,
  ThesisFields,
  VideoGameFields,
  VideoGameSeriesFields,
  VideoObjectFields,
  VisualArtworkFields,
  WebApplicationFields,
  WebPageFields,
  WebPageElementFields,
  WebSiteFields,
} from './fields';

/** A 3 D model, as [schema.org](https://schema.org/3DModel) has it. */
export type Model3D = Typed<'3DModel'> & Model3DFields;
/** A 3 D model, as [schema.org](https://schema.org/3DModel) has it. */
export const Model3D: EntitySchema<Model3D> = entity('3DModel', model3DFields);

/** An API reference, as [schema.org](https://schema.org/APIReference) has it. */
export type APIReference = Typed<'APIReference'> & APIReferenceFields;
/** An API reference, as [schema.org](https://schema.org/APIReference) has it. */
export const APIReference: EntitySchema<APIReference> = entity('APIReference', aPIReferenceFields);

/** An about page, as [schema.org](https://schema.org/AboutPage) has it. */
export type AboutPage = Typed<'AboutPage'> & WebPageFields;
/** An about page, as [schema.org](https://schema.org/AboutPage) has it. */
export const AboutPage: EntitySchema<AboutPage> = entity('AboutPage', webPageFields);

/** An advertiser content article, as [schema.org](https://schema.org/AdvertiserContentArticle) has it. */
export type AdvertiserContentArticle = Typed<'AdvertiserContentArticle'> & ArticleFields;
/** An advertiser content article, as [schema.org](https://schema.org/AdvertiserContentArticle) has it. */
export const AdvertiserContentArticle: EntitySchema<AdvertiserContentArticle> = entity(
  'AdvertiserContentArticle',
  articleFields
);

/** An amp story, as [schema.org](https://schema.org/AmpStory) has it. */
export type AmpStory = Typed<'AmpStory'> & CreativeWorkFields & MediaObjectFields;
/** An amp story, as [schema.org](https://schema.org/AmpStory) has it. */
export const AmpStory: EntitySchema<AmpStory> = entity('AmpStory', () => ({
  ...creativeWorkFields(),
  ...mediaObjectFields(),
}));

/** An analysis news article, as [schema.org](https://schema.org/AnalysisNewsArticle) has it. */
export type AnalysisNewsArticle = Typed<'AnalysisNewsArticle'> & NewsArticleFields;
/** An analysis news article, as [schema.org](https://schema.org/AnalysisNewsArticle) has it. */
export const AnalysisNewsArticle: EntitySchema<AnalysisNewsArticle> = entity(
  'AnalysisNewsArticle',
  newsArticleFields
);

/** An answer, as [schema.org](https://schema.org/Answer) has it. */
export type Answer = Typed<'Answer'> & AnswerFields;
/** An answer, as [schema.org](https://schema.org/Answer) has it. */
export const Answer: EntitySchema<Answer> = entity('Answer', answerFields);

/** An archive component, as [schema.org](https://schema.org/ArchiveComponent) has it. */
export type ArchiveComponent = Typed<'ArchiveComponent'> & ArchiveComponentFields;
/** An archive component, as [schema.org](https://schema.org/ArchiveComponent) has it. */
export const ArchiveComponent: EntitySchema<ArchiveComponent> = entity(
  'ArchiveComponent',
  archiveComponentFields
);

/** An article, as [schema.org](https://schema.org/Article) has it. */
export type Article = Typed<'Article'> & ArticleFields;
/** An article, as [schema.org](https://schema.org/Article) has it. */
export const Article: EntitySchema<Article> = entity('Article', articleFields);

/** An ask public news article, as [schema.org](https://schema.org/AskPublicNewsArticle) has it. */
export type AskPublicNewsArticle = Typed<'AskPublicNewsArticle'> & NewsArticleFields;
/** An ask public news article, as [schema.org](https://schema.org/AskPublicNewsArticle) has it. */
export const AskPublicNewsArticle: EntitySchema<AskPublicNewsArticle> = entity(
  'AskPublicNewsArticle',
  newsArticleFields
);

/** An atlas, as [schema.org](https://schema.org/Atlas) has it. */
export type Atlas = Typed<'Atlas'> & CreativeWorkFields;
/** An atlas, as [schema.org](https://schema.org/Atlas) has it. */
export const Atlas: EntitySchema<Atlas> = entity('Atlas', creativeWorkFields);

/** An audio object, as [schema.org](https://schema.org/AudioObject) has it. */
export type AudioObject = Typed<'AudioObject'> & AudioObjectFields;
/** An audio object, as [schema.org](https://schema.org/AudioObject) has it. */
export const AudioObject: EntitySchema<AudioObject> = entity('AudioObject', audioObjectFields);

/** An audio object snapshot, as [schema.org](https://schema.org/AudioObjectSnapshot) has it. */
export type AudioObjectSnapshot = Typed<'AudioObjectSnapshot'> & AudioObjectFields;
/** An audio object snapshot, as [schema.org](https://schema.org/AudioObjectSnapshot) has it. */
export const AudioObjectSnapshot: EntitySchema<AudioObjectSnapshot> = entity(
  'AudioObjectSnapshot',
  audioObjectFields
);

/** An audiobook, as [schema.org](https://schema.org/Audiobook) has it. */
export type Audiobook = Typed<'Audiobook'> & AudiobookFields;
/** An audiobook, as [schema.org](https://schema.org/Audiobook) has it. */
export const Audiobook: EntitySchema<Audiobook> = entity('Audiobook', audiobookFields);

/** A background news article, as [schema.org](https://schema.org/BackgroundNewsArticle) has it. */
export type BackgroundNewsArticle = Typed<'BackgroundNewsArticle'> & NewsArticleFields;
/** A background news article, as [schema.org](https://schema.org/BackgroundNewsArticle) has it. */
export const BackgroundNewsArticle: EntitySchema<BackgroundNewsArticle> = entity(
  'BackgroundNewsArticle',
  newsArticleFields
);

/** A barcode, as [schema.org](https://schema.org/Barcode) has it. */
export type Barcode = Typed<'Barcode'> & ImageObjectFields;
/** A barcode, as [schema.org](https://schema.org/Barcode) has it. */
export const Barcode: EntitySchema<Barcode> = entity('Barcode', imageObjectFields);

/** A blog, as [schema.org](https://schema.org/Blog) has it. */
export type Blog = Typed<'Blog'> & BlogFields;
/** A blog, as [schema.org](https://schema.org/Blog) has it. */
export const Blog: EntitySchema<Blog> = entity('Blog', blogFields);

/** A blog posting, as [schema.org](https://schema.org/BlogPosting) has it. */
export type BlogPosting = Typed<'BlogPosting'> & SocialMediaPostingFields;
/** A blog posting, as [schema.org](https://schema.org/BlogPosting) has it. */
export const BlogPosting: EntitySchema<BlogPosting> = entity('BlogPosting', socialMediaPostingFields);

/** A book, as [schema.org](https://schema.org/Book) has it. */
export type Book = Typed<'Book'> & BookFields;
/** A book, as [schema.org](https://schema.org/Book) has it. */
export const Book: EntitySchema<Book> = entity('Book', bookFields);

/** A book series, as [schema.org](https://schema.org/BookSeries) has it. */
export type BookSeries = Typed<'BookSeries'> & CreativeWorkSeriesFields;
/** A book series, as [schema.org](https://schema.org/BookSeries) has it. */
export const BookSeries: EntitySchema<BookSeries> = entity('BookSeries', creativeWorkSeriesFields);

/** A category code set, as [schema.org](https://schema.org/CategoryCodeSet) has it. */
export type CategoryCodeSet = Typed<'CategoryCodeSet'> & CategoryCodeSetFields;
/** A category code set, as [schema.org](https://schema.org/CategoryCodeSet) has it. */
export const CategoryCodeSet: EntitySchema<CategoryCodeSet> = entity(
  'CategoryCodeSet',
  categoryCodeSetFields
);

/** A certification, as [schema.org](https://schema.org/Certification) has it. */
export type Certification = Typed<'Certification'> & CertificationFields;
/** A certification, as [schema.org](https://schema.org/Certification) has it. */
export const Certification: EntitySchema<Certification> = entity('Certification', certificationFields);

/** A chapter, as [schema.org](https://schema.org/Chapter) has it. */
export type Chapter = Typed<'Chapter'> & ChapterFields;
/** A chapter, as [schema.org](https://schema.org/Chapter) has it. */
export const Chapter: EntitySchema<Chapter> = entity('Chapter', chapterFields);

/** A checkout page, as [schema.org](https://schema.org/CheckoutPage) has it. */
export type CheckoutPage = Typed<'CheckoutPage'> & WebPageFields;
/** A checkout page, as [schema.org](https://schema.org/CheckoutPage) has it. */
export const CheckoutPage: EntitySchema<CheckoutPage> = entity('CheckoutPage', webPageFields);

/** A claim, as [schema.org](https://schema.org/Claim) has it. */
export type Claim = Typed<'Claim'> & ClaimFields;
/** A claim, as [schema.org](https://schema.org/Claim) has it. */
export const Claim: EntitySchema<Claim> = entity('Claim', claimFields);

/** A claim review, as [schema.org](https://schema.org/ClaimReview) has it. */
export type ClaimReview = Typed<'ClaimReview'> & ClaimReviewFields;
/** A claim review, as [schema.org](https://schema.org/ClaimReview) has it. */
export const ClaimReview: EntitySchema<ClaimReview> = entity('ClaimReview', claimReviewFields);

/** A clip, as [schema.org](https://schema.org/Clip) has it. */
export type Clip = Typed<'Clip'> & ClipFields;
/** A clip, as [schema.org](https://schema.org/Clip) has it. */
export const Clip: EntitySchema<Clip> = entity('Clip', clipFields);

/** A collection, as [schema.org](https://schema.org/Collection) has it. */
export type Collection = Typed<'Collection'> & CollectionFields;
/** A collection, as [schema.org](https://schema.org/Collection) has it. */
export const Collection: EntitySchema<Collection> = entity('Collection', collectionFields);

/** A collection page, as [schema.org](https://schema.org/CollectionPage) has it. */
export type CollectionPage = Typed<'CollectionPage'> & WebPageFields;
/** A collection page, as [schema.org](https://schema.org/CollectionPage) has it. */
export const CollectionPage: EntitySchema<CollectionPage> = entity('CollectionPage', webPageFields);

/** A comic cover art, as [schema.org](https://schema.org/ComicCoverArt) has it. */
export type ComicCoverArt = Typed<'ComicCoverArt'> & ComicStoryFields & VisualArtworkFields;
/** A comic cover art, as [schema.org](https://schema.org/ComicCoverArt) has it. */
export const ComicCoverArt: EntitySchema<ComicCoverArt> = entity('ComicCoverArt', () => ({
  ...comicStoryFields(),
  ...visualArtworkFields(),
}));

/** A comic issue, as [schema.org](https://schema.org/ComicIssue) has it. */
export type ComicIssue = Typed<'ComicIssue'> & ComicIssueFields;
/** A comic issue, as [schema.org](https://schema.org/ComicIssue) has it. */
export const ComicIssue: EntitySchema<ComicIssue> = entity('ComicIssue', comicIssueFields);

/** A comic series, as [schema.org](https://schema.org/ComicSeries) has it. */
export type ComicSeries = Typed<'ComicSeries'> & CreativeWorkSeriesFields;
/** A comic series, as [schema.org](https://schema.org/ComicSeries) has it. */
export const ComicSeries: EntitySchema<ComicSeries> = entity('ComicSeries', creativeWorkSeriesFields);

/** A comic story, as [schema.org](https://schema.org/ComicStory) has it. */
export type ComicStory = Typed<'ComicStory'> & ComicStoryFields;
/** A comic story, as [schema.org](https://schema.org/ComicStory) has it. */
export const ComicStory: EntitySchema<ComicStory> = entity('ComicStory', comicStoryFields);

/** A comment, as [schema.org](https://schema.org/Comment) has it. */
export type Comment = Typed<'Comment'> & CommentFields;
/** A comment, as [schema.org](https://schema.org/Comment) has it. */
export const Comment: EntitySchema<Comment> = entity('Comment', commentFields);

/** A complete data feed, as [schema.org](https://schema.org/CompleteDataFeed) has it. */
export type CompleteDataFeed = Typed<'CompleteDataFeed'> & DataFeedFields;
/** A complete data feed, as [schema.org](https://schema.org/CompleteDataFeed) has it. */
export const CompleteDataFeed: EntitySchema<CompleteDataFeed> = entity('CompleteDataFeed', dataFeedFields);

/** A contact page, as [schema.org](https://schema.org/ContactPage) has it. */
export type ContactPage = Typed<'ContactPage'> & WebPageFields;
/** A contact page, as [schema.org](https://schema.org/ContactPage) has it. */
export const ContactPage: EntitySchema<ContactPage> = entity('ContactPage', webPageFields);

/** A conversation, as [schema.org](https://schema.org/Conversation) has it. */
export type Conversation = Typed<'Conversation'> & CreativeWorkFields;
/** A conversation, as [schema.org](https://schema.org/Conversation) has it. */
export const Conversation: EntitySchema<Conversation> = entity('Conversation', creativeWorkFields);

/** A correction comment, as [schema.org](https://schema.org/CorrectionComment) has it. */
export type CorrectionComment = Typed<'CorrectionComment'> & CommentFields;
/** A correction comment, as [schema.org](https://schema.org/CorrectionComment) has it. */
export const CorrectionComment: EntitySchema<CorrectionComment> = entity('CorrectionComment', commentFields);

/** A course, as [schema.org](https://schema.org/Course) has it. */
export type Course = Typed<'Course'> & CourseFields;
/** A course, as [schema.org](https://schema.org/Course) has it. */
export const Course: EntitySchema<Course> = entity('Course', courseFields);

/** A cover art, as [schema.org](https://schema.org/CoverArt) has it. */
export type CoverArt = Typed<'CoverArt'> & VisualArtworkFields;
/** A cover art, as [schema.org](https://schema.org/CoverArt) has it. */
export const CoverArt: EntitySchema<CoverArt> = entity('CoverArt', visualArtworkFields);

/** A creative work, as [schema.org](https://schema.org/CreativeWork) has it. */
export type CreativeWork = Typed<'CreativeWork'> & CreativeWorkFields;
/** A creative work, as [schema.org](https://schema.org/CreativeWork) has it. */
export const CreativeWork: EntitySchema<CreativeWork> = entity('CreativeWork', creativeWorkFields);

/** A creative work season, as [schema.org](https://schema.org/CreativeWorkSeason) has it. */
export type CreativeWorkSeason = Typed<'CreativeWorkSeason'> & CreativeWorkSeasonFields;
/** A creative work season, as [schema.org](https://schema.org/CreativeWorkSeason) has it. */
export const CreativeWorkSeason: EntitySchema<CreativeWorkSeason> = entity(
  'CreativeWorkSeason',
  creativeWorkSeasonFields
);

/** A creative work series, as [schema.org](https://schema.org/CreativeWorkSeries) has it. */
export type CreativeWorkSeries = Typed<'CreativeWorkSeries'> & CreativeWorkSeriesFields;
/** A creative work series, as [schema.org](https://schema.org/CreativeWorkSeries) has it. */
export const CreativeWorkSeries: EntitySchema<CreativeWorkSeries> = entity(
  'CreativeWorkSeries',
  creativeWorkSeriesFields
);

/** A credential, as [schema.org](https://schema.org/Credential) has it. */
export type Credential = Typed<'Credential'> & CredentialFields;
/** A credential, as [schema.org](https://schema.org/Credential) has it. */
export const Credential: EntitySchema<Credential> = entity('Credential', credentialFields);

/** A critic review, as [schema.org](https://schema.org/CriticReview) has it. */
export type CriticReview = Typed<'CriticReview'> & ReviewFields;
/** A critic review, as [schema.org](https://schema.org/CriticReview) has it. */
export const CriticReview: EntitySchema<CriticReview> = entity('CriticReview', reviewFields);

/** A data catalog, as [schema.org](https://schema.org/DataCatalog) has it. */
export type DataCatalog = Typed<'DataCatalog'> & DataCatalogFields;
/** A data catalog, as [schema.org](https://schema.org/DataCatalog) has it. */
export const DataCatalog: EntitySchema<DataCatalog> = entity('DataCatalog', dataCatalogFields);

/** A data download, as [schema.org](https://schema.org/DataDownload) has it. */
export type DataDownload = Typed<'DataDownload'> & DataDownloadFields;
/** A data download, as [schema.org](https://schema.org/DataDownload) has it. */
export const DataDownload: EntitySchema<DataDownload> = entity('DataDownload', dataDownloadFields);

/** A data feed, as [schema.org](https://schema.org/DataFeed) has it. */
export type DataFeed = Typed<'DataFeed'> & DataFeedFields;
/** A data feed, as [schema.org](https://schema.org/DataFeed) has it. */
export const DataFeed: EntitySchema<DataFeed> = entity('DataFeed', dataFeedFields);

/** A dataset, as [schema.org](https://schema.org/Dataset) has it. */
export type Dataset = Typed<'Dataset'> & DatasetFields;
/** A dataset, as [schema.org](https://schema.org/Dataset) has it. */
export const Dataset: EntitySchema<Dataset> = entity('Dataset', datasetFields);

/** A declaration of conformity, as [schema.org](https://schema.org/DeclarationOfConformity) has it. */
export type DeclarationOfConformity = Typed<'DeclarationOfConformity'> & CertificationFields;
/** A declaration of conformity, as [schema.org](https://schema.org/DeclarationOfConformity) has it. */
export const DeclarationOfConformity: EntitySchema<DeclarationOfConformity> = entity(
  'DeclarationOfConformity',
  certificationFields
);

/** A defined term set, as [schema.org](https://schema.org/DefinedTermSet) has it. */
export type DefinedTermSet = Typed<'DefinedTermSet'> & DefinedTermSetFields;
/** A defined term set, as [schema.org](https://schema.org/DefinedTermSet) has it. */
export const DefinedTermSet: EntitySchema<DefinedTermSet> = entity('DefinedTermSet', definedTermSetFields);

/** A digital document, as [schema.org](https://schema.org/DigitalDocument) has it. */
export type DigitalDocument = Typed<'DigitalDocument'> & DigitalDocumentFields;
/** A digital document, as [schema.org](https://schema.org/DigitalDocument) has it. */
export const DigitalDocument: EntitySchema<DigitalDocument> = entity(
  'DigitalDocument',
  digitalDocumentFields
);

/** A digital product passport, as [schema.org](https://schema.org/DigitalProductPassport) has it. */
export type DigitalProductPassport = Typed<'DigitalProductPassport'> & CertificationFields;
/** A digital product passport, as [schema.org](https://schema.org/DigitalProductPassport) has it. */
export const DigitalProductPassport: EntitySchema<DigitalProductPassport> = entity(
  'DigitalProductPassport',
  certificationFields
);

/** A discussion forum posting, as [schema.org](https://schema.org/DiscussionForumPosting) has it. */
export type DiscussionForumPosting = Typed<'DiscussionForumPosting'> & SocialMediaPostingFields;
/** A discussion forum posting, as [schema.org](https://schema.org/DiscussionForumPosting) has it. */
export const DiscussionForumPosting: EntitySchema<DiscussionForumPosting> = entity(
  'DiscussionForumPosting',
  socialMediaPostingFields
);

/** A drawing, as [schema.org](https://schema.org/Drawing) has it. */
export type Drawing = Typed<'Drawing'> & CreativeWorkFields;
/** A drawing, as [schema.org](https://schema.org/Drawing) has it. */
export const Drawing: EntitySchema<Drawing> = entity('Drawing', creativeWorkFields);

/** An educational occupational credential, as [schema.org](https://schema.org/EducationalOccupationalCredential) has it. */
export type EducationalOccupationalCredential = Typed<'EducationalOccupationalCredential'> &
  EducationalOccupationalCredentialFields;
/** An educational occupational credential, as [schema.org](https://schema.org/EducationalOccupationalCredential) has it. */
export const EducationalOccupationalCredential: EntitySchema<EducationalOccupationalCredential> = entity(
  'EducationalOccupationalCredential',
  educationalOccupationalCredentialFields
);

/** An email message, as [schema.org](https://schema.org/EmailMessage) has it. */
export type EmailMessage = Typed<'EmailMessage'> & MessageFields;
/** An email message, as [schema.org](https://schema.org/EmailMessage) has it. */
export const EmailMessage: EntitySchema<EmailMessage> = entity('EmailMessage', messageFields);

/** An employer review, as [schema.org](https://schema.org/EmployerReview) has it. */
export type EmployerReview = Typed<'EmployerReview'> & ReviewFields;
/** An employer review, as [schema.org](https://schema.org/EmployerReview) has it. */
export const EmployerReview: EntitySchema<EmployerReview> = entity('EmployerReview', reviewFields);

/** An environmental product declaration, as [schema.org](https://schema.org/EnvironmentalProductDeclaration) has it. */
export type EnvironmentalProductDeclaration = Typed<'EnvironmentalProductDeclaration'> & CertificationFields;
/** An environmental product declaration, as [schema.org](https://schema.org/EnvironmentalProductDeclaration) has it. */
export const EnvironmentalProductDeclaration: EntitySchema<EnvironmentalProductDeclaration> = entity(
  'EnvironmentalProductDeclaration',
  certificationFields
);

/** An episode, as [schema.org](https://schema.org/Episode) has it. */
export type Episode = Typed<'Episode'> & EpisodeFields;
/** An episode, as [schema.org](https://schema.org/Episode) has it. */
export const Episode: EntitySchema<Episode> = entity('Episode', episodeFields);

/** A FAQ page, as [schema.org](https://schema.org/FAQPage) has it. */
export type FAQPage = Typed<'FAQPage'> & WebPageFields;
/** A FAQ page, as [schema.org](https://schema.org/FAQPage) has it. */
export const FAQPage: EntitySchema<FAQPage> = entity('FAQPage', webPageFields);

/** A game, as [schema.org](https://schema.org/Game) has it. */
export type Game = Typed<'Game'> & GameFields;
/** A game, as [schema.org](https://schema.org/Game) has it. */
export const Game: EntitySchema<Game> = entity('Game', gameFields);

/** A guide, as [schema.org](https://schema.org/Guide) has it. */
export type Guide = Typed<'Guide'> & GuideFields;
/** A guide, as [schema.org](https://schema.org/Guide) has it. */
export const Guide: EntitySchema<Guide> = entity('Guide', guideFields);

/** A health topic content, as [schema.org](https://schema.org/HealthTopicContent) has it. */
export type HealthTopicContent = Typed<'HealthTopicContent'> & HealthTopicContentFields;
/** A health topic content, as [schema.org](https://schema.org/HealthTopicContent) has it. */
export const HealthTopicContent: EntitySchema<HealthTopicContent> = entity(
  'HealthTopicContent',
  healthTopicContentFields
);

/** A how to, as [schema.org](https://schema.org/HowTo) has it. */
export type HowTo = Typed<'HowTo'> & HowToFields;
/** A how to, as [schema.org](https://schema.org/HowTo) has it. */
export const HowTo: EntitySchema<HowTo> = entity('HowTo', howToFields);

/** A how to direction, as [schema.org](https://schema.org/HowToDirection) has it. */
export type HowToDirection = Typed<'HowToDirection'> & HowToDirectionFields;
/** A how to direction, as [schema.org](https://schema.org/HowToDirection) has it. */
export const HowToDirection: EntitySchema<HowToDirection> = entity('HowToDirection', howToDirectionFields);

/** A how to section, as [schema.org](https://schema.org/HowToSection) has it. */
export type HowToSection = Typed<'HowToSection'> & CreativeWorkFields & ItemListFields & ListItemFields;
/** A how to section, as [schema.org](https://schema.org/HowToSection) has it. */
export const HowToSection: EntitySchema<HowToSection> = entity('HowToSection', () => ({
  ...creativeWorkFields(),
  ...itemListFields(),
  ...listItemFields(),
}));

/** A how to step, as [schema.org](https://schema.org/HowToStep) has it. */
export type HowToStep = Typed<'HowToStep'> & CreativeWorkFields & ItemListFields & ListItemFields;
/** A how to step, as [schema.org](https://schema.org/HowToStep) has it. */
export const HowToStep: EntitySchema<HowToStep> = entity('HowToStep', () => ({
  ...creativeWorkFields(),
  ...itemListFields(),
  ...listItemFields(),
}));

/** A how to tip, as [schema.org](https://schema.org/HowToTip) has it. */
export type HowToTip = Typed<'HowToTip'> & CreativeWorkFields & ListItemFields;
/** A how to tip, as [schema.org](https://schema.org/HowToTip) has it. */
export const HowToTip: EntitySchema<HowToTip> = entity('HowToTip', () => ({
  ...creativeWorkFields(),
  ...listItemFields(),
}));

/** A hyper toc, as [schema.org](https://schema.org/HyperToc) has it. */
export type HyperToc = Typed<'HyperToc'> & HyperTocFields;
/** A hyper toc, as [schema.org](https://schema.org/HyperToc) has it. */
export const HyperToc: EntitySchema<HyperToc> = entity('HyperToc', hyperTocFields);

/** A hyper toc entry, as [schema.org](https://schema.org/HyperTocEntry) has it. */
export type HyperTocEntry = Typed<'HyperTocEntry'> & HyperTocEntryFields;
/** A hyper toc entry, as [schema.org](https://schema.org/HyperTocEntry) has it. */
export const HyperTocEntry: EntitySchema<HyperTocEntry> = entity('HyperTocEntry', hyperTocEntryFields);

/** An image gallery, as [schema.org](https://schema.org/ImageGallery) has it. */
export type ImageGallery = Typed<'ImageGallery'> & WebPageFields;
/** An image gallery, as [schema.org](https://schema.org/ImageGallery) has it. */
export const ImageGallery: EntitySchema<ImageGallery> = entity('ImageGallery', webPageFields);

/** An image object, as [schema.org](https://schema.org/ImageObject) has it. */
export type ImageObject = Typed<'ImageObject'> & ImageObjectFields;
/** An image object, as [schema.org](https://schema.org/ImageObject) has it. */
export const ImageObject: EntitySchema<ImageObject> = entity('ImageObject', imageObjectFields);

/** An image object snapshot, as [schema.org](https://schema.org/ImageObjectSnapshot) has it. */
export type ImageObjectSnapshot = Typed<'ImageObjectSnapshot'> & ImageObjectFields;
/** An image object snapshot, as [schema.org](https://schema.org/ImageObjectSnapshot) has it. */
export const ImageObjectSnapshot: EntitySchema<ImageObjectSnapshot> = entity(
  'ImageObjectSnapshot',
  imageObjectFields
);

/** An item page, as [schema.org](https://schema.org/ItemPage) has it. */
export type ItemPage = Typed<'ItemPage'> & WebPageFields;
/** An item page, as [schema.org](https://schema.org/ItemPage) has it. */
export const ItemPage: EntitySchema<ItemPage> = entity('ItemPage', webPageFields);

/** A learning resource, as [schema.org](https://schema.org/LearningResource) has it. */
export type LearningResource = Typed<'LearningResource'> & LearningResourceFields;
/** A learning resource, as [schema.org](https://schema.org/LearningResource) has it. */
export const LearningResource: EntitySchema<LearningResource> = entity(
  'LearningResource',
  learningResourceFields
);

/** A legislation, as [schema.org](https://schema.org/Legislation) has it. */
export type Legislation = Typed<'Legislation'> & LegislationFields;
/** A legislation, as [schema.org](https://schema.org/Legislation) has it. */
export const Legislation: EntitySchema<Legislation> = entity('Legislation', legislationFields);

/** A legislation object, as [schema.org](https://schema.org/LegislationObject) has it. */
export type LegislationObject = Typed<'LegislationObject'> & LegislationObjectFields;
/** A legislation object, as [schema.org](https://schema.org/LegislationObject) has it. */
export const LegislationObject: EntitySchema<LegislationObject> = entity(
  'LegislationObject',
  legislationObjectFields
);

/** A live blog posting, as [schema.org](https://schema.org/LiveBlogPosting) has it. */
export type LiveBlogPosting = Typed<'LiveBlogPosting'> & LiveBlogPostingFields;
/** A live blog posting, as [schema.org](https://schema.org/LiveBlogPosting) has it. */
export const LiveBlogPosting: EntitySchema<LiveBlogPosting> = entity(
  'LiveBlogPosting',
  liveBlogPostingFields
);

/** A manuscript, as [schema.org](https://schema.org/Manuscript) has it. */
export type Manuscript = Typed<'Manuscript'> & CreativeWorkFields;
/** A manuscript, as [schema.org](https://schema.org/Manuscript) has it. */
export const Manuscript: EntitySchema<Manuscript> = entity('Manuscript', creativeWorkFields);

/** A map, as [schema.org](https://schema.org/Map) has it. */
export type Map = Typed<'Map'> & MapFields;
/** A map, as [schema.org](https://schema.org/Map) has it. */
export const Map: EntitySchema<Map> = entity('Map', mapFields);

/** A math solver, as [schema.org](https://schema.org/MathSolver) has it. */
export type MathSolver = Typed<'MathSolver'> & MathSolverFields;
/** A math solver, as [schema.org](https://schema.org/MathSolver) has it. */
export const MathSolver: EntitySchema<MathSolver> = entity('MathSolver', mathSolverFields);

/** A media gallery, as [schema.org](https://schema.org/MediaGallery) has it. */
export type MediaGallery = Typed<'MediaGallery'> & WebPageFields;
/** A media gallery, as [schema.org](https://schema.org/MediaGallery) has it. */
export const MediaGallery: EntitySchema<MediaGallery> = entity('MediaGallery', webPageFields);

/** A media object, as [schema.org](https://schema.org/MediaObject) has it. */
export type MediaObject = Typed<'MediaObject'> & MediaObjectFields;
/** A media object, as [schema.org](https://schema.org/MediaObject) has it. */
export const MediaObject: EntitySchema<MediaObject> = entity('MediaObject', mediaObjectFields);

/** A media review, as [schema.org](https://schema.org/MediaReview) has it. */
export type MediaReview = Typed<'MediaReview'> & MediaReviewFields;
/** A media review, as [schema.org](https://schema.org/MediaReview) has it. */
export const MediaReview: EntitySchema<MediaReview> = entity('MediaReview', mediaReviewFields);

/** A media review item, as [schema.org](https://schema.org/MediaReviewItem) has it. */
export type MediaReviewItem = Typed<'MediaReviewItem'> & MediaReviewItemFields;
/** A media review item, as [schema.org](https://schema.org/MediaReviewItem) has it. */
export const MediaReviewItem: EntitySchema<MediaReviewItem> = entity(
  'MediaReviewItem',
  mediaReviewItemFields
);

/** A menu, as [schema.org](https://schema.org/Menu) has it. */
export type Menu = Typed<'Menu'> & MenuFields;
/** A menu, as [schema.org](https://schema.org/Menu) has it. */
export const Menu: EntitySchema<Menu> = entity('Menu', menuFields);

/** A menu section, as [schema.org](https://schema.org/MenuSection) has it. */
export type MenuSection = Typed<'MenuSection'> & MenuSectionFields;
/** A menu section, as [schema.org](https://schema.org/MenuSection) has it. */
export const MenuSection: EntitySchema<MenuSection> = entity('MenuSection', menuSectionFields);

/** A message, as [schema.org](https://schema.org/Message) has it. */
export type Message = Typed<'Message'> & MessageFields;
/** A message, as [schema.org](https://schema.org/Message) has it. */
export const Message: EntitySchema<Message> = entity('Message', messageFields);

/** A mobile application, as [schema.org](https://schema.org/MobileApplication) has it. */
export type MobileApplication = Typed<'MobileApplication'> & MobileApplicationFields;
/** A mobile application, as [schema.org](https://schema.org/MobileApplication) has it. */
export const MobileApplication: EntitySchema<MobileApplication> = entity(
  'MobileApplication',
  mobileApplicationFields
);

/** A movie, as [schema.org](https://schema.org/Movie) has it. */
export type Movie = Typed<'Movie'> & MovieFields;
/** A movie, as [schema.org](https://schema.org/Movie) has it. */
export const Movie: EntitySchema<Movie> = entity('Movie', movieFields);

/** A movie clip, as [schema.org](https://schema.org/MovieClip) has it. */
export type MovieClip = Typed<'MovieClip'> & ClipFields;
/** A movie clip, as [schema.org](https://schema.org/MovieClip) has it. */
export const MovieClip: EntitySchema<MovieClip> = entity('MovieClip', clipFields);

/** A movie series, as [schema.org](https://schema.org/MovieSeries) has it. */
export type MovieSeries = Typed<'MovieSeries'> & MovieSeriesFields;
/** A movie series, as [schema.org](https://schema.org/MovieSeries) has it. */
export const MovieSeries: EntitySchema<MovieSeries> = entity('MovieSeries', movieSeriesFields);

/** A music album, as [schema.org](https://schema.org/MusicAlbum) has it. */
export type MusicAlbum = Typed<'MusicAlbum'> & MusicAlbumFields;
/** A music album, as [schema.org](https://schema.org/MusicAlbum) has it. */
export const MusicAlbum: EntitySchema<MusicAlbum> = entity('MusicAlbum', musicAlbumFields);

/** A music composition, as [schema.org](https://schema.org/MusicComposition) has it. */
export type MusicComposition = Typed<'MusicComposition'> & MusicCompositionFields;
/** A music composition, as [schema.org](https://schema.org/MusicComposition) has it. */
export const MusicComposition: EntitySchema<MusicComposition> = entity(
  'MusicComposition',
  musicCompositionFields
);

/** A music playlist, as [schema.org](https://schema.org/MusicPlaylist) has it. */
export type MusicPlaylist = Typed<'MusicPlaylist'> & MusicPlaylistFields;
/** A music playlist, as [schema.org](https://schema.org/MusicPlaylist) has it. */
export const MusicPlaylist: EntitySchema<MusicPlaylist> = entity('MusicPlaylist', musicPlaylistFields);

/** A music recording, as [schema.org](https://schema.org/MusicRecording) has it. */
export type MusicRecording = Typed<'MusicRecording'> & MusicRecordingFields;
/** A music recording, as [schema.org](https://schema.org/MusicRecording) has it. */
export const MusicRecording: EntitySchema<MusicRecording> = entity('MusicRecording', musicRecordingFields);

/** A music release, as [schema.org](https://schema.org/MusicRelease) has it. */
export type MusicRelease = Typed<'MusicRelease'> & MusicReleaseFields;
/** A music release, as [schema.org](https://schema.org/MusicRelease) has it. */
export const MusicRelease: EntitySchema<MusicRelease> = entity('MusicRelease', musicReleaseFields);

/** A music video object, as [schema.org](https://schema.org/MusicVideoObject) has it. */
export type MusicVideoObject = Typed<'MusicVideoObject'> & MediaObjectFields;
/** A music video object, as [schema.org](https://schema.org/MusicVideoObject) has it. */
export const MusicVideoObject: EntitySchema<MusicVideoObject> = entity('MusicVideoObject', mediaObjectFields);

/** A news article, as [schema.org](https://schema.org/NewsArticle) has it. */
export type NewsArticle = Typed<'NewsArticle'> & NewsArticleFields;
/** A news article, as [schema.org](https://schema.org/NewsArticle) has it. */
export const NewsArticle: EntitySchema<NewsArticle> = entity('NewsArticle', newsArticleFields);

/** A newspaper, as [schema.org](https://schema.org/Newspaper) has it. */
export type Newspaper = Typed<'Newspaper'> & CreativeWorkSeriesFields;
/** A newspaper, as [schema.org](https://schema.org/Newspaper) has it. */
export const Newspaper: EntitySchema<Newspaper> = entity('Newspaper', creativeWorkSeriesFields);

/** A note digital document, as [schema.org](https://schema.org/NoteDigitalDocument) has it. */
export type NoteDigitalDocument = Typed<'NoteDigitalDocument'> & DigitalDocumentFields;
/** A note digital document, as [schema.org](https://schema.org/NoteDigitalDocument) has it. */
export const NoteDigitalDocument: EntitySchema<NoteDigitalDocument> = entity(
  'NoteDigitalDocument',
  digitalDocumentFields
);

/** An operating system, as [schema.org](https://schema.org/OperatingSystem) has it. */
export type OperatingSystem = Typed<'OperatingSystem'> & SoftwareApplicationFields;
/** An operating system, as [schema.org](https://schema.org/OperatingSystem) has it. */
export const OperatingSystem: EntitySchema<OperatingSystem> = entity(
  'OperatingSystem',
  softwareApplicationFields
);

/** An opinion news article, as [schema.org](https://schema.org/OpinionNewsArticle) has it. */
export type OpinionNewsArticle = Typed<'OpinionNewsArticle'> & NewsArticleFields;
/** An opinion news article, as [schema.org](https://schema.org/OpinionNewsArticle) has it. */
export const OpinionNewsArticle: EntitySchema<OpinionNewsArticle> = entity(
  'OpinionNewsArticle',
  newsArticleFields
);

/** A painting, as [schema.org](https://schema.org/Painting) has it. */
export type Painting = Typed<'Painting'> & CreativeWorkFields;
/** A painting, as [schema.org](https://schema.org/Painting) has it. */
export const Painting: EntitySchema<Painting> = entity('Painting', creativeWorkFields);

/** A periodical, as [schema.org](https://schema.org/Periodical) has it. */
export type Periodical = Typed<'Periodical'> & CreativeWorkSeriesFields;
/** A periodical, as [schema.org](https://schema.org/Periodical) has it. */
export const Periodical: EntitySchema<Periodical> = entity('Periodical', creativeWorkSeriesFields);

/** A photograph, as [schema.org](https://schema.org/Photograph) has it. */
export type Photograph = Typed<'Photograph'> & CreativeWorkFields;
/** A photograph, as [schema.org](https://schema.org/Photograph) has it. */
export const Photograph: EntitySchema<Photograph> = entity('Photograph', creativeWorkFields);

/** A play, as [schema.org](https://schema.org/Play) has it. */
export type Play = Typed<'Play'> & CreativeWorkFields;
/** A play, as [schema.org](https://schema.org/Play) has it. */
export const Play: EntitySchema<Play> = entity('Play', creativeWorkFields);

/** A podcast episode, as [schema.org](https://schema.org/PodcastEpisode) has it. */
export type PodcastEpisode = Typed<'PodcastEpisode'> & EpisodeFields;
/** A podcast episode, as [schema.org](https://schema.org/PodcastEpisode) has it. */
export const PodcastEpisode: EntitySchema<PodcastEpisode> = entity('PodcastEpisode', episodeFields);

/** A podcast season, as [schema.org](https://schema.org/PodcastSeason) has it. */
export type PodcastSeason = Typed<'PodcastSeason'> & CreativeWorkSeasonFields;
/** A podcast season, as [schema.org](https://schema.org/PodcastSeason) has it. */
export const PodcastSeason: EntitySchema<PodcastSeason> = entity('PodcastSeason', creativeWorkSeasonFields);

/** A podcast series, as [schema.org](https://schema.org/PodcastSeries) has it. */
export type PodcastSeries = Typed<'PodcastSeries'> & PodcastSeriesFields;
/** A podcast series, as [schema.org](https://schema.org/PodcastSeries) has it. */
export const PodcastSeries: EntitySchema<PodcastSeries> = entity('PodcastSeries', podcastSeriesFields);

/** A poster, as [schema.org](https://schema.org/Poster) has it. */
export type Poster = Typed<'Poster'> & CreativeWorkFields;
/** A poster, as [schema.org](https://schema.org/Poster) has it. */
export const Poster: EntitySchema<Poster> = entity('Poster', creativeWorkFields);

/** A presentation digital document, as [schema.org](https://schema.org/PresentationDigitalDocument) has it. */
export type PresentationDigitalDocument = Typed<'PresentationDigitalDocument'> & DigitalDocumentFields;
/** A presentation digital document, as [schema.org](https://schema.org/PresentationDigitalDocument) has it. */
export const PresentationDigitalDocument: EntitySchema<PresentationDigitalDocument> = entity(
  'PresentationDigitalDocument',
  digitalDocumentFields
);

/** A profile page, as [schema.org](https://schema.org/ProfilePage) has it. */
export type ProfilePage = Typed<'ProfilePage'> & WebPageFields;
/** A profile page, as [schema.org](https://schema.org/ProfilePage) has it. */
export const ProfilePage: EntitySchema<ProfilePage> = entity('ProfilePage', webPageFields);

/** A publication issue, as [schema.org](https://schema.org/PublicationIssue) has it. */
export type PublicationIssue = Typed<'PublicationIssue'> & PublicationIssueFields;
/** A publication issue, as [schema.org](https://schema.org/PublicationIssue) has it. */
export const PublicationIssue: EntitySchema<PublicationIssue> = entity(
  'PublicationIssue',
  publicationIssueFields
);

/** A publication volume, as [schema.org](https://schema.org/PublicationVolume) has it. */
export type PublicationVolume = Typed<'PublicationVolume'> & PublicationVolumeFields;
/** A publication volume, as [schema.org](https://schema.org/PublicationVolume) has it. */
export const PublicationVolume: EntitySchema<PublicationVolume> = entity(
  'PublicationVolume',
  publicationVolumeFields
);

/** A QA page, as [schema.org](https://schema.org/QAPage) has it. */
export type QAPage = Typed<'QAPage'> & WebPageFields;
/** A QA page, as [schema.org](https://schema.org/QAPage) has it. */
export const QAPage: EntitySchema<QAPage> = entity('QAPage', webPageFields);

/** A question, as [schema.org](https://schema.org/Question) has it. */
export type Question = Typed<'Question'> & QuestionFields;
/** A question, as [schema.org](https://schema.org/Question) has it. */
export const Question: EntitySchema<Question> = entity('Question', questionFields);

/** A quiz, as [schema.org](https://schema.org/Quiz) has it. */
export type Quiz = Typed<'Quiz'> & LearningResourceFields;
/** A quiz, as [schema.org](https://schema.org/Quiz) has it. */
export const Quiz: EntitySchema<Quiz> = entity('Quiz', learningResourceFields);

/** A quotation, as [schema.org](https://schema.org/Quotation) has it. */
export type Quotation = Typed<'Quotation'> & QuotationFields;
/** A quotation, as [schema.org](https://schema.org/Quotation) has it. */
export const Quotation: EntitySchema<Quotation> = entity('Quotation', quotationFields);

/** A radio clip, as [schema.org](https://schema.org/RadioClip) has it. */
export type RadioClip = Typed<'RadioClip'> & ClipFields;
/** A radio clip, as [schema.org](https://schema.org/RadioClip) has it. */
export const RadioClip: EntitySchema<RadioClip> = entity('RadioClip', clipFields);

/** A radio episode, as [schema.org](https://schema.org/RadioEpisode) has it. */
export type RadioEpisode = Typed<'RadioEpisode'> & EpisodeFields;
/** A radio episode, as [schema.org](https://schema.org/RadioEpisode) has it. */
export const RadioEpisode: EntitySchema<RadioEpisode> = entity('RadioEpisode', episodeFields);

/** A radio season, as [schema.org](https://schema.org/RadioSeason) has it. */
export type RadioSeason = Typed<'RadioSeason'> & CreativeWorkSeasonFields;
/** A radio season, as [schema.org](https://schema.org/RadioSeason) has it. */
export const RadioSeason: EntitySchema<RadioSeason> = entity('RadioSeason', creativeWorkSeasonFields);

/** A radio series, as [schema.org](https://schema.org/RadioSeries) has it. */
export type RadioSeries = Typed<'RadioSeries'> & RadioSeriesFields;
/** A radio series, as [schema.org](https://schema.org/RadioSeries) has it. */
export const RadioSeries: EntitySchema<RadioSeries> = entity('RadioSeries', radioSeriesFields);

/** A real estate listing, as [schema.org](https://schema.org/RealEstateListing) has it. */
export type RealEstateListing = Typed<'RealEstateListing'> & RealEstateListingFields;
/** A real estate listing, as [schema.org](https://schema.org/RealEstateListing) has it. */
export const RealEstateListing: EntitySchema<RealEstateListing> = entity(
  'RealEstateListing',
  realEstateListingFields
);

/** A recipe, as [schema.org](https://schema.org/Recipe) has it. */
export type Recipe = Typed<'Recipe'> & RecipeFields;
/** A recipe, as [schema.org](https://schema.org/Recipe) has it. */
export const Recipe: EntitySchema<Recipe> = entity('Recipe', recipeFields);

/** A recommendation, as [schema.org](https://schema.org/Recommendation) has it. */
export type Recommendation = Typed<'Recommendation'> & RecommendationFields;
/** A recommendation, as [schema.org](https://schema.org/Recommendation) has it. */
export const Recommendation: EntitySchema<Recommendation> = entity('Recommendation', recommendationFields);

/** A report, as [schema.org](https://schema.org/Report) has it. */
export type Report = Typed<'Report'> & ReportFields;
/** A report, as [schema.org](https://schema.org/Report) has it. */
export const Report: EntitySchema<Report> = entity('Report', reportFields);

/** A reportage news article, as [schema.org](https://schema.org/ReportageNewsArticle) has it. */
export type ReportageNewsArticle = Typed<'ReportageNewsArticle'> & NewsArticleFields;
/** A reportage news article, as [schema.org](https://schema.org/ReportageNewsArticle) has it. */
export const ReportageNewsArticle: EntitySchema<ReportageNewsArticle> = entity(
  'ReportageNewsArticle',
  newsArticleFields
);

/** A review, as [schema.org](https://schema.org/Review) has it. */
export type Review = Typed<'Review'> & ReviewFields;
/** A review, as [schema.org](https://schema.org/Review) has it. */
export const Review: EntitySchema<Review> = entity('Review', reviewFields);

/** A review news article, as [schema.org](https://schema.org/ReviewNewsArticle) has it. */
export type ReviewNewsArticle = Typed<'ReviewNewsArticle'> & ReviewFields & NewsArticleFields;
/** A review news article, as [schema.org](https://schema.org/ReviewNewsArticle) has it. */
export const ReviewNewsArticle: EntitySchema<ReviewNewsArticle> = entity('ReviewNewsArticle', () => ({
  ...reviewFields(),
  ...newsArticleFields(),
}));

/** A runtime platform, as [schema.org](https://schema.org/RuntimePlatform) has it. */
export type RuntimePlatform = Typed<'RuntimePlatform'> & SoftwareApplicationFields;
/** A runtime platform, as [schema.org](https://schema.org/RuntimePlatform) has it. */
export const RuntimePlatform: EntitySchema<RuntimePlatform> = entity(
  'RuntimePlatform',
  softwareApplicationFields
);

/** A satirical article, as [schema.org](https://schema.org/SatiricalArticle) has it. */
export type SatiricalArticle = Typed<'SatiricalArticle'> & ArticleFields;
/** A satirical article, as [schema.org](https://schema.org/SatiricalArticle) has it. */
export const SatiricalArticle: EntitySchema<SatiricalArticle> = entity('SatiricalArticle', articleFields);

/** A scholarly article, as [schema.org](https://schema.org/ScholarlyArticle) has it. */
export type ScholarlyArticle = Typed<'ScholarlyArticle'> & ArticleFields;
/** A scholarly article, as [schema.org](https://schema.org/ScholarlyArticle) has it. */
export const ScholarlyArticle: EntitySchema<ScholarlyArticle> = entity('ScholarlyArticle', articleFields);

/** A sculpture, as [schema.org](https://schema.org/Sculpture) has it. */
export type Sculpture = Typed<'Sculpture'> & CreativeWorkFields;
/** A sculpture, as [schema.org](https://schema.org/Sculpture) has it. */
export const Sculpture: EntitySchema<Sculpture> = entity('Sculpture', creativeWorkFields);

/** A search results page, as [schema.org](https://schema.org/SearchResultsPage) has it. */
export type SearchResultsPage = Typed<'SearchResultsPage'> & WebPageFields;
/** A search results page, as [schema.org](https://schema.org/SearchResultsPage) has it. */
export const SearchResultsPage: EntitySchema<SearchResultsPage> = entity('SearchResultsPage', webPageFields);

/** A sequential art, as [schema.org](https://schema.org/SequentialArt) has it. */
export type SequentialArt = Typed<'SequentialArt'> & BookFields & VisualArtworkFields;
/** A sequential art, as [schema.org](https://schema.org/SequentialArt) has it. */
export const SequentialArt: EntitySchema<SequentialArt> = entity('SequentialArt', () => ({
  ...bookFields(),
  ...visualArtworkFields(),
}));

/** A sheet music, as [schema.org](https://schema.org/SheetMusic) has it. */
export type SheetMusic = Typed<'SheetMusic'> & CreativeWorkFields;
/** A sheet music, as [schema.org](https://schema.org/SheetMusic) has it. */
export const SheetMusic: EntitySchema<SheetMusic> = entity('SheetMusic', creativeWorkFields);

/** A short story, as [schema.org](https://schema.org/ShortStory) has it. */
export type ShortStory = Typed<'ShortStory'> & CreativeWorkFields;
/** A short story, as [schema.org](https://schema.org/ShortStory) has it. */
export const ShortStory: EntitySchema<ShortStory> = entity('ShortStory', creativeWorkFields);

/** A site navigation element, as [schema.org](https://schema.org/SiteNavigationElement) has it. */
export type SiteNavigationElement = Typed<'SiteNavigationElement'> & WebPageElementFields;
/** A site navigation element, as [schema.org](https://schema.org/SiteNavigationElement) has it. */
export const SiteNavigationElement: EntitySchema<SiteNavigationElement> = entity(
  'SiteNavigationElement',
  webPageElementFields
);

/** A social media posting, as [schema.org](https://schema.org/SocialMediaPosting) has it. */
export type SocialMediaPosting = Typed<'SocialMediaPosting'> & SocialMediaPostingFields;
/** A social media posting, as [schema.org](https://schema.org/SocialMediaPosting) has it. */
export const SocialMediaPosting: EntitySchema<SocialMediaPosting> = entity(
  'SocialMediaPosting',
  socialMediaPostingFields
);

/** A software application, as [schema.org](https://schema.org/SoftwareApplication) has it. */
export type SoftwareApplication = Typed<'SoftwareApplication'> & SoftwareApplicationFields;
/** A software application, as [schema.org](https://schema.org/SoftwareApplication) has it. */
export const SoftwareApplication: EntitySchema<SoftwareApplication> = entity(
  'SoftwareApplication',
  softwareApplicationFields
);

/** A software source code, as [schema.org](https://schema.org/SoftwareSourceCode) has it. */
export type SoftwareSourceCode = Typed<'SoftwareSourceCode'> & SoftwareSourceCodeFields;
/** A software source code, as [schema.org](https://schema.org/SoftwareSourceCode) has it. */
export const SoftwareSourceCode: EntitySchema<SoftwareSourceCode> = entity(
  'SoftwareSourceCode',
  softwareSourceCodeFields
);

/** A special announcement, as [schema.org](https://schema.org/SpecialAnnouncement) has it. */
export type SpecialAnnouncement = Typed<'SpecialAnnouncement'> & SpecialAnnouncementFields;
/** A special announcement, as [schema.org](https://schema.org/SpecialAnnouncement) has it. */
export const SpecialAnnouncement: EntitySchema<SpecialAnnouncement> = entity(
  'SpecialAnnouncement',
  specialAnnouncementFields
);

/** A spreadsheet digital document, as [schema.org](https://schema.org/SpreadsheetDigitalDocument) has it. */
export type SpreadsheetDigitalDocument = Typed<'SpreadsheetDigitalDocument'> & DigitalDocumentFields;
/** A spreadsheet digital document, as [schema.org](https://schema.org/SpreadsheetDigitalDocument) has it. */
export const SpreadsheetDigitalDocument: EntitySchema<SpreadsheetDigitalDocument> = entity(
  'SpreadsheetDigitalDocument',
  digitalDocumentFields
);

/** A statement, as [schema.org](https://schema.org/Statement) has it. */
export type Statement = Typed<'Statement'> & CreativeWorkFields;
/** A statement, as [schema.org](https://schema.org/Statement) has it. */
export const Statement: EntitySchema<Statement> = entity('Statement', creativeWorkFields);

/** A syllabus, as [schema.org](https://schema.org/Syllabus) has it. */
export type Syllabus = Typed<'Syllabus'> & LearningResourceFields;
/** A syllabus, as [schema.org](https://schema.org/Syllabus) has it. */
export const Syllabus: EntitySchema<Syllabus> = entity('Syllabus', learningResourceFields);

/** A TV clip, as [schema.org](https://schema.org/TVClip) has it. */
export type TVClip = Typed<'TVClip'> & ClipFields;
/** A TV clip, as [schema.org](https://schema.org/TVClip) has it. */
export const TVClip: EntitySchema<TVClip> = entity('TVClip', clipFields);

/** A TV episode, as [schema.org](https://schema.org/TVEpisode) has it. */
export type TVEpisode = Typed<'TVEpisode'> & TVEpisodeFields;
/** A TV episode, as [schema.org](https://schema.org/TVEpisode) has it. */
export const TVEpisode: EntitySchema<TVEpisode> = entity('TVEpisode', tVEpisodeFields);

/** A TV season, as [schema.org](https://schema.org/TVSeason) has it. */
export type TVSeason = Typed<'TVSeason'> & TVSeasonFields;
/** A TV season, as [schema.org](https://schema.org/TVSeason) has it. */
export const TVSeason: EntitySchema<TVSeason> = entity('TVSeason', tVSeasonFields);

/** A TV series, as [schema.org](https://schema.org/TVSeries) has it. */
export type TVSeries = Typed<'TVSeries'> & TVSeriesFields;
/** A TV series, as [schema.org](https://schema.org/TVSeries) has it. */
export const TVSeries: EntitySchema<TVSeries> = entity('TVSeries', tVSeriesFields);

/** A table, as [schema.org](https://schema.org/Table) has it. */
export type Table = Typed<'Table'> & WebPageElementFields;
/** A table, as [schema.org](https://schema.org/Table) has it. */
export const Table: EntitySchema<Table> = entity('Table', webPageElementFields);

/** A tech article, as [schema.org](https://schema.org/TechArticle) has it. */
export type TechArticle = Typed<'TechArticle'> & TechArticleFields;
/** A tech article, as [schema.org](https://schema.org/TechArticle) has it. */
export const TechArticle: EntitySchema<TechArticle> = entity('TechArticle', techArticleFields);

/** A text digital document, as [schema.org](https://schema.org/TextDigitalDocument) has it. */
export type TextDigitalDocument = Typed<'TextDigitalDocument'> & DigitalDocumentFields;
/** A text digital document, as [schema.org](https://schema.org/TextDigitalDocument) has it. */
export const TextDigitalDocument: EntitySchema<TextDigitalDocument> = entity(
  'TextDigitalDocument',
  digitalDocumentFields
);

/** A text object, as [schema.org](https://schema.org/TextObject) has it. */
export type TextObject = Typed<'TextObject'> & MediaObjectFields;
/** A text object, as [schema.org](https://schema.org/TextObject) has it. */
export const TextObject: EntitySchema<TextObject> = entity('TextObject', mediaObjectFields);

/** A thesis, as [schema.org](https://schema.org/Thesis) has it. */
export type Thesis = Typed<'Thesis'> & ThesisFields;
/** A thesis, as [schema.org](https://schema.org/Thesis) has it. */
export const Thesis: EntitySchema<Thesis> = entity('Thesis', thesisFields);

/** A user review, as [schema.org](https://schema.org/UserReview) has it. */
export type UserReview = Typed<'UserReview'> & ReviewFields;
/** A user review, as [schema.org](https://schema.org/UserReview) has it. */
export const UserReview: EntitySchema<UserReview> = entity('UserReview', reviewFields);

/** A video gallery, as [schema.org](https://schema.org/VideoGallery) has it. */
export type VideoGallery = Typed<'VideoGallery'> & WebPageFields;
/** A video gallery, as [schema.org](https://schema.org/VideoGallery) has it. */
export const VideoGallery: EntitySchema<VideoGallery> = entity('VideoGallery', webPageFields);

/** A video game, as [schema.org](https://schema.org/VideoGame) has it. */
export type VideoGame = Typed<'VideoGame'> & VideoGameFields;
/** A video game, as [schema.org](https://schema.org/VideoGame) has it. */
export const VideoGame: EntitySchema<VideoGame> = entity('VideoGame', videoGameFields);

/** A video game clip, as [schema.org](https://schema.org/VideoGameClip) has it. */
export type VideoGameClip = Typed<'VideoGameClip'> & ClipFields;
/** A video game clip, as [schema.org](https://schema.org/VideoGameClip) has it. */
export const VideoGameClip: EntitySchema<VideoGameClip> = entity('VideoGameClip', clipFields);

/** A video game series, as [schema.org](https://schema.org/VideoGameSeries) has it. */
export type VideoGameSeries = Typed<'VideoGameSeries'> & VideoGameSeriesFields;
/** A video game series, as [schema.org](https://schema.org/VideoGameSeries) has it. */
export const VideoGameSeries: EntitySchema<VideoGameSeries> = entity(
  'VideoGameSeries',
  videoGameSeriesFields
);

/** A video object, as [schema.org](https://schema.org/VideoObject) has it. */
export type VideoObject = Typed<'VideoObject'> & VideoObjectFields;
/** A video object, as [schema.org](https://schema.org/VideoObject) has it. */
export const VideoObject: EntitySchema<VideoObject> = entity('VideoObject', videoObjectFields);

/** A video object snapshot, as [schema.org](https://schema.org/VideoObjectSnapshot) has it. */
export type VideoObjectSnapshot = Typed<'VideoObjectSnapshot'> & VideoObjectFields;
/** A video object snapshot, as [schema.org](https://schema.org/VideoObjectSnapshot) has it. */
export const VideoObjectSnapshot: EntitySchema<VideoObjectSnapshot> = entity(
  'VideoObjectSnapshot',
  videoObjectFields
);

/** A visual artwork, as [schema.org](https://schema.org/VisualArtwork) has it. */
export type VisualArtwork = Typed<'VisualArtwork'> & VisualArtworkFields;
/** A visual artwork, as [schema.org](https://schema.org/VisualArtwork) has it. */
export const VisualArtwork: EntitySchema<VisualArtwork> = entity('VisualArtwork', visualArtworkFields);

/** A WP ad block, as [schema.org](https://schema.org/WPAdBlock) has it. */
export type WPAdBlock = Typed<'WPAdBlock'> & WebPageElementFields;
/** A WP ad block, as [schema.org](https://schema.org/WPAdBlock) has it. */
export const WPAdBlock: EntitySchema<WPAdBlock> = entity('WPAdBlock', webPageElementFields);

/** A WP footer, as [schema.org](https://schema.org/WPFooter) has it. */
export type WPFooter = Typed<'WPFooter'> & WebPageElementFields;
/** A WP footer, as [schema.org](https://schema.org/WPFooter) has it. */
export const WPFooter: EntitySchema<WPFooter> = entity('WPFooter', webPageElementFields);

/** A WP header, as [schema.org](https://schema.org/WPHeader) has it. */
export type WPHeader = Typed<'WPHeader'> & WebPageElementFields;
/** A WP header, as [schema.org](https://schema.org/WPHeader) has it. */
export const WPHeader: EntitySchema<WPHeader> = entity('WPHeader', webPageElementFields);

/** A WP side bar, as [schema.org](https://schema.org/WPSideBar) has it. */
export type WPSideBar = Typed<'WPSideBar'> & WebPageElementFields;
/** A WP side bar, as [schema.org](https://schema.org/WPSideBar) has it. */
export const WPSideBar: EntitySchema<WPSideBar> = entity('WPSideBar', webPageElementFields);

/** A web application, as [schema.org](https://schema.org/WebApplication) has it. */
export type WebApplication = Typed<'WebApplication'> & WebApplicationFields;
/** A web application, as [schema.org](https://schema.org/WebApplication) has it. */
export const WebApplication: EntitySchema<WebApplication> = entity('WebApplication', webApplicationFields);

/** A web content, as [schema.org](https://schema.org/WebContent) has it. */
export type WebContent = Typed<'WebContent'> & CreativeWorkFields;
/** A web content, as [schema.org](https://schema.org/WebContent) has it. */
export const WebContent: EntitySchema<WebContent> = entity('WebContent', creativeWorkFields);

/** A web page, as [schema.org](https://schema.org/WebPage) has it. */
export type WebPage = Typed<'WebPage'> & WebPageFields;
/** A web page, as [schema.org](https://schema.org/WebPage) has it. */
export const WebPage: EntitySchema<WebPage> = entity('WebPage', webPageFields);

/** A web page element, as [schema.org](https://schema.org/WebPageElement) has it. */
export type WebPageElement = Typed<'WebPageElement'> & WebPageElementFields;
/** A web page element, as [schema.org](https://schema.org/WebPageElement) has it. */
export const WebPageElement: EntitySchema<WebPageElement> = entity('WebPageElement', webPageElementFields);

/** A web site, as [schema.org](https://schema.org/WebSite) has it. */
export type WebSite = Typed<'WebSite'> & WebSiteFields;
/** A web site, as [schema.org](https://schema.org/WebSite) has it. */
export const WebSite: EntitySchema<WebSite> = entity('WebSite', webSiteFields);
