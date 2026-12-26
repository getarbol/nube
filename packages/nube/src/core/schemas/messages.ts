/**
 * A conversation and its messages, as every service answers them: a chat with an assistant, a WhatsApp thread or a call. The
 * message is the AI SDK's `UIMessage`, `role` and `parts`, so a page draws it as it is, and beside it are who wrote it and when it
 * was sent, which FHIR's `Communication` and schema.org's `Message` have too. A service adds its own fields with
 * `t.Object({ ...Message.properties, … })`.
 */
import { Type } from 'typebox';
import type { Static, StaticDecode } from 'typebox';

import { Timestamp } from './dates';
import { Nullable } from './fields';
import { named } from './named';

/** A text in a message, named `TextPart`. */
export const TextPart = Type.Object(
  {
    type: Type.Literal('text', { description: 'Always "text".' }),
    text: Type.String({ description: 'What it says.' }),
  },
  { $id: 'TextPart', additionalProperties: false }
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
  { $id: 'FilePart', additionalProperties: false }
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
  })
);
/** Whose turn a message is. */
export type MessageRole = Static<typeof MessageRole>;

/** One message of a conversation, named `Message`. */
export const Message = named(
  Type.Object(
    {
      id: Type.String({ description: 'The id of the message.' }),
      object: Type.Literal('message', { description: 'Always "message".' }),
      conversationId: Type.String({ description: 'The id of the conversation it is in.' }),
      role: MessageRole,
      authorId: Nullable(
        Type.String({ description: 'The id of who wrote it; null when that is not known.' })
      ),
      authorKind: Nullable(
        Type.Enum(['person', 'agent'], {
          description: 'Whether a person or an agent wrote it; null for the service itself.',
        })
      ),
      parts: Type.Array(MessagePart, { maxItems: 100, description: 'What it is made of, in order.' }),
      sentAt: Type.With(Timestamp, { description: 'When it was sent.' }),
    },
    { $id: 'Message', additionalProperties: false }
  )
);
/** One message of a conversation. */
export type Message = StaticDecode<typeof Message>;

/** A conversation, without its messages, which are a list of their own, named `Conversation`. */
export const Conversation = named(
  Type.Object(
    {
      id: Type.String({ description: 'The id of the conversation.' }),
      object: Type.Literal('conversation', { description: 'Always "conversation".' }),
      status: Type.Enum(['open', 'closed'], { description: 'Whether it goes on.' }),
      title: Nullable(
        Type.String({ maxLength: 200, description: 'What it is about; null while it has no title.' })
      ),
      startedAt: Type.With(Timestamp, { description: 'When it began.' }),
      endedAt: Nullable(Type.With(Timestamp, { description: 'When it ended; null while it is open.' })),
    },
    { $id: 'Conversation', additionalProperties: false }
  )
);
/** A conversation, without its messages. */
export type Conversation = StaticDecode<typeof Conversation>;
