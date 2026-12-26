// Written by scripts/generate-schema-org.ts from schema.org 30.1. Edit the script, not this file.

import { entity } from '../entity';
import type { EntitySchema, Typed } from '../entity';
import {
  actionFields,
  askActionFields,
  authorizeActionFields,
  borrowActionFields,
  buyActionFields,
  chooseActionFields,
  commentActionFields,
  communicateActionFields,
  consumeActionFields,
  cookActionFields,
  donateActionFields,
  endorseActionFields,
  exerciseActionFields,
  followActionFields,
  giveActionFields,
  informActionFields,
  insertActionFields,
  inviteActionFields,
  joinActionFields,
  leaveActionFields,
  lendActionFields,
  loseActionFields,
  moneyTransferFields,
  moveActionFields,
  orderActionFields,
  payActionFields,
  performActionFields,
  planActionFields,
  playActionFields,
  playGameActionFields,
  receiveActionFields,
  rentActionFields,
  replaceActionFields,
  replyActionFields,
  returnActionFields,
  reviewActionFields,
  rsvpActionFields,
  searchActionFields,
  seekToActionFields,
  sellActionFields,
  sendActionFields,
  solveMathActionFields,
  tipActionFields,
  trackActionFields,
  tradeActionFields,
  transferActionFields,
  travelActionFields,
  updateActionFields,
  voteActionFields,
  winActionFields,
  writeActionFields,
} from './fields';
import type {
  ActionFields,
  AskActionFields,
  AuthorizeActionFields,
  BorrowActionFields,
  BuyActionFields,
  ChooseActionFields,
  CommentActionFields,
  CommunicateActionFields,
  ConsumeActionFields,
  CookActionFields,
  DonateActionFields,
  EndorseActionFields,
  ExerciseActionFields,
  FollowActionFields,
  GiveActionFields,
  InformActionFields,
  InsertActionFields,
  InviteActionFields,
  JoinActionFields,
  LeaveActionFields,
  LendActionFields,
  LoseActionFields,
  MoneyTransferFields,
  MoveActionFields,
  OrderActionFields,
  PayActionFields,
  PerformActionFields,
  PlanActionFields,
  PlayActionFields,
  PlayGameActionFields,
  ReceiveActionFields,
  RentActionFields,
  ReplaceActionFields,
  ReplyActionFields,
  ReturnActionFields,
  ReviewActionFields,
  RsvpActionFields,
  SearchActionFields,
  SeekToActionFields,
  SellActionFields,
  SendActionFields,
  SolveMathActionFields,
  TipActionFields,
  TrackActionFields,
  TradeActionFields,
  TransferActionFields,
  TravelActionFields,
  UpdateActionFields,
  VoteActionFields,
  WinActionFields,
  WriteActionFields,
} from './fields';

/** An accept action, as [schema.org](https://schema.org/AcceptAction) has it. */
export type AcceptAction = Typed<'AcceptAction'> & ActionFields;
/** An accept action, as [schema.org](https://schema.org/AcceptAction) has it. */
export const AcceptAction: EntitySchema<AcceptAction> = entity('AcceptAction', actionFields);

/** An achieve action, as [schema.org](https://schema.org/AchieveAction) has it. */
export type AchieveAction = Typed<'AchieveAction'> & ActionFields;
/** An achieve action, as [schema.org](https://schema.org/AchieveAction) has it. */
export const AchieveAction: EntitySchema<AchieveAction> = entity('AchieveAction', actionFields);

/** An action, as [schema.org](https://schema.org/Action) has it. */
export type Action = Typed<'Action'> & ActionFields;
/** An action, as [schema.org](https://schema.org/Action) has it. */
export const Action: EntitySchema<Action> = entity('Action', actionFields);

/** An activate action, as [schema.org](https://schema.org/ActivateAction) has it. */
export type ActivateAction = Typed<'ActivateAction'> & ActionFields;
/** An activate action, as [schema.org](https://schema.org/ActivateAction) has it. */
export const ActivateAction: EntitySchema<ActivateAction> = entity('ActivateAction', actionFields);

/** An add action, as [schema.org](https://schema.org/AddAction) has it. */
export type AddAction = Typed<'AddAction'> & UpdateActionFields;
/** An add action, as [schema.org](https://schema.org/AddAction) has it. */
export const AddAction: EntitySchema<AddAction> = entity('AddAction', updateActionFields);

/** An agree action, as [schema.org](https://schema.org/AgreeAction) has it. */
export type AgreeAction = Typed<'AgreeAction'> & ActionFields;
/** An agree action, as [schema.org](https://schema.org/AgreeAction) has it. */
export const AgreeAction: EntitySchema<AgreeAction> = entity('AgreeAction', actionFields);

/** An allocate action, as [schema.org](https://schema.org/AllocateAction) has it. */
export type AllocateAction = Typed<'AllocateAction'> & ActionFields;
/** An allocate action, as [schema.org](https://schema.org/AllocateAction) has it. */
export const AllocateAction: EntitySchema<AllocateAction> = entity('AllocateAction', actionFields);

/** An append action, as [schema.org](https://schema.org/AppendAction) has it. */
export type AppendAction = Typed<'AppendAction'> & InsertActionFields;
/** An append action, as [schema.org](https://schema.org/AppendAction) has it. */
export const AppendAction: EntitySchema<AppendAction> = entity('AppendAction', insertActionFields);

