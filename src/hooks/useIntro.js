import { useEffect, useRef } from 'react';
import { INTRO, REPEAT, isIntroPending, markIntroPlayed } from '../utils/motion';

// Returns the timeline delays to use: the full cinematic INTRO on the first
// render after page load, the compressed REPEAT timeline afterwards.
export default function useIntro() {
  const first = useRef(isIntroPending()).current;
  useEffect(() => {
    markIntroPlayed();
  }, []);
  return first ? INTRO : REPEAT;
}
