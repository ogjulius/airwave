import { useState } from 'react';
import * as A from '../lib/audius';
import { useAsync } from '../lib/useAsync';
import { usePlayer } from '../state/PlayerContext';
import { useLibrary } from '../state/LibraryContext';
import { useUi } from '../state/UiContext';
import { Card, Grid, GridSkeleton } from '../components/Cards';
import { TrackList, TrackListSkeleton } from '../components/TrackList';
import { Play, Shuffle, Spark } from '../components/Icons';
import { ErrorNote, SectionHead } from './shared';

export function HomeView() {
  const [genre, setGenre] = useState<string | null>(null);
  const { play } = usePlayer();
  const { recent } = useLibrary();
  const { go } = useUi();

  const trending = useAsync(() => A.trending({ genre: genre ?? undefined, limit: 30 }), [genre]);
  const under = useAsync(() => A.underground(12), []);
  const collections = useAsync(() => A.trendingCollections(12), []);

  const label = genre ? `Trending in ${genre}` : 'Trending this week';

  return (
    <div className="page">
      <div className="page-head">
        <div className="eyebrow">Free · no account · no ads</div>
        <h1 className="display">
          Music the artists <em>gave away</em>.
        </h1>
        <p className="page-sub">
          Every track here is streamed from Audius, where artists upload their own work and license it for
          open playback. Full songs, not previews.
        </p>
      </div>

      {recent.length > 2 && (
        <section className="section" style={{ marginTop: 32 }}>
          <SectionHead title="Pick up where you left off" hint={`${recent.length} recent`} />
          <TrackList tracks={recent.slice(0, 5)} source="Recently played" showHeader={false} showGenre={false} />
        </section>
      )}

      <section className="section">
        <SectionHead
          title={label}
          right={
            trending.data && trending.data.length > 0 ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => play(trending.data!, 0, label)}
                >
                  <Play size={13} /> Play
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => play(trending.data!, Math.floor(Math.random() * trending.data!.length), label)}
                >
                  <Shuffle size={14} /> Shuffle
                </button>
              </>
            ) : null
          }
        />

        <div className="chips" style={{ marginBottom: 16 }} role="group" aria-label="Filter by genre">
          <button type="button" className="chip" aria-pressed={genre === null} onClick={() => setGenre(null)}>
            All genres
          </button>
          {A.GENRES.map((g) => (
            <button key={g} type="button" className="chip" aria-pressed={genre === g} onClick={() => setGenre(g)}>
              {g}
            </button>
          ))}
        </div>

        {trending.loading && !trending.data ? (
          <TrackListSkeleton rows={8} />
        ) : trending.error ? (
          <ErrorNote message={trending.error} />
        ) : trending.data?.length ? (
          <TrackList tracks={trending.data} source={label} />
        ) : (
          <p style={{ color: 'var(--text-faint)' }}>Nothing charting in {genre} right now. Try another genre.</p>
        )}
      </section>

      <section className="section">
        <SectionHead title="Underground" hint="Climbing, not yet charting" icon={<Spark size={15} />} />
        {under.loading && !under.data ? (
          <GridSkeleton count={6} />
        ) : under.error ? (
          <ErrorNote message={under.error} />
        ) : (
          <Grid>
            {under.data?.map((t, i) => (
              <Card
                key={t.id}
                title={t.title}
                subtitle={t.artist}
                image={A.art(t.artwork)}
                onOpen={() => play(under.data!, i, 'Underground')}
                onPlay={() => play(under.data!, i, 'Underground')}
              />
            ))}
          </Grid>
        )}
      </section>

      <section className="section">
        <SectionHead title="Playlists worth opening" hint="Curated by listeners on Audius" />
        {collections.loading && !collections.data ? (
          <GridSkeleton count={6} />
        ) : collections.error ? (
          <ErrorNote message={collections.error} />
        ) : (
          <Grid>
            {collections.data?.map((c) => (
              <Card
                key={c.id}
                title={c.name}
                subtitle={`${c.trackCount} track${c.trackCount === 1 ? '' : 's'} · ${c.owner}`}
                image={A.art(c.artwork)}
                onOpen={() => go({ kind: 'collection', id: c.id })}
              />
            ))}
          </Grid>
        )}
      </section>
    </div>
  );
}
