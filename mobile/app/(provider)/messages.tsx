import React from 'react';
import { NativeMessagesView } from '../../src/components/communication/NativeMessagesView';

export default function ProviderMessagesScreen() {
  return (
    <NativeMessagesView
      headerTitle="Client Messages"
      emptyDescription="Client booking messages appear here."
      composerPlaceholder="Reply to client..."
    />
  );
}
