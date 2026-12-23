// Collection buff: a permanent % on ATK, Magic Power and HP. 0 until there are collections; the debug menu sets the 80% maximum (S.collMax).
// Classic script, loaded BEFORE js/gear.js: gearApply reads it.
const COLL_MAX = .8;
const collBuff = () => S.collMax ? COLL_MAX : 0;
