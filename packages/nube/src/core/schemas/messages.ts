/**
 * A conversation and its messages: a chat, a WhatsApp thread or a call. A message is the AI SDK's
 * `UIMessage`, with who wrote it and when.
 */
import { Type } from 'typebox';
import type { Static, StaticDecode } from 'typebox';

import { Timestamp } from './dates';
import { defineId } from './ids';
import { named } from './named';

/** The ids of conversations: `conversation_01jfw8c3zqe5s9t0hbg2mz8x4k`. */
export const ConversationId = defineId('conversation');
/** The ids of messages: `message_01jfw8c3zqe5s9t0hbg2mz8x4k`. */
export const MessageId = defineId('message');

/** A text in a message, named `TextPart`. */
export const TextPart = Type.Object(
  {
    type: Type.Literal('text', { description: 'Always "text".' }),
    text: Type.String({ description: 'What it says.' }),
  },
  { $id: 'TextPart', additionalProperties: false },
);
/** A text in a message. */
export type TextPart = Static<typeof TextPart>;

/** A file in a message, such as a photo or a voice note, named `FilePart`. */
export const FilePart = Type.Object(
  {
    type: Type.Literal('file', { description: 'Always "file".' }),
    mediaType: Type.String({ maxLength: 255, description: 'What it is, such as `image/png`.' }),
    filename: Type.Optional(Type.String({ maxLength: 255, description: 'Its name.' })),
    url: Type.String({ format: 'uri', description: 'Where to read it.' }),
  },
  { $id: 'FilePart', additionalProperties: false },
);
/** A file in a message. */
export type FilePart = Static<typeof FilePart>;

/** What a message is made of: a text or a file, told apart by `type`. */
export const MessagePart = Type.Union([TextPart, FilePart], { $id: 'MessagePart' });
/** What a message is made of. */
export type MessagePart = Static<typeof MessagePart>;

/** Whose turn a message is, named `MessageRole`. */
export const MessageRole = named(
  Type.Enum(['user', 'assistant', 'system'], {
    $id: 'MessageRole',
    description:
      'Whose turn it is: `user`, who came to the service; `assistant`, who answers for it, a person or an agent; `system`, the service itself.',
  }),
);
/** Whose turn a message is. */
export type MessageRole = Static<typeof MessageRole>;

/** One message of a conversation, named `Message`. */
export const Message = named(
  Type.Object(
    {
      id: MessageId.schema,
      object: MessageId.object,
      conversationId: Type.With(ConversationId.schema, { description: 'The conversation it is in.' }),
      role: MessageRole,
      authorKind: Type.Enum(['person', 'agent', 'service'], {
        description: 'What wrote it: a person, an agent, or the service itself.',
      }),
      authorId: Type.Optional(Type.String({ description: 'Who wrote it, when that is known.' })),
      parts: Type.Array(MessagePart, { maxItems: 100, description: 'What it is made of, in order.' }),
      sentAt: Type.With(Timestamp, { description: 'When it was sent.' }),
    },
    { $id: 'Message', additionalProperties: false },
  ),
);
/** One message of a conversation. */
export type Message = StaticDecode<typeof Message>;

/** A conversation, without its messages, which are a list of their own, named `Conversation`. */
export const Conversation = named(
  Type.Object(
    {
      id: ConversationId.schema,
      object: ConversationId.object,
      status: Type.Enum(['open', 'closed'], { description: 'Whether it goes on.' }),
      title: Type.Optional(
        Type.String({ maxLength: 200, description: 'What it is about, once it has a title.' }),
      ),
      startedAt: Type.With(Timestamp, { description: 'When it began.' }),
      endedAt: Type.Optional(Type.With(Timestamp, { description: 'When it ended, once it is closed.' })),
    },
    { $id: 'Conversation', additionalProperties: false },
  ),
);
/** A conversation, without its messages. */
export type Conversation = StaticDecode<typeof Conversation>;