/** An apply action, as [schema.org](https://schema.org/ApplyAction) has it. */
export type ApplyAction = Typed<'ApplyAction'> & ActionFields;
/** An apply action, as [schema.org](https://schema.org/ApplyAction) has it. */
export const ApplyAction: EntitySchema<ApplyAction> = entity('ApplyAction', actionFields);

/** An arrive action, as [schema.org](https://schema.org/ArriveAction) has it. */
export type ArriveAction = Typed<'ArriveAction'> & MoveActionFields;
/** An arrive action, as [schema.org](https://schema.org/ArriveAction) has it. */
export const ArriveAction: EntitySchema<ArriveAction> = entity('ArriveAction', moveActionFields);

/** An ask action, as [schema.org](https://schema.org/AskAction) has it. */
export type AskAction = Typed<'AskAction'> & AskActionFields;
/** An ask action, as [schema.org](https://schema.org/AskAction) has it. */
export const AskAction: EntitySchema<AskAction> = entity('AskAction', askActionFields);

/** An assess action, as [schema.org](https://schema.org/AssessAction) has it. */
export type AssessAction = Typed<'AssessAction'> & ActionFields;
/** An assess action, as [schema.org](https://schema.org/AssessAction) has it. */
export const AssessAction: EntitySchema<AssessAction> = entity('AssessAction', actionFields);

/** An assign action, as [schema.org](https://schema.org/AssignAction) has it. */
export type AssignAction = Typed<'AssignAction'> & ActionFields;
/** An assign action, as [schema.org](https://schema.org/AssignAction) has it. */
export const AssignAction: EntitySchema<AssignAction> = entity('AssignAction', actionFields);

/** An authenticate action, as [schema.org](https://schema.org/AuthenticateAction) has it. */
export type AuthenticateAction = Typed<'AuthenticateAction'> & ActionFields;
/** An authenticate action, as [schema.org](https://schema.org/AuthenticateAction) has it. */
export const AuthenticateAction: EntitySchema<AuthenticateAction> = entity(
  'AuthenticateAction',
  actionFields
);

/** An authorize action, as [schema.org](https://schema.org/AuthorizeAction) has it. */
export type AuthorizeAction = Typed<'AuthorizeAction'> & AuthorizeActionFields;
/** An authorize action, as [schema.org](https://schema.org/AuthorizeAction) has it. */
export const AuthorizeAction: EntitySchema<AuthorizeAction> = entity(
  'AuthorizeAction',
  authorizeActionFields
);

/** A befriend action, as [schema.org](https://schema.org/BefriendAction) has it. */
export type BefriendAction = Typed<'BefriendAction'> & ActionFields;
/** A befriend action, as [schema.org](https://schema.org/BefriendAction) has it. */
export const BefriendAction: EntitySchema<BefriendAction> = entity('BefriendAction', actionFields);

/** A bookmark action, as [schema.org](https://schema.org/BookmarkAction) has it. */
export type BookmarkAction = Typed<'BookmarkAction'> & ActionFields;
/** A bookmark action, as [schema.org](https://schema.org/BookmarkAction) has it. */
export const BookmarkAction: EntitySchema<BookmarkAction> = entity('BookmarkAction', actionFields);

/** A borrow action, as [schema.org](https://schema.org/BorrowAction) has it. */
export type BorrowAction = Typed<'BorrowAction'> & BorrowActionFields;
/** A borrow action, as [schema.org](https://schema.org/BorrowAction) has it. */
export const BorrowAction: EntitySchema<BorrowAction> = entity('BorrowAction', borrowActionFields);

/** A buy action, as [schema.org](https://schema.org/BuyAction) has it. */
export type BuyAction = Typed<'BuyAction'> & BuyActionFields;
/** A buy action, as [schema.org](https://schema.org/BuyAction) has it. */
export const BuyAction: EntitySchema<BuyAction> = entity('BuyAction', buyActionFields);

/** A cancel action, as [schema.org](https://schema.org/CancelAction) has it. */
export type CancelAction = Typed<'CancelAction'> & PlanActionFields;
/** A cancel action, as [schema.org](https://schema.org/CancelAction) has it. */
export const CancelAction: EntitySchema<CancelAction> = entity('CancelAction', planActionFields);

/** A check action, as [schema.org](https://schema.org/CheckAction) has it. */
export type CheckAction = Typed<'CheckAction'> & ActionFields;
/** A check action, as [schema.org](https://schema.org/CheckAction) has it. */
export const CheckAction: EntitySchema<CheckAction> = entity('CheckAction', actionFields);

/** A check in action, as [schema.org](https://schema.org/CheckInAction) has it. */
export type CheckInAction = Typed<'CheckInAction'> & CommunicateActionFields;
/** A check in action, as [schema.org](https://schema.org/CheckInAction) has it. */
export const CheckInAction: EntitySchema<CheckInAction> = entity('CheckInAction', communicateActionFields);

/** A check out action, as [schema.org](https://schema.org/CheckOutAction) has it. */
export type CheckOutAction = Typed<'CheckOutAction'> & CommunicateActionFields;
/** A check out action, as [schema.org](https://schema.org/CheckOutAction) has it. */
export const CheckOutAction: EntitySchema<CheckOutAction> = entity('CheckOutAction', communicateActionFields);

