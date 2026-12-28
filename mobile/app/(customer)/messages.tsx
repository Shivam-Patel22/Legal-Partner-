import React from 'react';
import { NativeMessagesView } from '../../src/components/communication/NativeMessagesView';

export default function CustomerMessagesScreen() {
  return (
    <NativeMessagesView
      headerTitle="Messages"
      emptyDescription="Booking messages with providers appear here."
      composerPlaceholder="Write a message..."
    />
  );
}
