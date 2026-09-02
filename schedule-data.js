const BinifySchedule = (() => {
  const bins = {
    food: { label: 'Food waste', colour: '#9a531d' }, garden: { label: 'Garden waste', colour: '#3f9a4a' }, general: { label: 'General waste', colour: '#303538' }, glass: { label: 'Glass', colour: '#2d8d81' }, recycling: { label: 'Recycling', colour: '#3476d2' },
  };
  const schedule = [
    ['2026-09',[3,['food','garden','general']],[9,['food','recycling']],[16,['food','garden','general']],[23,['food','glass','recycling']],[30,['food','garden','general']]], ['2026-10',[7,['food','recycling']],[14,['food','garden','general']],[21,['food','glass','recycling']],[28,['food','garden','general']]], ['2026-11',[4,['food','recycling']],[11,['food','garden','general']],[18,['food','glass','recycling']],[25,['food','garden','general']]], ['2026-12',[2,['food','recycling']],[9,['food','garden','general']],[16,['food','glass','recycling']],[23,['food','garden','general']],[30,['food','recycling']]],
    ['2027-01',[6,['food','garden','general']],[13,['food','glass','recycling']],[20,['food','garden','general']],[27,['food','recycling']]], ['2027-02',[3,['food','garden','general']],[10,['food','glass','recycling']],[17,['food','garden','general']],[24,['food','recycling']]], ['2027-03',[3,['food','garden','general']],[10,['food','glass','recycling']],[17,['food','garden','general']],[24,['food','recycling']],[31,['garden','general']]], ['2027-04',[7,['glass','recycling']],[14,['garden','general']],[21,['recycling']],[28,['garden','general']]], ['2027-05',[5,['glass','recycling']],[12,['garden','general']],[19,['recycling']],[26,['garden','general']]], ['2027-06',[2,['glass','recycling']],[9,['garden','general']],[16,['recycling']],[23,['garden','general']],[30,['glass','recycling']]], ['2027-07',[7,['garden','general']],[14,['glass','recycling']],[21,['garden','general']],[28,['recycling']]], ['2027-08',[4,['garden','general']],[11,['glass','recycling']],[18,['garden','general']],[25,['recycling']]],
  ].flatMap(([month, ...days]) => days.map(([day, types]) => ({ date: `${month}-${String(day).padStart(2, '0')}`, types })));
  return { bins, schedule };
})();
if (typeof module !== 'undefined') module.exports = BinifySchedule;
if (typeof window !== 'undefined') window.BinifySchedule = BinifySchedule;