/** A choose action, as [schema.org](https://schema.org/ChooseAction) has it. */
export type ChooseAction = Typed<'ChooseAction'> & ChooseActionFields;
/** A choose action, as [schema.org](https://schema.org/ChooseAction) has it. */
export const ChooseAction: EntitySchema<ChooseAction> = entity('ChooseAction', chooseActionFields);

/** A comment action, as [schema.org](https://schema.org/CommentAction) has it. */
export type CommentAction = Typed<'CommentAction'> & CommentActionFields;
/** A comment action, as [schema.org](https://schema.org/CommentAction) has it. */
export const CommentAction: EntitySchema<CommentAction> = entity('CommentAction', commentActionFields);

/** A communicate action, as [schema.org](https://schema.org/CommunicateAction) has it. */
export type CommunicateAction = Typed<'CommunicateAction'> & CommunicateActionFields;
/** A communicate action, as [schema.org](https://schema.org/CommunicateAction) has it. */
export const CommunicateAction: EntitySchema<CommunicateAction> = entity(
  'CommunicateAction',
  communicateActionFields
);

/** A confirm action, as [schema.org](https://schema.org/ConfirmAction) has it. */
export type ConfirmAction = Typed<'ConfirmAction'> & InformActionFields;
/** A confirm action, as [schema.org](https://schema.org/ConfirmAction) has it. */
export const ConfirmAction: EntitySchema<ConfirmAction> = entity('ConfirmAction', informActionFields);

/** A consume action, as [schema.org](https://schema.org/ConsumeAction) has it. */
export type ConsumeAction = Typed<'ConsumeAction'> & ConsumeActionFields;
/** A consume action, as [schema.org](https://schema.org/ConsumeAction) has it. */
export const ConsumeAction: EntitySchema<ConsumeAction> = entity('ConsumeAction', consumeActionFields);

/** A control action, as [schema.org](https://schema.org/ControlAction) has it. */
export type ControlAction = Typed<'ControlAction'> & ActionFields;
/** A control action, as [schema.org](https://schema.org/ControlAction) has it. */
export const ControlAction: EntitySchema<ControlAction> = entity('ControlAction', actionFields);

/** A cook action, as [schema.org](https://schema.org/CookAction) has it. */
export type CookAction = Typed<'CookAction'> & CookActionFields;
/** A cook action, as [schema.org](https://schema.org/CookAction) has it. */
export const CookAction: EntitySchema<CookAction> = entity('CookAction', cookActionFields);

/** A create action, as [schema.org](https://schema.org/CreateAction) has it. */
export type CreateAction = Typed<'CreateAction'> & ActionFields;
/** A create action, as [schema.org](https://schema.org/CreateAction) has it. */
export const CreateAction: EntitySchema<CreateAction> = entity('CreateAction', actionFields);

/** A deactivate action, as [schema.org](https://schema.org/DeactivateAction) has it. */
export type DeactivateAction = Typed<'DeactivateAction'> & ActionFields;
/** A deactivate action, as [schema.org](https://schema.org/DeactivateAction) has it. */
export const DeactivateAction: EntitySchema<DeactivateAction> = entity('DeactivateAction', actionFields);

/** A delete action, as [schema.org](https://schema.org/DeleteAction) has it. */
export type DeleteAction = Typed<'DeleteAction'> & UpdateActionFields;
/** A delete action, as [schema.org](https://schema.org/DeleteAction) has it. */
export const DeleteAction: EntitySchema<DeleteAction> = entity('DeleteAction', updateActionFields);

/** A depart action, as [schema.org](https://schema.org/DepartAction) has it. */
export type DepartAction = Typed<'DepartAction'> & MoveActionFields;
/** A depart action, as [schema.org](https://schema.org/DepartAction) has it. */
export const DepartAction: EntitySchema<DepartAction> = entity('DepartAction', moveActionFields);

/** A disagree action, as [schema.org](https://schema.org/DisagreeAction) has it. */
export type DisagreeAction = Typed<'DisagreeAction'> & ActionFields;
/** A disagree action, as [schema.org](https://schema.org/DisagreeAction) has it. */
export const DisagreeAction: EntitySchema<DisagreeAction> = entity('DisagreeAction', actionFields);

/** A discover action, as [schema.org](https://schema.org/DiscoverAction) has it. */
export type DiscoverAction = Typed<'DiscoverAction'> & ActionFields;
/** A discover action, as [schema.org](https://schema.org/DiscoverAction) has it. */
export const DiscoverAction: EntitySchema<DiscoverAction> = entity('DiscoverAction', actionFields);

/** A dislike action, as [schema.org](https://schema.org/DislikeAction) has it. */
export type DislikeAction = Typed<'DislikeAction'> & ActionFields;
/** A dislike action, as [schema.org](https://schema.org/DislikeAction) has it. */
export const DislikeAction: EntitySchema<DislikeAction> = entity('DislikeAction', actionFields);

/** A donate action, as [schema.org](https://schema.org/DonateAction) has it. */
export type DonateAction = Typed<'DonateAction'> & DonateActionFields;
/** A donate action, as [schema.org](https://schema.org/DonateAction) has it. */
export const DonateAction: EntitySchema<DonateAction> = entity('DonateAction', donateActionFields);

