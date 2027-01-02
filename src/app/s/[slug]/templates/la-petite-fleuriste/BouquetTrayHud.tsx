'use client';

import React from 'react';
import { FLEURISTE_ASSETS, STEM_CATALOG, type StemId } from './shared';
import styles from './LaPetiteFleuriste.module.css';

interface BouquetTrayHudProps {
  collectedStems: StemId[];
  recentStemToast: StemId | null;
  snipActive: boolean;
  onJumpToBouquet: () => void;
}

const ALL_STEMS: StemId[] = [1, 2, 3, 4, 5];

export default function BouquetTrayHud({
  collectedStems,
  recentStemToast,
  snipActive,
  onJumpToBouquet,
}: BouquetTrayHudProps) {
  const count = collectedStems.length;
  const recentMeta = recentStemToast ? STEM_CATALOG[recentStemToast] : null;

  return (
    <div className={styles.trayHudRoot} data-testid="bouquet-tray-hud">
      {recentMeta && (
        <div key={`toast-${recentMeta.id}`} className={styles.trayToastCard} role="status">
          <img
            src={FLEURISTE_ASSETS.brassFloralShears}
            alt=""
            className={`${styles.trayToastShears} ${snipActive ? styles.trayToastShearsSnip : ''}`}
            aria-hidden="true"
          />
          <div className={styles.trayToastText}>
            <span className={styles.trayToastKicker}>{recentMeta.frenchTag}</span>
            <strong className={styles.trayToastName}>{recentMeta.name}</strong>
          </div>
        </div>
      )}

      <button
        type="button"
        className={styles.trayPillBtn}
        onClick={onJumpToBouquet}
        title="Lihat meja perangkai buket"
      >
        <div className={styles.trayMiniStems} aria-hidden="true">
          {ALL_STEMS.map((id, idx) => {
            const unlocked = collectedStems.includes(id);
            const meta = STEM_CATALOG[id];
            const angle = (idx - 2) * 11;
            return (
              <div
                key={id}
                className={`${styles.trayMiniStemSlot} ${unlocked ? styles.trayMiniStemUnlocked : ''}`}
                style={{ '--stem-rot': `${angle}deg` } as React.CSSProperties}
              >
                <img src={meta.asset} alt="" className={styles.trayMiniStemImg} />
              </div>
            );
          })}
        </div>
        <div className={styles.trayCounterMeta}>
          <span className={styles.trayCounterLabel}>Rangkaian Buket</span>
          <span className={styles.trayCounterValue}>{count} / 5 Tangkai</span>
        </div>
      </button>
    </div>
  );
}
