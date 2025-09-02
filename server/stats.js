function computeStats(videos) {
  const completed = videos.filter(v => v.completed).length;
  const total = videos.length;
  const percentage = total ? Math.round((completed/total)*100) : 0;
  const dates = videos.filter(v => v.dateCompleted).map(v => v.dateCompleted).sort();
  let streak = 0;
  if (dates.length) {
    let current = new Date(dates[dates.length-1]);
    streak = 1;
    for (let i=dates.length-2;i>=0;i--) {
      const d = new Date(dates[i]);
      const diff = (current - d) / (1000*60*60*24);
      if (diff === 1) {
        streak++;
        current = d;
      } else {
        break;
      }
    }
  }
  return { total, completed, percentage, streak };
}
module.exports = { computeStats };