/** A download action, as [schema.org](https://schema.org/DownloadAction) has it. */
export type DownloadAction = Typed<'DownloadAction'> & TransferActionFields;
/** A download action, as [schema.org](https://schema.org/DownloadAction) has it. */
export const DownloadAction: EntitySchema<DownloadAction> = entity('DownloadAction', transferActionFields);

/** A draw action, as [schema.org](https://schema.org/DrawAction) has it. */
export type DrawAction = Typed<'DrawAction'> & ActionFields;
/** A draw action, as [schema.org](https://schema.org/DrawAction) has it. */
export const DrawAction: EntitySchema<DrawAction> = entity('DrawAction', actionFields);

/** A drink action, as [schema.org](https://schema.org/DrinkAction) has it. */
export type DrinkAction = Typed<'DrinkAction'> & ConsumeActionFields;
/** A drink action, as [schema.org](https://schema.org/DrinkAction) has it. */
export const DrinkAction: EntitySchema<DrinkAction> = entity('DrinkAction', consumeActionFields);

/** An eat action, as [schema.org](https://schema.org/EatAction) has it. */
export type EatAction = Typed<'EatAction'> & ConsumeActionFields;
/** An eat action, as [schema.org](https://schema.org/EatAction) has it. */
export const EatAction: EntitySchema<EatAction> = entity('EatAction', consumeActionFields);

/** An endorse action, as [schema.org](https://schema.org/EndorseAction) has it. */
export type EndorseAction = Typed<'EndorseAction'> & EndorseActionFields;
/** An endorse action, as [schema.org](https://schema.org/EndorseAction) has it. */
export const EndorseAction: EntitySchema<EndorseAction> = entity('EndorseAction', endorseActionFields);

/** An exercise action, as [schema.org](https://schema.org/ExerciseAction) has it. */
export type ExerciseAction = Typed<'ExerciseAction'> & ExerciseActionFields;
/** An exercise action, as [schema.org](https://schema.org/ExerciseAction) has it. */
export const ExerciseAction: EntitySchema<ExerciseAction> = entity('ExerciseAction', exerciseActionFields);

/** A film action, as [schema.org](https://schema.org/FilmAction) has it. */
export type FilmAction = Typed<'FilmAction'> & ActionFields;
/** A film action, as [schema.org](https://schema.org/FilmAction) has it. */
export const FilmAction: EntitySchema<FilmAction> = entity('FilmAction', actionFields);

/** A find action, as [schema.org](https://schema.org/FindAction) has it. */
export type FindAction = Typed<'FindAction'> & ActionFields;
/** A find action, as [schema.org](https://schema.org/FindAction) has it. */
export const FindAction: EntitySchema<FindAction> = entity('FindAction', actionFields);

/** A follow action, as [schema.org](https://schema.org/FollowAction) has it. */
export type FollowAction = Typed<'FollowAction'> & FollowActionFields;
/** A follow action, as [schema.org](https://schema.org/FollowAction) has it. */
export const FollowAction: EntitySchema<FollowAction> = entity('FollowAction', followActionFields);

/** A give action, as [schema.org](https://schema.org/GiveAction) has it. */
export type GiveAction = Typed<'GiveAction'> & GiveActionFields;
/** A give action, as [schema.org](https://schema.org/GiveAction) has it. */
export const GiveAction: EntitySchema<GiveAction> = entity('GiveAction', giveActionFields);

/** An ignore action, as [schema.org](https://schema.org/IgnoreAction) has it. */
export type IgnoreAction = Typed<'IgnoreAction'> & ActionFields;
/** An ignore action, as [schema.org](https://schema.org/IgnoreAction) has it. */
export const IgnoreAction: EntitySchema<IgnoreAction> = entity('IgnoreAction', actionFields);

/** An inform action, as [schema.org](https://schema.org/InformAction) has it. */
export type InformAction = Typed<'InformAction'> & InformActionFields;
/** An inform action, as [schema.org](https://schema.org/InformAction) has it. */
export const InformAction: EntitySchema<InformAction> = entity('InformAction', informActionFields);

/** An insert action, as [schema.org](https://schema.org/InsertAction) has it. */
export type InsertAction = Typed<'InsertAction'> & InsertActionFields;
/** An insert action, as [schema.org](https://schema.org/InsertAction) has it. */
export const InsertAction: EntitySchema<InsertAction> = entity('InsertAction', insertActionFields);

/** An install action, as [schema.org](https://schema.org/InstallAction) has it. */
export type InstallAction = Typed<'InstallAction'> & ConsumeActionFields;
/** An install action, as [schema.org](https://schema.org/InstallAction) has it. */
export const InstallAction: EntitySchema<InstallAction> = entity('InstallAction', consumeActionFields);

/** An interact action, as [schema.org](https://schema.org/InteractAction) has it. */
export type InteractAction = Typed<'InteractAction'> & ActionFields;
/** An interact action, as [schema.org](https://schema.org/InteractAction) has it. */
export const InteractAction: EntitySchema<InteractAction> = entity('InteractAction', actionFields);

/** An invite action, as [schema.org](https://schema.org/InviteAction) has it. */
export type InviteAction = Typed<'InviteAction'> & InviteActionFields;
/** An invite action, as [schema.org](https://schema.org/InviteAction) has it. */
export const InviteAction: EntitySchema<InviteAction> = entity('InviteAction', inviteActionFields);

