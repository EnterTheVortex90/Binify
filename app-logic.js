const BinifyLogic = (() => {
  function getUpcomingCollections(schedule, now, limit = 4) {
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const collectionDayFinished = now.getHours() >= 12;
    return schedule.filter(collection => collection.date > today || (collection.date.getTime() === today.getTime() && !collectionDayFinished)).slice(0, limit);
  }

  function dayLabel(days, hour) {
    if (days === 0) return 'Collection day - bins should be out';
    if (days === 1 && hour >= 18) return 'Put your bins out tonight';
    if (days === 1) return 'Collection tomorrow';
    return `In ${days} days`;
  }

  function nextRefreshTime(now) {
    return [0, 12, 18].map(hour => {
      const time = new Date(now);
      time.setHours(hour, 0, 2, 0);
      if (time <= now) time.setDate(time.getDate() + 1);
      return time;
    }).sort((a, b) => a - b)[0];
  }

  return { getUpcomingCollections, dayLabel, nextRefreshTime };
})();

if (typeof module !== 'undefined') module.exports = BinifyLogic;
if (typeof window !== 'undefined') window.BinifyLogic = BinifyLogic;
