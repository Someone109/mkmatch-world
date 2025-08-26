import { Dialog, DialogTitle, DialogContent } from '@/components/ui/dialog';
import { RankChangeUserBar } from '@/components/ui/RankChangeUserBar';
import { RankedRaceSchema } from '@/lib/redis/rankedRace';
import { useCookiesNext } from 'cookies-next';
import React, { useEffect, useRef, useState } from 'react';

export function RankChangeDisplay({ race }: { race: RankedRaceSchema }) {
  const cookies = useCookiesNext();
  const localUserID = cookies.getCookie('localUserID');

  const ownUserRankChange = race.rankChange?.players.find(
    (p) => p.playerID === localUserID
  ) ?? {
    playerID: localUserID?.toString(),
    position: 0,
    rankDiff: 0,
    message: 'normal',
  };

  const rankChanges = race.rankChange?.players.sort((a, b) => {
    return a.position - b.position;
  });

  const postiveRankChangeMessage = `Great job you gained ${ownUserRankChange?.rankDiff} rank!`;
  const negativeRankChangeMessage = `You lost ${ownUserRankChange?.rankDiff} rank. Better luck next time!`;
  const noRankChangeMessage = `Your rank did not change.`;
  const lossRankmessage = `You lost rank, since multiple players reported the same position for you as other people. Please make sure to report the correct position next time!`;

  // --- Scroll and auto-close logic ---
  const scrollRef = useRef<HTMLDivElement>(null);
  const userBarRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [autoCloseTimeout, setAutoCloseTimeout] =
    useState<NodeJS.Timeout | null>(null);
  const [hasAutoScrolled, setHasAutoScrolled] = useState(false);
  const [open, setOpen] = useState(true);

  // Find the index of the user's bar
  const userIndex = ownUserRankChange.playerID
    ? rankChanges?.findIndex(
        (p) => p.playerID === ownUserRankChange.playerID
      ) ?? -1
    : -1;

  // Smooth scroll to user's bar on mount
  useEffect(() => {
    if (!scrollRef.current || userIndex === -1 || hasAutoScrolled) return;
    const container = scrollRef.current;
    const playerID = ownUserRankChange.playerID;
    if (!playerID) return;
    const userBar = userBarRefs.current[playerID];
    if (!userBar) return;

    let animationFrame: number;
    const scrollToTarget = () => {
      const scrollTop = container.scrollTop;
      const targetScroll = userBar.offsetTop - container.offsetTop;
      const distance = targetScroll - scrollTop;
      if (Math.abs(distance) < 2) {
        container.scrollTop = targetScroll;
        setHasAutoScrolled(true);
        // Start auto-close timer
        if (!autoCloseTimeout) {
          const timeout = setTimeout(() => {
            setOpen(false);
          }, 3000);
          setAutoCloseTimeout(timeout);
        }
        return;
      }
      container.scrollTop += distance * 0.08; // Smooth scroll
      animationFrame = requestAnimationFrame(scrollToTarget);
    };
    scrollToTarget();
    return () => {
      cancelAnimationFrame(animationFrame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userIndex, ownUserRankChange.playerID]);

  // Reopen dialog if rankChange changes
  useEffect(() => {
    setOpen(true);
    setHasAutoScrolled(false);
  }, [race.rankChange]);

  // Cancel auto-close if user scrolls
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const handleUserScroll = () => {
      if (autoCloseTimeout) {
        clearTimeout(autoCloseTimeout);
        setAutoCloseTimeout(null);
      }
    };
    container.addEventListener('wheel', handleUserScroll, { passive: true });
    container.addEventListener('touchmove', handleUserScroll, {
      passive: true,
    });
    return () => {
      container.removeEventListener('wheel', handleUserScroll);
      container.removeEventListener('touchmove', handleUserScroll);
    };
  }, [autoCloseTimeout]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTitle>Rank Changes</DialogTitle>
      <DialogContent enableTilt={false}>
        {ownUserRankChange?.message === 'lostRank' && (
          <p className='mb-4 text-center text-red-500'>{lossRankmessage}</p>
        )}
        {ownUserRankChange?.rankDiff !== 0 &&
          ownUserRankChange?.message !== 'lostRank' && (
            <p
              className={`mb-4 text-center ${
                ownUserRankChange?.rankDiff >= 0
                  ? 'text-green-500'
                  : 'text-red-500'
              }`}
            >
              {ownUserRankChange?.rankDiff > 0
                ? postiveRankChangeMessage
                : ownUserRankChange.rankDiff === 0
                ? noRankChangeMessage
                : negativeRankChangeMessage}
            </p>
          )}

        <div
          ref={scrollRef}
          style={{
            maxHeight: 400,
            overflowY: 'auto',
            scrollBehavior: 'smooth',
          }}
        >
          {rankChanges?.map((p) => {
            const foundPlayer = race.players.find(
              (player) => player.player._id.toString() === p.playerID
            )?.player;
            if (!foundPlayer) return null;
            return (
              <div
                key={`${p.playerID}rankChange`}
                ref={(el) => {
                  userBarRefs.current[p.playerID] = el;
                }}
              >
                <RankChangeUserBar
                  user={foundPlayer}
                  rankChange={p.rankDiff}
                ></RankChangeUserBar>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