/** A join action, as [schema.org](https://schema.org/JoinAction) has it. */
export type JoinAction = Typed<'JoinAction'> & JoinActionFields;
/** A join action, as [schema.org](https://schema.org/JoinAction) has it. */
export const JoinAction: EntitySchema<JoinAction> = entity('JoinAction', joinActionFields);

/** A leave action, as [schema.org](https://schema.org/LeaveAction) has it. */
export type LeaveAction = Typed<'LeaveAction'> & LeaveActionFields;
/** A leave action, as [schema.org](https://schema.org/LeaveAction) has it. */
export const LeaveAction: EntitySchema<LeaveAction> = entity('LeaveAction', leaveActionFields);

/** A lend action, as [schema.org](https://schema.org/LendAction) has it. */
export type LendAction = Typed<'LendAction'> & LendActionFields;
/** A lend action, as [schema.org](https://schema.org/LendAction) has it. */
export const LendAction: EntitySchema<LendAction> = entity('LendAction', lendActionFields);

/** A like action, as [schema.org](https://schema.org/LikeAction) has it. */
export type LikeAction = Typed<'LikeAction'> & ActionFields;
/** A like action, as [schema.org](https://schema.org/LikeAction) has it. */
export const LikeAction: EntitySchema<LikeAction> = entity('LikeAction', actionFields);

/** A listen action, as [schema.org](https://schema.org/ListenAction) has it. */
export type ListenAction = Typed<'ListenAction'> & ConsumeActionFields;
/** A listen action, as [schema.org](https://schema.org/ListenAction) has it. */
export const ListenAction: EntitySchema<ListenAction> = entity('ListenAction', consumeActionFields);

/** A login action, as [schema.org](https://schema.org/LoginAction) has it. */
export type LoginAction = Typed<'LoginAction'> & ActionFields;
/** A login action, as [schema.org](https://schema.org/LoginAction) has it. */
export const LoginAction: EntitySchema<LoginAction> = entity('LoginAction', actionFields);

/** A lose action, as [schema.org](https://schema.org/LoseAction) has it. */
export type LoseAction = Typed<'LoseAction'> & LoseActionFields;
/** A lose action, as [schema.org](https://schema.org/LoseAction) has it. */
export const LoseAction: EntitySchema<LoseAction> = entity('LoseAction', loseActionFields);

/** A marry action, as [schema.org](https://schema.org/MarryAction) has it. */
export type MarryAction = Typed<'MarryAction'> & ActionFields;
/** A marry action, as [schema.org](https://schema.org/MarryAction) has it. */
export const MarryAction: EntitySchema<MarryAction> = entity('MarryAction', actionFields);

/** A money transfer, as [schema.org](https://schema.org/MoneyTransfer) has it. */
export type MoneyTransfer = Typed<'MoneyTransfer'> & MoneyTransferFields;
/** A money transfer, as [schema.org](https://schema.org/MoneyTransfer) has it. */
export const MoneyTransfer: EntitySchema<MoneyTransfer> = entity('MoneyTransfer', moneyTransferFields);

/** A move action, as [schema.org](https://schema.org/MoveAction) has it. */
export type MoveAction = Typed<'MoveAction'> & MoveActionFields;
/** A move action, as [schema.org](https://schema.org/MoveAction) has it. */
export const MoveAction: EntitySchema<MoveAction> = entity('MoveAction', moveActionFields);

/** An order action, as [schema.org](https://schema.org/OrderAction) has it. */
export type OrderAction = Typed<'OrderAction'> & OrderActionFields;
/** An order action, as [schema.org](https://schema.org/OrderAction) has it. */
export const OrderAction: EntitySchema<OrderAction> = entity('OrderAction', orderActionFields);

/** An organize action, as [schema.org](https://schema.org/OrganizeAction) has it. */
export type OrganizeAction = Typed<'OrganizeAction'> & ActionFields;
/** An organize action, as [schema.org](https://schema.org/OrganizeAction) has it. */
export const OrganizeAction: EntitySchema<OrganizeAction> = entity('OrganizeAction', actionFields);

/** A paint action, as [schema.org](https://schema.org/PaintAction) has it. */
export type PaintAction = Typed<'PaintAction'> & ActionFields;
/** A paint action, as [schema.org](https://schema.org/PaintAction) has it. */
export const PaintAction: EntitySchema<PaintAction> = entity('PaintAction', actionFields);

/** A pay action, as [schema.org](https://schema.org/PayAction) has it. */
export type PayAction = Typed<'PayAction'> & PayActionFields;
/** A pay action, as [schema.org](https://schema.org/PayAction) has it. */
export const PayAction: EntitySchema<PayAction> = entity('PayAction', payActionFields);

/** A perform action, as [schema.org](https://schema.org/PerformAction) has it. */
export type PerformAction = Typed<'PerformAction'> & PerformActionFields;
/** A perform action, as [schema.org](https://schema.org/PerformAction) has it. */
export const PerformAction: EntitySchema<PerformAction> = entity('PerformAction', performActionFields);

/** A photograph action, as [schema.org](https://schema.org/PhotographAction) has it. */
export type PhotographAction = Typed<'PhotographAction'> & ActionFields;
/** A photograph action, as [schema.org](https://schema.org/PhotographAction) has it. */
export const PhotographAction: EntitySchema<PhotographAction> = entity('PhotographAction', actionFields);

