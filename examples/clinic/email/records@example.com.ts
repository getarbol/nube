/** Mail to records@example.com goes to the people who answer it, unless it is larger than a message should be. */
const receive: EmailExportedHandler<Env> = async (message) => {
  if (message.rawSize > 5_000_000) {
    message.setReject('Send attachments of at most 5 MB.');
    return;
  }
  await message.forward('front-desk@example.com');
};

export default receive;
