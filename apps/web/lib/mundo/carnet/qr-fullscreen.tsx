'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../../i18n';
import { QrCode } from './qr-code';

/**
 * El QR del Carnet a pantalla completa (tocar el QR del anverso): en la
 * puerta de la fiesta el QR de la tarjeta era pequeño y no se podía ampliar.
 * Una capa blanca por encima de todo (fuera de la tarjeta, que gira en 3D)
 * con el QR tan grande como quepa, el apodo y, en el propio, «sube el brillo».
 *
 * - Pide pantalla completa de verdad donde se puede (Android; en iPhone no
 *   hay) y que la pantalla no se apague mientras se enseña (Wake Lock).
 * - Se cierra tocando en cualquier sitio, con «Cerrar», con Escape o al salir
 *   de la pantalla completa (el «atrás» de Android). Escape no llega a la
 *   hoja de /mar que lo contiene, que también se cerraría con él.
 */
export function QrFullscreen({
  text,
  label,
  nickname,
  isMine,
  onClose,
}: {
  text: string;
  label: string;
  nickname: string;
  isMine: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    el.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });

    // En captura y en window: antes que el Escape de la hoja de /mar.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      e.preventDefault();
      close.current();
    };
    window.addEventListener('keydown', onKey, true);

    let entered = false;
    const onFullscreen = () => {
      if (document.fullscreenElement === el) entered = true;
      else if (entered) close.current();
    };
    document.addEventListener('fullscreenchange', onFullscreen);
    if (!document.fullscreenElement && typeof el.requestFullscreen === 'function') {
      el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    }

    let lock: { release: () => Promise<void> } | null = null;
    let alive = true;
    const wake = (
      navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      }
    ).wakeLock;
    wake
      ?.request('screen')
      .then((l) => {
        if (alive) lock = l;
        else void l.release().catch(() => {});
      })
      .catch(() => {});

    return () => {
      alive = false;
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('fullscreenchange', onFullscreen);
      if (document.fullscreenElement === el) void document.exitFullscreen?.().catch(() => {});
      void lock?.release().catch(() => {});
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div
      ref={ref}
      className="idc-qrfull"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      data-testid="carnet-qr-grande"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div className="idc-qrfull__qr">
        <QrCode text={text} label={label} />
      </div>
      <p className="idc-qrfull__name">{nickname}</p>
      {isMine ? <p className="idc-qrfull__hint">{t('carnet.qr.hint')}</p> : null}
      <button type="button" className="idc-qrfull__close" data-testid="carnet-qr-cerrar">
        {t('carnet.qr.close')}
      </button>
    </div>,
    document.body,
  );
}
