// Alert.alert as a page dialog.
import { useEffect, useRef, useState } from 'react';
import type { AlertButton, AlertOptions } from 'react-native';

import brand from '../brand/colors';

type Shown = { title: string; body?: string; buttons: AlertButton[]; onDismiss?: () => void };
let show: (alert: Shown | null) => void = () => {};

export default {
  alert: (title: string, body?: string, buttons: AlertButton[] = [{ text: 'OK' }], options?: AlertOptions) =>
    show({ title, body, buttons, onDismiss: options?.onDismiss }),
};

export function AlertHost() {
  const [alert, setAlert] = useState<Shown | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { show = setAlert; }, []);
  useEffect(() => { if (alert) dialog.current?.showModal(); }, [alert]);
  if (!alert) return null;
  return (
    <dialog ref={dialog} className="alert" aria-labelledby="alert-title" onCancel={() => { setAlert(null); alert.onDismiss?.(); }}>
      <h2 id="alert-title">{alert.title}</h2>
      <p>{alert.body}</p>
      <div>
        {alert.buttons.map((b) => (
          <button key={b.text} style={b.style === 'destructive' ? { color: brand.magenta } : undefined}
            onClick={() => { setAlert(null); b.onPress?.(); }}>{b.text}</button>
        ))}
      </div>
    </dialog>
  );
}
