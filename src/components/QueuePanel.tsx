import { useState } from 'react';
import { art } from '../lib/audius';
import { usePlayer } from '../state/PlayerContext';
import { useUi } from '../state/UiContext';
import { Grip, Note, Trash, X } from './Icons';

export function QueuePanel() {
  const { queue, order, pos, source, jump, removeAt, move, clearUpNext, current, playing } = usePlayer();
  const { queueOpen, setQueueOpen } = useUi();

  /** Order position being dragged, and the one it would land on. */
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<{ at: number; below: boolean } | null>(null);

  if (!queueOpen) return null;

  const upNext = order.slice(pos + 1);

  const endDrag = () => {
    setDragFrom(null);
    setDragOver(null);
  };

  const drop = () => {
    if (dragFrom === null || !dragOver) return endDrag();
    // Dropping "below" row N means landing at N+1 — but removing the dragged
    // row first shifts everything after it down one, so only count the +1 when
    // the row is moving forward in the list.
    let to = dragOver.at + (dragOver.below ? 1 : 0);
    if (dragFrom < to) to -= 1;
    // The playing track keeps its slot; up-next can't be dropped in front of it.
    to = Math.max(pos + 1, Math.min(to, order.length - 1));
    if (to !== dragFrom) move(dragFrom, to);
    endDrag();
  };

  return (
    <aside className="queue open" aria-label="Playback queue">
      <div className="queue-head">
        <h2>Queue</h2>
        <div className="right">
          {upNext.length > 0 && (
            <button type="button" className="icon-btn" aria-label="Clear up next" title="Clear up next" onClick={clearUpNext}>
              <Trash size={15} />
            </button>
          )}
          <button type="button" className="icon-btn" aria-label="Close queue" onClick={() => setQueueOpen(false)}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="queue-scroll">
        {!current ? (
          <div style={{ padding: '32px 10px', color: 'var(--text-faint)' }}>
            <Note size={20} />
            <p style={{ margin: '10px 0 0', fontSize: 13 }}>
              The queue is empty. Play anything and it shows up here.
            </p>
          </div>
        ) : (
          <>
            <div className="queue-label">Now playing{source ? ` · ${source}` : ''}</div>
            <QRow
              trackIdx={order[pos]}
              orderPos={pos}
              active
              playing={playing}
              onJump={jump}
              onRemove={null}
              queue={queue}
            />

            {upNext.length > 0 && (
              <>
                <div className="queue-label">
                  Up next · {upNext.length} track{upNext.length === 1 ? '' : 's'}
                </div>
                {upNext.length > 1 && <p className="queue-hint">Drag the handle to reorder.</p>}
                {upNext.map((qIdx, i) => {
                  const orderPos = pos + 1 + i;
                  return (
                    <QRow
                      key={`${qIdx}-${orderPos}`}
                      trackIdx={qIdx}
                      orderPos={orderPos}
                      active={false}
                      playing={false}
                      onJump={jump}
                      onRemove={removeAt}
                      onMove={move}
                      queue={queue}
                      draggable
                      dragging={dragFrom === orderPos}
                      dropEdge={dragOver?.at === orderPos && dragFrom !== null ? (dragOver.below ? 'below' : 'above') : null}
                      onDragStart={() => setDragFrom(orderPos)}
                      onDragOverRow={(below) => {
                        if (dragFrom === null || dragFrom === orderPos) return;
                        setDragOver((d) => (d?.at === orderPos && d.below === below ? d : { at: orderPos, below }));
                      }}
                      onDrop={drop}
                      onDragEnd={endDrag}
                      first={orderPos === pos + 1}
                      last={orderPos === order.length - 1}
                    />
                  );
                })}
              </>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

function QRow({
  trackIdx,
  orderPos,
  active,
  playing,
  onJump,
  onRemove,
  onMove,
  queue,
  draggable = false,
  dragging = false,
  dropEdge = null,
  onDragStart,
  onDragOverRow,
  onDrop,
  onDragEnd,
  first = false,
  last = false,
}: {
  trackIdx: number;
  orderPos: number;
  active: boolean;
  playing: boolean;
  onJump: (p: number) => void;
  onRemove: ((p: number) => void) | null;
  onMove?: (from: number, to: number) => void;
  queue: ReturnType<typeof usePlayer>['queue'];
  draggable?: boolean;
  dragging?: boolean;
  dropEdge?: 'above' | 'below' | null;
  onDragStart?: () => void;
  onDragOverRow?: (below: boolean) => void;
  onDrop?: () => void;
  onDragEnd?: () => void;
  first?: boolean;
  last?: boolean;
}) {
  const track = queue[trackIdx];
  if (!track) return null;
  const cover = art(track.artwork, '150x150');

  const cls = [
    'qrow',
    active ? 'active' : '',
    dragging ? 'dragging' : '',
    dropEdge === 'above' ? 'drop-above' : dropEdge === 'below' ? 'drop-below' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={cls}
      role="button"
      tabIndex={0}
      draggable={draggable}
      onDragStart={(e) => {
        // Firefox refuses to start a drag without payload.
        e.dataTransfer.setData('text/plain', String(orderPos));
        e.dataTransfer.effectAllowed = 'move';
        onDragStart?.();
      }}
      onDragOver={(e) => {
        if (!onDragOverRow) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const box = e.currentTarget.getBoundingClientRect();
        onDragOverRow(e.clientY > box.top + box.height / 2);
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop?.();
      }}
      onDragEnd={onDragEnd}
      onClick={() => onJump(orderPos)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onJump(orderPos);
          return;
        }
        // Keyboard equivalent of the drag, so reordering isn't mouse-only.
        if (onMove && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && (e.altKey || e.metaKey)) {
          e.preventDefault();
          if (e.key === 'ArrowUp' && !first) onMove(orderPos, orderPos - 1);
          if (e.key === 'ArrowDown' && !last) onMove(orderPos, orderPos + 1);
        }
      }}
    >
      {draggable && (
        <span
          className="qrow-grip"
          aria-hidden
          title="Drag to reorder (Alt+↑/↓)"
          onClick={(e) => e.stopPropagation()}
        >
          <Grip size={14} />
        </span>
      )}
      {cover ? <img src={cover} alt="" loading="lazy" /> : <img alt="" />}
      <span className="qrow-text">
        <span className="qrow-title">{track.title}</span>
        <span className="qrow-artist">{track.artist}</span>
      </span>
      {active ? (
        <span className={`eq${playing ? '' : ' paused'}`} aria-label="Now playing">
          <i />
          <i />
          <i />
        </span>
      ) : onRemove ? (
        <button
          type="button"
          className="icon-btn drop"
          aria-label="Remove from queue"
          onClick={(e) => {
            e.stopPropagation();
            onRemove(orderPos);
          }}
        >
          <X size={14} />
        </button>
      ) : null}
    </div>
  );
}
