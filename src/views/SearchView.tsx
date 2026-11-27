import * as A from '../lib/audius';
import { useAsync, useDebounced } from '../lib/useAsync';
import { usePlayer } from '../state/PlayerContext';
import { useUi } from '../state/UiContext';
import { Card, Grid, GridSkeleton } from '../components/Cards';
import { TrackList, TrackListSkeleton } from '../components/TrackList';
import { Play, Plus } from '../components/Icons';
import { Empty, ErrorNote, SectionHead } from './shared';
import { formatCount } from '../lib/format';

export function SearchView({ q }: { q: string }) {
  const query = useDebounced(q.trim(), 300);
  const { play, enqueue } = usePlayer();
  const { go, notify } = useUi();

  const tracks = useAsync(() => A.searchTracks(query, 40), [query]);
  const artists = useAsync(() => A.searchArtists(query, 10), [query]);
  const lists = useAsync(() => A.searchCollections(query, 10), [query]);

  if (!query) return <ExploreView />;

  const nothing =
    !tracks.loading &&
    !artists.loading &&
    !lists.loading &&
    !tracks.data?.length &&
    !artists.data?.length &&
    !lists.data?.length;

  return (
    <div className="page">
      <div className="page-head">
        <div className="eyebrow">Search</div>
        <h1 className="display">{q}</h1>
      </div>

      {nothing && (
        <Empty title="No matches">
          Audius indexes what artists upload, so niche spellings and major-label titles often come up empty. Try an
          artist handle, a genre, or a looser phrase.
        </Empty>
      )}

      {(tracks.loading || tracks.data?.length) && (
        <section className="section" style={{ marginTop: 8 }}>
          <SectionHead
            title="Tracks"
            hint={tracks.data ? `${tracks.data.length} found` : undefined}
            right={
              tracks.data?.length ? (
                <>
                  <button type="button" className="btn btn-primary" onClick={() => play(tracks.data!, 0, `“${q}”`)}>
                    <Play size={13} /> Play all
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      enqueue(tracks.data!, 'end');
                      notify(`Queued ${tracks.data!.length} tracks`);
                    }}
                  >
                    <Plus size={14} /> Queue
                  </button>
                </>
              ) : null
            }
          />
          {tracks.loading && !tracks.data ? (
            <TrackListSkeleton rows={7} />
          ) : tracks.error ? (
            <ErrorNote message={tracks.error} />
          ) : (
            <TrackList tracks={tracks.data!} source={`“${q}”`} />
          )}
        </section>
      )}

      {(artists.loading || artists.data?.length) && (
        <section className="section">
          <SectionHead title="Artists" />
          {artists.loading && !artists.data ? (
            <GridSkeleton count={5} />
          ) : (
            <Grid>
              {artists.data?.map((a) => (
                <Card
                  key={a.id}
                  round
                  title={a.name}
                  subtitle={`${formatCount(a.followers)} followers · ${a.trackCount} tracks`}
                  image={A.art(a.avatar)}
                  onOpen={() => go({ kind: 'artist', handle: a.handle })}
                />
              ))}
            </Grid>
          )}
        </section>
      )}

      {(lists.loading || lists.data?.length) && (
        <section className="section">
          <SectionHead title="Playlists & albums" />
          {lists.loading && !lists.data ? (
            <GridSkeleton count={5} />
          ) : (
            <Grid>
              {lists.data?.map((c) => (
                <Card
                  key={c.id}
                  title={c.name}
                  subtitle={`${c.isAlbum ? 'Album' : 'Playlist'} · ${c.trackCount} tracks`}
                  image={A.art(c.artwork)}
                  onOpen={() => go({ kind: 'collection', id: c.id })}
                />
              ))}
            </Grid>
          )}
        </section>
      )}
    </div>
  );
}

/** Empty-query state: browse by genre instead of staring at a blank page. */
function ExploreView() {
  const { play } = usePlayer();
  const { replace, focusSearch } = useUi();
  const lists = useAsync(() => A.trendingCollections(16), []);

  return (
    <div className="page">
      <div className="page-head">
        <div className="eyebrow">Explore</div>
        <h1 className="display">
          Start anywhere. <em>18 genres</em>, one open catalog.
        </h1>
        <p className="page-sub">
          Pick a genre to pull this week's chart straight into the player, or{' '}
          <button
            type="button"
            onClick={focusSearch}
            style={{ color: 'var(--accent)', textDecoration: 'underline' }}
          >
            search by name
          </button>
          .
        </p>
      </div>

      <section className="section" style={{ marginTop: 26 }}>
        <SectionHead title="Genres" hint="Plays immediately" />
        <ul className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))' }}>
          {A.GENRES.map((g) => (
            <li key={g}>
              <GenreTile genre={g} onPlay={play} onSearch={(q) => replace({ kind: 'search', q })} />
            </li>
          ))}
        </ul>
      </section>

      <section className="section">
        <SectionHead title="Trending playlists" />
        {lists.loading && !lists.data ? (
          <GridSkeleton count={8} />
        ) : lists.error ? (
          <ErrorNote message={lists.error} />
        ) : (
          <Grid>
            {lists.data?.map((c) => (
              <Card
                key={c.id}
                title={c.name}
                subtitle={`${c.trackCount} tracks · ${c.owner}`}
                image={A.art(c.artwork)}
                onOpen={() => replace({ kind: 'search', q: c.name })}
              />
            ))}
          </Grid>
        )}
      </section>
    </div>
  );
}

function GenreTile({
  genre,
  onPlay,
  onSearch,
}: {
  genre: string;
  onPlay: (tracks: A.Track[], i: number, src: string) => void;
  onSearch: (q: string) => void;
}) {
  return (
    <div
      className="card"
      role="button"
      tabIndex={0}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '18px 16px',
        border: '1px solid var(--border-soft)',
      }}
      onClick={async () => {
        const list = await A.trending({ genre, limit: 30 });
        if (list.length) onPlay(list, 0, `${genre} · trending`);
        else onSearch(genre);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.currentTarget as HTMLElement).click();
      }}
    >
      <span style={{ fontFamily: 'var(--font-display)', fontSize: 19 }}>{genre}</span>
      <span style={{ marginLeft: 'auto', color: 'var(--accent)', display: 'flex' }}>
        <Play size={13} />
      </span>
    </div>
  );
}