/** A plan action, as [schema.org](https://schema.org/PlanAction) has it. */
export type PlanAction = Typed<'PlanAction'> & PlanActionFields;
/** A plan action, as [schema.org](https://schema.org/PlanAction) has it. */
export const PlanAction: EntitySchema<PlanAction> = entity('PlanAction', planActionFields);

/** A play action, as [schema.org](https://schema.org/PlayAction) has it. */
export type PlayAction = Typed<'PlayAction'> & PlayActionFields;
/** A play action, as [schema.org](https://schema.org/PlayAction) has it. */
export const PlayAction: EntitySchema<PlayAction> = entity('PlayAction', playActionFields);

/** A play game action, as [schema.org](https://schema.org/PlayGameAction) has it. */
export type PlayGameAction = Typed<'PlayGameAction'> & PlayGameActionFields;
/** A play game action, as [schema.org](https://schema.org/PlayGameAction) has it. */
export const PlayGameAction: EntitySchema<PlayGameAction> = entity('PlayGameAction', playGameActionFields);

/** A pre order action, as [schema.org](https://schema.org/PreOrderAction) has it. */
export type PreOrderAction = Typed<'PreOrderAction'> & TradeActionFields;
/** A pre order action, as [schema.org](https://schema.org/PreOrderAction) has it. */
export const PreOrderAction: EntitySchema<PreOrderAction> = entity('PreOrderAction', tradeActionFields);

/** A prepend action, as [schema.org](https://schema.org/PrependAction) has it. */
export type PrependAction = Typed<'PrependAction'> & InsertActionFields;
/** A prepend action, as [schema.org](https://schema.org/PrependAction) has it. */
export const PrependAction: EntitySchema<PrependAction> = entity('PrependAction', insertActionFields);

/** A quote action, as [schema.org](https://schema.org/QuoteAction) has it. */
export type QuoteAction = Typed<'QuoteAction'> & TradeActionFields;
/** A quote action, as [schema.org](https://schema.org/QuoteAction) has it. */
export const QuoteAction: EntitySchema<QuoteAction> = entity('QuoteAction', tradeActionFields);

/** A react action, as [schema.org](https://schema.org/ReactAction) has it. */
export type ReactAction = Typed<'ReactAction'> & ActionFields;
/** A react action, as [schema.org](https://schema.org/ReactAction) has it. */
export const ReactAction: EntitySchema<ReactAction> = entity('ReactAction', actionFields);

/** A read action, as [schema.org](https://schema.org/ReadAction) has it. */
export type ReadAction = Typed<'ReadAction'> & ConsumeActionFields;
/** A read action, as [schema.org](https://schema.org/ReadAction) has it. */
export const ReadAction: EntitySchema<ReadAction> = entity('ReadAction', consumeActionFields);

/** A receive action, as [schema.org](https://schema.org/ReceiveAction) has it. */
export type ReceiveAction = Typed<'ReceiveAction'> & ReceiveActionFields;
/** A receive action, as [schema.org](https://schema.org/ReceiveAction) has it. */
export const ReceiveAction: EntitySchema<ReceiveAction> = entity('ReceiveAction', receiveActionFields);

/** A register action, as [schema.org](https://schema.org/RegisterAction) has it. */
export type RegisterAction = Typed<'RegisterAction'> & ActionFields;
/** A register action, as [schema.org](https://schema.org/RegisterAction) has it. */
export const RegisterAction: EntitySchema<RegisterAction> = entity('RegisterAction', actionFields);

/** A reject action, as [schema.org](https://schema.org/RejectAction) has it. */
export type RejectAction = Typed<'RejectAction'> & ActionFields;
/** A reject action, as [schema.org](https://schema.org/RejectAction) has it. */
export const RejectAction: EntitySchema<RejectAction> = entity('RejectAction', actionFields);

/** A rent action, as [schema.org](https://schema.org/RentAction) has it. */
export type RentAction = Typed<'RentAction'> & RentActionFields;
/** A rent action, as [schema.org](https://schema.org/RentAction) has it. */
export const RentAction: EntitySchema<RentAction> = entity('RentAction', rentActionFields);

/** A replace action, as [schema.org](https://schema.org/ReplaceAction) has it. */
export type ReplaceAction = Typed<'ReplaceAction'> & ReplaceActionFields;
/** A replace action, as [schema.org](https://schema.org/ReplaceAction) has it. */
export const ReplaceAction: EntitySchema<ReplaceAction> = entity('ReplaceAction', replaceActionFields);

/** A reply action, as [schema.org](https://schema.org/ReplyAction) has it. */
export type ReplyAction = Typed<'ReplyAction'> & ReplyActionFields;
/** A reply action, as [schema.org](https://schema.org/ReplyAction) has it. */
export const ReplyAction: EntitySchema<ReplyAction> = entity('ReplyAction', replyActionFields);

/** A reserve action, as [schema.org](https://schema.org/ReserveAction) has it. */
export type ReserveAction = Typed<'ReserveAction'> & PlanActionFields;
/** A reserve action, as [schema.org](https://schema.org/ReserveAction) has it. */
export const ReserveAction: EntitySchema<ReserveAction> = entity('ReserveAction', planActionFields);

