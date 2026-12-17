import { Professor } from '../types';

/**
 * Checks whether a professor's academic portfolio is empty or incomplete
 * (e.g. newly registered user who has not added degrees, working info, achievements, papers).
 */
export const isProfileUnfilled = (user: Professor | null): boolean => {
  if (!user) return false;
  const noDegrees = !user.degreeInfo || user.degreeInfo.length === 0;
  const noWork = !user.workingInfo?.experiences || user.workingInfo.experiences.length === 0;
  const noAchievements = !user.achievements || user.achievements.length === 0;
  const noPapers = !user.researchPapers || user.researchPapers.length === 0;
  return noDegrees || noWork || noAchievements || noPapers;
};
