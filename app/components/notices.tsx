'use client';
import { IconX } from '@tabler/icons-react';

type Props = { error: string; notice: string; onDismissError: () => void };

export default function Notices({ error, notice, onDismissError }: Props) {
  return (
    <>
      {error && (
        <div className="alert" role="alert">
          {error}
          <button onClick={onDismissError} aria-label="Dismiss error">
            <IconX size={20} aria-hidden="true" />
          </button>
        </div>
      )}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  );
}
