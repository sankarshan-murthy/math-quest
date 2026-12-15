import { Profile, dayStreak } from './store';
import { unitsFor } from './skills';
import { goalStreak, bestGoalStreak, weeklyDone } from './goals';

export interface Badge {
  id: string;
  emoji: string;
  name: string;
  desc: string;
  test: (p: Profile) => boolean;
}

const answered = (p: Profile) => Object.values(p.skills).reduce((s, k) => s + k.attempts, 0);
const correct = (p: Profile) => Object.values(p.skills).reduce((s, k) => s + k.correct, 0);
const mastered = (p: Profile) => Object.values(p.skills).filter((k) => k.mastered).length;

export const BADGES: Badge[] = [
  { id: 'first', emoji: '🌱', name: 'First Step', desc: 'Answer your first question correctly', test: (p) => correct(p) >= 1 },
  { id: 'combo5', emoji: '🔥', name: 'On Fire', desc: 'Get 5 right in a row', test: (p) => p.bestCombo >= 5 },
  { id: 'combo10', emoji: '☄️', name: 'Unstoppable', desc: 'Get 10 right in a row', test: (p) => p.bestCombo >= 10 },
  { id: 'combo25', emoji: '🌋', name: 'Volcano Brain', desc: 'Get 25 right in a row', test: (p) => p.bestCombo >= 25 },
  { id: 'q50', emoji: '🎯', name: 'Warmed Up', desc: 'Answer 50 questions', test: (p) => answered(p) >= 50 },
  { id: 'q250', emoji: '🏹', name: 'Sharpshooter', desc: 'Answer 250 questions', test: (p) => answered(p) >= 250 },
  { id: 'q1000', emoji: '🏆', name: 'Math Marathoner', desc: 'Answer 1,000 questions', test: (p) => answered(p) >= 1000 },
  { id: 'master1', emoji: '⭐', name: 'Skill Master', desc: 'Master your first skill (beat level 5)', test: (p) => mastered(p) >= 1 },
  { id: 'master10', emoji: '🌟', name: 'Constellation', desc: 'Master 10 skills', test: (p) => mastered(p) >= 10 },
  { id: 'master25', emoji: '🌌', name: 'Galaxy Brain', desc: 'Master 25 skills', test: (p) => mastered(p) >= 25 },
  {
    id: 'unit',
    emoji: '👑',
    name: 'World Conqueror',
    desc: 'Master every skill in one world',
    test: (p) => !!p.track && unitsFor(p.track).some((u) => u.skills.every((s) => p.skills[s.id]?.mastered)),
  },
  { id: 'streak3', emoji: '📅', name: 'Habit Builder', desc: 'Practice 3 days in a row', test: (p) => dayStreak(p) >= 3 },
  { id: 'streak7', emoji: '🗓️', name: 'Week Warrior', desc: 'Practice 7 days in a row', test: (p) => dayStreak(p) >= 7 },
  { id: 'streak30', emoji: '💎', name: 'Diamond Habit', desc: 'Practice 30 days in a row', test: (p) => dayStreak(p) >= 30 },
  { id: 'show3', emoji: '🎯', name: 'Showed Up', desc: 'Meet your daily goal 3 days in a row', test: (p) => goalStreak(p) >= 3 },
  { id: 'show7', emoji: '🧘', name: 'Steady Ninja', desc: 'Meet your daily goal 7 days in a row', test: (p) => bestGoalStreak(p) >= 7 },
  { id: 'week1', emoji: '🌱', name: 'Growing', desc: 'Reach your weekly goal (skills leveled up)', test: (p) => weeklyDone(p) },
  { id: 'fast10', emoji: '⚡', name: 'Lightning Brain', desc: 'Get 10 Lightning-fast answers', test: (p) => (p.fastCount || 0) >= 10 },
  { id: 'fast50', emoji: '🌩️', name: 'Thunderstruck', desc: 'Get 50 Lightning-fast answers', test: (p) => (p.fastCount || 0) >= 50 },
  { id: 'xp1000', emoji: '🔋', name: 'Charged Up', desc: 'Earn 1,000 XP', test: (p) => p.xp >= 1000 },
  { id: 'xp10000', emoji: '🚀', name: 'Liftoff', desc: 'Earn 10,000 XP', test: (p) => p.xp >= 10000 },
];

export function newBadges(p: Profile): Badge[] {
  return BADGES.filter((b) => !p.badges.includes(b.id) && b.test(p));
}