/** A reset password action, as [schema.org](https://schema.org/ResetPasswordAction) has it. */
export type ResetPasswordAction = Typed<'ResetPasswordAction'> & ActionFields;
/** A reset password action, as [schema.org](https://schema.org/ResetPasswordAction) has it. */
export const ResetPasswordAction: EntitySchema<ResetPasswordAction> = entity(
  'ResetPasswordAction',
  actionFields
);

/** A resume action, as [schema.org](https://schema.org/ResumeAction) has it. */
export type ResumeAction = Typed<'ResumeAction'> & ActionFields;
/** A resume action, as [schema.org](https://schema.org/ResumeAction) has it. */
export const ResumeAction: EntitySchema<ResumeAction> = entity('ResumeAction', actionFields);

/** A return action, as [schema.org](https://schema.org/ReturnAction) has it. */
export type ReturnAction = Typed<'ReturnAction'> & ReturnActionFields;
/** A return action, as [schema.org](https://schema.org/ReturnAction) has it. */
export const ReturnAction: EntitySchema<ReturnAction> = entity('ReturnAction', returnActionFields);

/** A review action, as [schema.org](https://schema.org/ReviewAction) has it. */
export type ReviewAction = Typed<'ReviewAction'> & ReviewActionFields;
/** A review action, as [schema.org](https://schema.org/ReviewAction) has it. */
export const ReviewAction: EntitySchema<ReviewAction> = entity('ReviewAction', reviewActionFields);

/** A rsvp action, as [schema.org](https://schema.org/RsvpAction) has it. */
export type RsvpAction = Typed<'RsvpAction'> & RsvpActionFields;
/** A rsvp action, as [schema.org](https://schema.org/RsvpAction) has it. */
export const RsvpAction: EntitySchema<RsvpAction> = entity('RsvpAction', rsvpActionFields);

/** A schedule action, as [schema.org](https://schema.org/ScheduleAction) has it. */
export type ScheduleAction = Typed<'ScheduleAction'> & PlanActionFields;
/** A schedule action, as [schema.org](https://schema.org/ScheduleAction) has it. */
export const ScheduleAction: EntitySchema<ScheduleAction> = entity('ScheduleAction', planActionFields);

/** A search action, as [schema.org](https://schema.org/SearchAction) has it. */
export type SearchAction = Typed<'SearchAction'> & SearchActionFields;
/** A search action, as [schema.org](https://schema.org/SearchAction) has it. */
export const SearchAction: EntitySchema<SearchAction> = entity('SearchAction', searchActionFields);

/** A seek to action, as [schema.org](https://schema.org/SeekToAction) has it. */
export type SeekToAction = Typed<'SeekToAction'> & SeekToActionFields;
/** A seek to action, as [schema.org](https://schema.org/SeekToAction) has it. */
export const SeekToAction: EntitySchema<SeekToAction> = entity('SeekToAction', seekToActionFields);

/** A sell action, as [schema.org](https://schema.org/SellAction) has it. */
export type SellAction = Typed<'SellAction'> & SellActionFields;
/** A sell action, as [schema.org](https://schema.org/SellAction) has it. */
export const SellAction: EntitySchema<SellAction> = entity('SellAction', sellActionFields);

/** A send action, as [schema.org](https://schema.org/SendAction) has it. */
export type SendAction = Typed<'SendAction'> & SendActionFields;
/** A send action, as [schema.org](https://schema.org/SendAction) has it. */
export const SendAction: EntitySchema<SendAction> = entity('SendAction', sendActionFields);

/** A share action, as [schema.org](https://schema.org/ShareAction) has it. */
export type ShareAction = Typed<'ShareAction'> & CommunicateActionFields;
/** A share action, as [schema.org](https://schema.org/ShareAction) has it. */
export const ShareAction: EntitySchema<ShareAction> = entity('ShareAction', communicateActionFields);

/** A solve math action, as [schema.org](https://schema.org/SolveMathAction) has it. */
export type SolveMathAction = Typed<'SolveMathAction'> & SolveMathActionFields;
/** A solve math action, as [schema.org](https://schema.org/SolveMathAction) has it. */
export const SolveMathAction: EntitySchema<SolveMathAction> = entity(
  'SolveMathAction',
  solveMathActionFields
);

/** A subscribe action, as [schema.org](https://schema.org/SubscribeAction) has it. */
export type SubscribeAction = Typed<'SubscribeAction'> & ActionFields;
/** A subscribe action, as [schema.org](https://schema.org/SubscribeAction) has it. */
export const SubscribeAction: EntitySchema<SubscribeAction> = entity('SubscribeAction', actionFields);

/** A suspend action, as [schema.org](https://schema.org/SuspendAction) has it. */
export type SuspendAction = Typed<'SuspendAction'> & ActionFields;
/** A suspend action, as [schema.org](https://schema.org/SuspendAction) has it. */
export const SuspendAction: EntitySchema<SuspendAction> = entity('SuspendAction', actionFields);

/** A take action, as [schema.org](https://schema.org/TakeAction) has it. */
export type TakeAction = Typed<'TakeAction'> & TransferActionFields;
/** A take action, as [schema.org](https://schema.org/TakeAction) has it. */
export const TakeAction: EntitySchema<TakeAction> = entity('TakeAction', transferActionFields);

