/* One date-aware local session implementation for the English daily page and Studio. */
(() => {
  const key = "english-automaticity:daily-session:v1";
  const object = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const validActivity = (n) => Number.isInteger(n) && n >= 1 && n <= 7;
  const day = (value) => {
    if (!value) return null;
    const d = new Date(value);
    if (!Number.isFinite(d.getTime())) return null;
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  };
  function read(store, now = new Date()) {
    const raw = store.getItem(key);
    const old = raw === null ? {} : JSON.parse(raw);
    if (!object(old) || (old.completedActivities !== undefined && (!Array.isArray(old.completedActivities) || !old.completedActivities.every(validActivity))) || (old.mistakes !== undefined && (!Array.isArray(old.mistakes) || !old.mistakes.every(object))) || (old.pastSessions !== undefined && (!Array.isArray(old.pastSessions) || !old.pastSessions.every(object)))) throw Error("Unreadable daily session");
    const today = day(now);
    const previousDay = /^\d{4}-\d{2}-\d{2}$/u.test(old.sessionDay||"") ? old.sessionDay : day(old.updatedAt)||day(old.lastCompletedAt)||day(old.startedAt);
    const {pastSessions = [], ...snapshot} = old;
    if(previousDay === today) return {...old,sessionDay:today,completedActivities:[...new Set(old.completedActivities||[])],mistakes:old.mistakes||[]};
    return {sessionDay:today,completedActivities:[],mistakes:[],pastSessions:Object.keys(snapshot).length?[...pastSessions,snapshot]:pastSessions};
  }
  async function update(store, change, now) {
    const apply=()=>{
      const at=now??new Date();
      const previous=read(store,at);
      const next=change(previous);
      if(!object(next) || !Array.isArray(next.completedActivities) || !next.completedActivities.every(validActivity) || !Array.isArray(next.mistakes) || !next.mistakes.every(object)) throw Error("Invalid daily activity update");
      const bytes=JSON.stringify({...next,sessionDay:previous.sessionDay,completedActivities:[...new Set(next.completedActivities)],updatedAt:at.toISOString()});
      store.setItem(key,bytes);
      if(store.getItem(key)!==bytes) throw Error("Daily session write not retained");
      return JSON.parse(bytes);
    };
    const locks=globalThis.navigator?.locks;
    return locks?.request ? locks.request(key,apply) : apply();
  }
  globalThis.EnglishDailySession=Object.freeze({key,read,update,validActivity});
})();