/** A tie action, as [schema.org](https://schema.org/TieAction) has it. */
export type TieAction = Typed<'TieAction'> & ActionFields;
/** A tie action, as [schema.org](https://schema.org/TieAction) has it. */
export const TieAction: EntitySchema<TieAction> = entity('TieAction', actionFields);

/** A tip action, as [schema.org](https://schema.org/TipAction) has it. */
export type TipAction = Typed<'TipAction'> & TipActionFields;
/** A tip action, as [schema.org](https://schema.org/TipAction) has it. */
export const TipAction: EntitySchema<TipAction> = entity('TipAction', tipActionFields);

/** A track action, as [schema.org](https://schema.org/TrackAction) has it. */
export type TrackAction = Typed<'TrackAction'> & TrackActionFields;
/** A track action, as [schema.org](https://schema.org/TrackAction) has it. */
export const TrackAction: EntitySchema<TrackAction> = entity('TrackAction', trackActionFields);

/** A trade action, as [schema.org](https://schema.org/TradeAction) has it. */
export type TradeAction = Typed<'TradeAction'> & TradeActionFields;
/** A trade action, as [schema.org](https://schema.org/TradeAction) has it. */
export const TradeAction: EntitySchema<TradeAction> = entity('TradeAction', tradeActionFields);

/** A transfer action, as [schema.org](https://schema.org/TransferAction) has it. */
export type TransferAction = Typed<'TransferAction'> & TransferActionFields;
/** A transfer action, as [schema.org](https://schema.org/TransferAction) has it. */
export const TransferAction: EntitySchema<TransferAction> = entity('TransferAction', transferActionFields);

/** A travel action, as [schema.org](https://schema.org/TravelAction) has it. */
export type TravelAction = Typed<'TravelAction'> & TravelActionFields;
/** A travel action, as [schema.org](https://schema.org/TravelAction) has it. */
export const TravelAction: EntitySchema<TravelAction> = entity('TravelAction', travelActionFields);

/** An un register action, as [schema.org](https://schema.org/UnRegisterAction) has it. */
export type UnRegisterAction = Typed<'UnRegisterAction'> & ActionFields;
/** An un register action, as [schema.org](https://schema.org/UnRegisterAction) has it. */
export const UnRegisterAction: EntitySchema<UnRegisterAction> = entity('UnRegisterAction', actionFields);

/** An update action, as [schema.org](https://schema.org/UpdateAction) has it. */
export type UpdateAction = Typed<'UpdateAction'> & UpdateActionFields;
/** An update action, as [schema.org](https://schema.org/UpdateAction) has it. */
export const UpdateAction: EntitySchema<UpdateAction> = entity('UpdateAction', updateActionFields);

/** A use action, as [schema.org](https://schema.org/UseAction) has it. */
export type UseAction = Typed<'UseAction'> & ConsumeActionFields;
/** A use action, as [schema.org](https://schema.org/UseAction) has it. */
export const UseAction: EntitySchema<UseAction> = entity('UseAction', consumeActionFields);

/** A view action, as [schema.org](https://schema.org/ViewAction) has it. */
export type ViewAction = Typed<'ViewAction'> & ConsumeActionFields;
/** A view action, as [schema.org](https://schema.org/ViewAction) has it. */
export const ViewAction: EntitySchema<ViewAction> = entity('ViewAction', consumeActionFields);

/** A vote action, as [schema.org](https://schema.org/VoteAction) has it. */
export type VoteAction = Typed<'VoteAction'> & VoteActionFields;
/** A vote action, as [schema.org](https://schema.org/VoteAction) has it. */
export const VoteAction: EntitySchema<VoteAction> = entity('VoteAction', voteActionFields);

/** A want action, as [schema.org](https://schema.org/WantAction) has it. */
export type WantAction = Typed<'WantAction'> & ActionFields;
/** A want action, as [schema.org](https://schema.org/WantAction) has it. */
export const WantAction: EntitySchema<WantAction> = entity('WantAction', actionFields);

/** A watch action, as [schema.org](https://schema.org/WatchAction) has it. */
export type WatchAction = Typed<'WatchAction'> & ConsumeActionFields;
/** A watch action, as [schema.org](https://schema.org/WatchAction) has it. */
export const WatchAction: EntitySchema<WatchAction> = entity('WatchAction', consumeActionFields);

/** A wear action, as [schema.org](https://schema.org/WearAction) has it. */
export type WearAction = Typed<'WearAction'> & ConsumeActionFields;
/** A wear action, as [schema.org](https://schema.org/WearAction) has it. */
export const WearAction: EntitySchema<WearAction> = entity('WearAction', consumeActionFields);

/** A win action, as [schema.org](https://schema.org/WinAction) has it. */
export type WinAction = Typed<'WinAction'> & WinActionFields;
/** A win action, as [schema.org](https://schema.org/WinAction) has it. */
export const WinAction: EntitySchema<WinAction> = entity('WinAction', winActionFields);

/** A write action, as [schema.org](https://schema.org/WriteAction) has it. */
export type WriteAction = Typed<'WriteAction'> & WriteActionFields;
/** A write action, as [schema.org](https://schema.org/WriteAction) has it. */
export const WriteAction: EntitySchema<WriteAction> = entity('WriteAction', writeActionFields);
